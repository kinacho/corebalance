import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { PricesResponse, PriceData } from '$lib/types';
import { redis } from '$lib/server/redis';
import { yahooFinance } from '$lib/server/yahoo';
import { checkRateLimit } from '$lib/server/rateLimit';

// Fallback en memoria para desarrollo local si no hay KV configurado
const historyCache: Record<string, { timestamp: number, sparkline: number[], dias?: number[], ytd?: number, mtd?: number, oneMonth?: number, diasPedidos?: number }> = {};
const CACHE_TTL_SECONDS = 60 * 60 * 4; // 4 horas
const CACHE_TTL_MS = CACHE_TTL_SECONDS * 1000;

/**
 * ⚠️ La clave sube a `v2` porque **lo que se guarda ha cambiado de forma**: antes se cacheaba
 * la serie ya recortada a 30 puntos, ahora se cachea completa y el recorte se hace al
 * responder. Sin cambiar la clave, durante cuatro horas —el TTL— una petición de 250 días
 * habría recibido las 30 que dejó ahí el sondeo anterior, y el gráfico habría salido corto
 * sin ningún error de por medio.
 *
 * Y a `v3` por lo mismo: ahora cada cierre va con su día, y una entrada sin ellos volvería a
 * repartir los precios de dieciocho meses como si la bolsa abriera los domingos.
 *
 * ⚠️ El histórico largo va en **su propia entrada**: compartida, el sondeo de cada 30 segundos
 * leía de Redis cinco años de cierres para quedarse con los treinta últimos.
 */
const claveHistorial = (ticker: string, dias: number) =>
	`price_history_v3:${ticker}${dias > SPARKLINE_DIAS_DEFECTO ? ':largo' : ''}`;

async function getCachedHistory(ticker: string, dias: number) {
	const clave = claveHistorial(ticker, dias);
	try {
		return redis ? await redis.get(clave) : historyCache[clave];
	} catch (e) {
		return historyCache[clave];
	}
}

async function setCachedHistory(ticker: string, data: any) {
	const clave = claveHistorial(ticker, data.diasPedidos);
	try {
		if (redis) {
			await redis.set(clave, data, { ex: CACHE_TTL_SECONDS });
		} else {
			historyCache[clave] = { ...data, timestamp: Date.now() };
		}
	} catch (e) {
		historyCache[clave] = { ...data, timestamp: Date.now() };
	}
}


import {
	RELIABLE_FT_MAPPINGS,
	fetchFTPrice,
	correctSubunitCurrencies,
	calculateHistoricalMetrics,
	diasDeCierre,
	diasDeHistorialPedidos,
	SPARKLINE_DIAS_DEFECTO
} from './priceHelpers';
import { FT_ONLY_ASSETS, isFtOnlyAsset } from '$lib/ft-assets';
import { precioFTConMemoria } from './cacheFt';

// --- Rate Limiting ---
const RATE_LIMIT = 30;       // max requests
const RATE_WINDOW = 60;      // segundos (1 minuto)
const MAX_TICKERS = 50;
const TICKER_REGEX = /^[A-Za-z0-9._=\-]{1,25}$/;

export const GET: RequestHandler = async ({ url, getClientAddress }) => {
	// --- Protección: Rate Limit ---
	let clientIp = 'unknown';
	try {
		clientIp = getClientAddress();
	} catch (e) {
		// Fallback silencioso si el adaptador no puede determinar la IP (ej. en dev local)
		clientIp = '127.0.0.1';
	}
	
	const allowed = await checkRateLimit(clientIp, {
		limit: RATE_LIMIT,
		windowSeconds: RATE_WINDOW,
		prefix: 'prices'
	});
	if (!allowed) {
		return json({ error: 'Demasiadas peticiones. Inténtalo en un minuto.' }, { status: 429 });
	}

	// Aceptar tickers dinámicos del usuario, o usar los de pares de divisas como mínimo
	const tickersParam = url.searchParams.get('tickers');
	const diasHistorial = diasDeHistorialPedidos(url.searchParams.get('historyDays'));
	
	// Siempre incluir pares de divisas para conversión
	const currencyPairs = ['BTC-EUR', 'EURUSD=X', 'EURCAD=X', 'EURGBP=X', 'EURCHF=X', 'EURAUD=X', 'EURJPY=X'];
	
	let userTickers: string[] = [];
	if (tickersParam) {
		userTickers = tickersParam.split(',').map(t => t.trim()).filter(Boolean);
	}

	// --- Protección: Limitar número de tickers ---
	if (userTickers.length > MAX_TICKERS) {
		return json({ error: `Máximo ${MAX_TICKERS} tickers por petición.` }, { status: 400 });
	}

	// --- Protección: Validar formato de tickers ---
	userTickers = userTickers.filter(t => TICKER_REGEX.test(t));
	
	// Combinar tickers del usuario con pares de divisas (sin duplicados)
	const tickers = [...new Set([...userTickers, ...currencyPairs])];
	
	if (tickers.length === 0) {
		return json({ prices: {}, timestamp: new Date().toISOString(), errors: [] });
	}

	const errors: string[] = [];
	const prices: Record<string, PriceData> = {};

	// 1. Filtrar tickers manuales (CASH-*)
	const realTickers = tickers.filter(t => !t.startsWith('CASH-'));
	const cashTickers = tickers.filter(t => t.startsWith('CASH-'));
// Pre-llenar resultados para tickers manuales
for (const t of cashTickers) {
	prices[t] = {
		price: 1.0,
		currency: 'EUR',
		name: t,
		change: 0 as number,
		lastUpdate: Date.now()
	};
}

	if (realTickers.length === 0) {
		return json({ prices, timestamp: new Date().toISOString(), errors });
	}

	/**
	 * Fondos que **sólo existen en Financial Times**, con el ISIN haciendo de ticker.
	 *
	 * ⚠️ Este bloque faltaba, y su ausencia dejaba la función rota a medias de la peor
	 * manera: `/api/search` y `/api/resolve` ya sabían encontrar estos ISIN, así que el
	 * usuario podía buscarlos, resolverlos y meterlos en su cartera — y entonces el
	 * precio se le pedía a Yahoo, que no los tiene, y el activo se quedaba sin valorar.
	 * Poder añadir algo que la app no sabe valorar es peor que no poder añadirlo.
	 *
	 * Se resuelven **antes** del bulk y salen de esa lista: preguntarle a Yahoo por
	 * ellos sólo puede gastar una petición y devolver un error.
	 *
	 * ⚠️ Sin red de seguridad, y conviene saberlo: los de `RELIABLE_FT_MAPPINGS` caen a
	 * Yahoo si FT cambia su maquetación; éstos no tienen debajo a nadie. Si el scraper
	 * deja de casar, aquí sale un error visible en `errors` —que es lo que corresponde—
	 * en vez de un activo que desaparece en silencio.
	 */
	const ftOnlyTickers = realTickers.filter((t) => isFtOnlyAsset(t));
	if (ftOnlyTickers.length > 0) {
		const resultadosFt = await Promise.all(
			ftOnlyTickers.map(async (ticker) => ({
				ticker,
				// ⚠️ Por ISIN **en mayúsculas**: el `Set` de arriba distingue «IE00B2…» de «ie00B2…»
				// y `isFtOnlyAsset` no, así que cincuenta variantes del mismo ISIN en una sola
				// petición eran cincuenta descargas a FT. La memoria las junta en una.
				datos: await precioFTConMemoria(ticker.toUpperCase(), fetchFTPrice, Date.now())
			}))
		);
		for (const { ticker, datos } of resultadosFt) {
			const entrada = FT_ONLY_ASSETS[ticker.toUpperCase()];
			if (!datos) {
				errors.push(
					`No se pudo obtener el precio de ${ticker} (${entrada.name}) en Financial Times.`
				);
				continue;
			}
			prices[ticker] = {
				price: datos.price,
				currency: entrada.currency,
				name: entrada.name,
				change: datos.change,
				lastUpdate: Date.now()
			};
		}
	}

	const tickersParaYahoo = realTickers.filter((t) => !isFtOnlyAsset(t));

	if (tickersParaYahoo.length === 0) {
		return json({ prices, timestamp: new Date().toISOString(), errors });
	}

	// 1. Obtener todas las cotizaciones de golpe (Bulk fetch) para mejorar rendimiento
	let quotesResult: any[] = [];
	try {
		quotesResult = await yahooFinance.quote(tickersParaYahoo);
	} catch (error: any) {
		console.error("Error en bulk quote:", error);
		// Sin `error.message`: la librería mete ahí el cuerpo crudo de la respuesta de Yahoo.
		errors.push('Error general obteniendo cotizaciones.');
		return json({ prices, timestamp: new Date().toISOString(), errors }, { status: 500 });
	}

	// Crear un mapa de cotizaciones para acceso rápido
	const quoteMap = new Map(quotesResult.map((q: any) => [q.symbol, q]));

	/**
	 * El cambio de las divisas que no están en la lista fija.
	 *
	 * ⚠️ Sin esto, una acción en coronas llegaba con su precio y sin nada con lo que pasarlo a
	 * euros, y la app la sumaba **uno a uno**. Sólo el cambio, sin histórico: nadie lo dibuja.
	 */
	const paresQueFaltan = [
		...new Set(
			quotesResult.map((q: any) => `EUR${correctSubunitCurrencies(0, [], q.currency ?? 'EUR').currency}=X`)
		)
	].filter((par) => par !== 'EUREUR=X' && !tickers.includes(par));
	if (paresQueFaltan.length > 0) {
		try {
			for (const q of (await yahooFinance.quote(paresQueFaltan)) as any[]) {
				if (!(q?.regularMarketPrice > 0)) continue;
				prices[q.symbol] = {
					price: q.regularMarketPrice,
					currency: q.currency ?? 'EUR',
					name: q.shortName ?? q.symbol,
					change: q.regularMarketChangePercent ?? 0,
					lastUpdate: Date.now()
				};
			}
		} catch (e) {
			console.error('Error obteniendo cambios de divisa:', e);
			errors.push(`Sin cambio de divisa para ${paresQueFaltan.join(', ')}.`);
		}
	}

	// 2. Obtener los históricos (sparklines y YTD) usando caché individual
	const now = Date.now();
	const currentYear = new Date().getFullYear();
	const startOfCurrentYear = new Date(Date.UTC(currentYear, 0, 1));
	const dec20PrevYear = new Date(Date.UTC(currentYear - 1, 11, 20));

	/**
	 * Desde cuándo se le piden cierres a Yahoo.
	 *
	 * ⚠️ **Era `dec20PrevYear` fijo, y eso tenía dos consecuencias de tamaño muy distinto.**
	 *
	 * La que se vio primero: servir `?historyDays=400` devolvía **149 puntos** —medido en
	 * producción—, porque el recorte de salida no puede inventar días que nunca se pidieron.
	 * La ventana del patrimonio quedaba en unos siete meses por mucho que el libro de
	 * operaciones llegase más atrás, y el arreglo anterior parecía funcionar porque 149 sigue
	 * siendo mucho más que 30.
	 *
	 * ⚠️ Y la grave, que llevaba ahí desde el principio y sólo se nota en enero: con la fecha
	 * anclada al 20 de diciembre del año anterior, **cada 1 de enero el histórico de todo el
	 * mundo se encoge a dos semanas**. No es un caso raro, es una fecha; y es el mismo tipo de
	 * fallo por el que `calculateHistoricalMetrics()` recibe `now` como parámetro en lugar de
	 * leer el reloj.
	 *
	 * Se pide el más antiguo de los dos: el 20 de diciembre —que hace falta para tener el
	 * último cierre del año anterior y poder calcular el YTD— o el principio de la ventana
	 * pedida. Pedir más días no estorba a ningún cálculo: `calculateHistoricalMetrics` busca
	 * sus tres cortes dentro de la serie, y `slice(-diasHistorial)` recorta al final.
	 */
	// Con una semana de margen: el primer día puede caer en festivo, y su precio es el del cierre anterior.
	const inicioVentanaPedida = new Date(now - (diasHistorial + 7) * 24 * 60 * 60 * 1000);
	const desdeCuando = inicioVentanaPedida < dec20PrevYear ? inicioVentanaPedida : dec20PrevYear;

	/**
	 * Pre-verificar caché, y **una entrada que no cubre lo que se pide cuenta como fallo**.
	 *
	 * ⚠️ Sin esta segunda condición el arreglo del rango no servía de nada en la práctica, y
	 * está medido en producción: con la entrada caliente, `?historyDays=550` devolvía **149
	 * puntos** para un ticker y **383** para otro que tenía la caché fría. La diferencia era
	 * sólo quién la había llenado antes.
	 *
	 * Dentro de la entrada larga sigue pasando: una cartera pide un año y la siguiente cinco.
	 *
	 * Se compara contra `diasPedidos` y no contra `sparkline.length`, porque son cosas
	 * distintas: si a Yahoo se le piden 550 días de un fondo que sólo tiene 229 cierres, la
	 * serie nunca alcanzará 550 y compararla daría fallo **en cada petición**, o sea una
	 * llamada a Yahoo cada treinta segundos. Lo que hay que recordar es hasta dónde se
	 * preguntó, no cuánto contestó.
	 *
	 * Las entradas anteriores a este cambio no llevan el campo: se tratan como el rango por
	 * defecto, así que se refrescan solas en cuanto alguien pide más.
	 */
	const cacheCheckResults = await Promise.all(
		tickersParaYahoo.map(async (ticker) => {
			const cached = await getCachedHistory(ticker, diasHistorial) as any;
			const vigente = cached && (now - (cached.timestamp || 0) < CACHE_TTL_MS);
			const alcanza = (cached?.diasPedidos ?? SPARKLINE_DIAS_DEFECTO) >= diasHistorial;
			if (vigente && alcanza) {
				return { ticker, cached, isMiss: false };
			}
			return { ticker, isMiss: true };
		})
	);

	const missTickers = cacheCheckResults.filter(r => r.isMiss).map(r => r.ticker);
	const hitResults = cacheCheckResults.filter(r => !r.isMiss).map(r => ({
		ticker: r.ticker,
		quote: quoteMap.get(r.ticker),
		sparkline: r.cached.sparkline,
		dias: r.cached.dias,
		ytd: r.cached.ytd,
		mtd: r.cached.mtd,
		oneMonth: r.cached.oneMonth
	}));

	// Crear función auxiliar para procesar en lotes y evitar Rate Limits en Vercel
	const chunkArray = <T,>(arr: T[], size: number): T[][] => {
		return Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
			arr.slice(i * size, i * size + size)
		);
	};

	const chunks = chunkArray(missTickers, 3);
	const results: PromiseSettledResult<{ ticker: string, quote: any, sparkline: number[], dias: number[], ytd: number | undefined, mtd: number | undefined, oneMonth: number | undefined }>[] = [];

	/**
	 * Añadir los hits de caché ya formateados como fulfilled.
	 *
	 * ⚠️ Un ticker sin cotización tiene que **fallar igual aquí que en el camino de
	 * caché fría**, y antes no lo hacía: este bucle era `if (hit.quote) push(...)`,
	 * sin `else`. Así que cuando Yahoo dejaba de devolver un símbolo, el usuario veía
	 * el error «No se encontró cotización» o **no veía absolutamente nada** —ni precio
	 * ni error, el activo desaparecía de la respuesta— según si la caché de históricos
	 * estaba caliente, que es un estado que él no controla ni puede observar. El mismo
	 * fallo contándose de dos maneras según el azar es peor que cualquiera de las dos.
	 */
	for (const hit of hitResults) {
		if (hit.quote) {
			results.push({ status: 'fulfilled', value: hit });
		} else {
			results.push({
				status: 'rejected',
				reason: new Error(`No se encontró cotización para ${hit.ticker}`)
			});
		}
	}

	for (let i = 0; i < chunks.length; i++) {
		const chunk = chunks[i];
		const chunkResults = await Promise.allSettled(
			chunk.map(async (ticker) => {
				const quote = quoteMap.get(ticker);
				if (!quote) throw new Error(`No se encontró cotización para ${ticker}`);

				let sparkline: number[] = [];
				let dias: number[] = [];
				let ytd: number | undefined = quote.ytdReturn;
				let mtd: number | undefined = undefined;
				let oneMonth: number | undefined = undefined;

				try {
					// Pedir desde el 20 de Dic del año anterior para asegurar que cogemos el último cierre
					// Usamos period2: new Date() para forzar que la URL sea única y evitar que Vercel devuelva
					// una respuesta cacheada antigua (ej. cuando antes pedíamos solo 7 días)
					const queryOptions = { period1: desdeCuando, period2: new Date(), interval: '1d' as const };
					const chart = await yahooFinance.chart(ticker, queryOptions);
					
					const validQuotes = chart.quotes.filter(q => q.close !== null);
					// Siete cifras bastan para cualquier precio, y Yahoo manda dieciséis: es la mitad
					// de la respuesta.
					sparkline = validQuotes.map(q => Number(q.close!.toPrecision(7))).slice(-diasHistorial);
					dias = diasDeCierre(validQuotes.map(q => q.date), chart.meta?.exchangeTimezoneName).slice(-diasHistorial);
					
					// Calcular métricas usando helper
					if (validQuotes.length > 0) {
						const currentPrice = quote.regularMarketPrice || (validQuotes[validQuotes.length - 1].close as number);
						const metrics = calculateHistoricalMetrics(validQuotes, currentPrice, quote.ytdReturn);
						ytd = metrics.ytd;
						mtd = metrics.mtd;
						oneMonth = metrics.oneMonth;
					}

					// Fallback especial para Cripto ETPs que suelen no tener histórico en Yahoo
					const isCryptoETP = ticker.includes('BTC') || ticker.includes('ETH') || ticker.includes('XS2940466316');
					if (ytd === undefined && isCryptoETP) {
						try {
							const baseSymbol = (ticker.includes('ETH')) ? 'ETH-EUR' : 'BTC-EUR';
							const cryptoChart = await yahooFinance.chart(baseSymbol, { period1: desdeCuando, period2: new Date(), interval: '1d' });
							const cryptoQuotes = cryptoChart.quotes.filter(q => q.close !== null);
							const cryptoPrevYearQuotes = cryptoQuotes.filter(q => new Date(q.date) < startOfCurrentYear);
							
							if (cryptoPrevYearQuotes.length > 0) {
								const lastYearClose = cryptoPrevYearQuotes[cryptoPrevYearQuotes.length - 1].close as number;
								const currentPrice = cryptoQuotes[cryptoQuotes.length - 1].close as number;
								if (lastYearClose > 0) {
									ytd = ((currentPrice - lastYearClose) / lastYearClose) * 100;
								}
							}
						} catch (cryptoError) {
							console.error(`Error fetching crypto fallback YTD for ${ticker}:`, cryptoError);
						}
					}
					
					// `diasPedidos` es lo que hace utilizable esta entrada: dice hasta dónde se
					// preguntó, que es distinto de cuánto contestó Yahoo.
					await setCachedHistory(ticker, { timestamp: now, sparkline, dias, ytd, mtd, oneMonth, diasPedidos: diasHistorial });
				} catch (e) {
					console.error(`Error fetching history for ${ticker}:`, e);
					const fallback = await getCachedHistory(ticker, diasHistorial) as any;
					sparkline = fallback?.sparkline || [];
					dias = fallback?.dias || [];
					ytd = fallback?.ytd ?? ytd;
					mtd = fallback?.mtd;
					oneMonth = fallback?.oneMonth;
				}

				return { ticker, quote, sparkline, dias, ytd, mtd, oneMonth };
			})
		);
		
		results.push(...chunkResults);
		
		// Añadir un pequeño retraso entre lotes (excepto el último) para evitar rate limits
		if (i < chunks.length - 1) {
			await new Promise(resolve => setTimeout(resolve, 250));
		}
	}

	// Pre-fetch all Financial Times prices in parallel to avoid sequential fetch delays
	const ftTickersToFetch = results
		.filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
		.map(r => r.value.ticker)
		.filter(ticker => RELIABLE_FT_MAPPINGS[ticker]);

	const ftFetchResultsArray = await Promise.all(
		ftTickersToFetch.map(async (ticker) => {
			const isin = RELIABLE_FT_MAPPINGS[ticker];
			const ftData = await precioFTConMemoria(isin, fetchFTPrice, Date.now());
			return { ticker, ftData };
		})
	);
	const ftDataMap = new Map(ftFetchResultsArray.map(item => [item.ticker, item.ftData]));

	for (const result of results) {
		if (result.status === 'fulfilled') {
			const { ticker, quote, sparkline, dias, ytd: yahooYtd, mtd, oneMonth } = result.value;
			let { price: p, sparkline: correctedSparkline, currency } = correctSubunitCurrencies(quote.regularMarketPrice, sparkline, quote.currency ?? 'EUR');
			let change = quote.regularMarketChangePercent;
			let ytd = yahooYtd;

			// Intentar obtener precio más actualizado de Financial Times para tickers problemáticos
			if (RELIABLE_FT_MAPPINGS[ticker]) {
				const ftData = ftDataMap.get(ticker);
				if (ftData) {
					p = ftData.price;
					change = ftData.change;
				}
			}

			const pc = quote.regularMarketPreviousClose;

			// Si Yahoo dice 0 o no lo da (y no lo hemos obtenido de FT), pero tenemos precio actual y anterior, lo calculamos nosotros
			if ((change === undefined || Math.abs(change) < 0.0001) && p && pc && Math.abs(p - pc) > 0.000001) {
				change = ((p - pc) / pc) * 100;
			}

			prices[ticker] = {
				price: p,
				currency: currency,
				name: quote.shortName ?? quote.longName ?? ticker,
				change: change ?? 0,
				// También aquí: la entrada larga puede traer más días de los que se piden.
				sparkline: correctedSparkline.slice(-diasHistorial),
				sparklineDays: dias.slice(-diasHistorial),
				marketState: quote.marketState,
				lastUpdate: quote.regularMarketTime ? new Date(quote.regularMarketTime).getTime() : undefined,
				ytdChangePercent: ytd,
				mtdChangePercent: mtd,
				oneMonthChangePercent: oneMonth,
				ter: quote.netExpenseRatio !== undefined ? (quote.netExpenseRatio / 100) : undefined
			};
		} else {
			errors.push(result.reason?.message ?? 'Error desconocido');
		}
	}

	const response: PricesResponse = {
		prices,
		timestamp: new Date().toISOString(),
		errors
	};

	return json(response, {
		headers: {
			'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
			'Pragma': 'no-cache',
			'Expires': '0'
		}
	});
};
