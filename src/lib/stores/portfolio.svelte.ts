import { get } from 'svelte/store';
import { LL } from '$lib/i18n/i18n-svelte';
import { DEFAULT_CORE_ASSETS, DEFAULT_SATELLITE_ASSETS, DEFAULT_STOCK_ASSETS, STORAGE_KEY_HOLDINGS, STORAGE_KEY_CONTRIBUTION, STORAGE_KEY_ASSETS, STORAGE_KEY_PRICES, STORAGE_KEY_EDITS, STORAGE_KEY_SYNC, STORAGE_KEY_COPIES, STORAGE_KEY_COMPARED_INDEX, STORAGE_KEY_THEME } from '$lib/constants';
import { esSalidaDeTraspaso, type Asset, type AssetCategory, type FundamentalData, type HoldingData, type HoldingsMap, type PortfolioPosition, type PortfolioState, type PriceData, type RebalanceResult, type Transaction } from '$lib/types';
import { CLAVE_VERSION_VISTA } from '$lib/novedades';
import { calculatePortfolioState, calculateRebalance } from '$lib/rebalance';
import { calculateLedgerHoldings, type LedgerHoldings } from '$lib/ledger';
import { assignAssetColors, nextAssetColor } from '$lib/asset-colors';
import type { EditReason, HoldingEdit, PerformanceSeries, PositionTimeline } from '$lib/history/types';
import {
	anclasDelLibro,
	aportadoDiario,
	buildPerformanceSeries,
	buildTimelineFromEdits,
	buildTimelineFromLedger,
	cierresDe,
	DAY_MS,
	diaDeOperacion,
	hoyDeCalendario,
	mergeHoldingEdits,
	overlaySnapshots,
	reconstructDailySeries,
	serieDePrecios,
	serieRemunerada,
	traspasosCompletos,
	unirCierres,
	desfaseDePrecio,
	type Cierres,
	type SerieCompleta
} from '$lib/history';
import { storageProvider } from '$lib/db';
import { SYNC_PAYLOAD_VERSION, type SyncPayload } from '$lib/sync-payload';
import type { Respaldo } from '$lib/respaldo';
import { NO_TRACK_KEY } from '$lib/analytics-opt-out';
import {
	SIN_CAMBIOS,
	baseConPendientes,
	baseDe,
	cambiosDelLibro,
	cambiosQueAplicar,
	decidirCarga,
	fusionarLibro,
	hayCambios,
	leerMeta,
	mismaCartera,
	type BaseDelLibro,
	type MetaSync
} from '$lib/sync-merge';
import type { HistoryPoint, UserData } from '$lib/db/types';
import { ConflictoDeSincronizacion } from '$lib/db/types';
import { formatDate } from '$lib/utils';
import { descargar } from '$lib/descargar';
import { resolveAssetIcon } from '$lib/asset-icon';
import { ui } from '$lib/stores/ui.svelte';
import { goto } from '$app/navigation';
import { detectSparklineChange, applyTerUpdates } from '$lib/stores/priceUtils';
import { resolveInstrumentType, tipoCorregidoPorMigracion } from '$lib/instrument-type';
import { calculateLookThrough } from '$lib/lookthrough';
import { calcularConcentracion } from '$lib/concentracion';
import { INDICES_COMPARABLES, resolveIndexKey, priceProxyOf } from '$lib/lookthrough';
import {
	aportacionParaCuadrarEn,
	calculateTaxAwareRebalance,
	pesosTrasMover,
	trayectoriaAportando
} from '$lib/traspaso';
import { respuestaDelMes } from '$lib/respuesta-del-mes';
import {
	aportadoEnElMes,
	filaCompleta,
	operacionesDeAportacion,
	type FilaDeAportacion
} from '$lib/aportacion-libro';
import { meritaApuntar, type PlanDeTraspaso } from '$lib/traspaso-libro';

/** Una versión de la cartera que se apartó en vez de pisarse. Ver `apartarCopia`. */
export interface CopiaApartada {
	/** La cuenta a la que pertenecía. `null`: se hizo sin sesión. */
	uid: string | null;
	fecha: number;
	respaldo: Respaldo;
}

/**
 * Quita el ruido de coma flotante sin comerse decimales de verdad.
 *
 * ⚠️ Eran **tres** decimales, y 0,0512 bitcoin se guardaban como 0,051: la app enseñaba una
 * cantidad distinta de la del bróker en cuanto se recargaba. Ocho es lo que usa el que más.
 */
const sinRuido = (n: number) => Math.round(n * 1e8) / 1e8;

/**
 * Rellena los campos que las carteras guardadas antes de que existieran no
 * traen: el icono, el tipo de instrumento y el índice replicado.
 *
 * Se aplica en los **dos** caminos de carga —local y nube— porque una cartera
 * que entra por Firestore no pasa por `loadFromStorage` y se quedaría sin
 * migrar, con el rebalanceo fiscal mudo justo para los usuarios registrados.
 *
 * Sin destruir lo que el usuario haya corregido a mano: solo escribe donde hay
 * hueco.
 *
 * ⚠️ **Con dos excepciones, y las dos son reparaciones y no rellenos** —el icono, cuyo
 * porqué está en su propia línea más abajo, y el tipo de instrumento:
 * `tipoCorregidoPorMigracion()` va delante del valor guardado porque el valor guardado es
 * precisamente lo que está mal: los activos importados antes del arreglo del regex `0P`
 * tienen `other` o `equity` **fijados en disco**, y como `instrumentTypeOf()` prefiere lo
 * guardado, arreglar la deducción no los alcanzaba. Se queda un fondo con el panel fiscal
 * apagado y sin nada que lo avise.
 *
 * Sólo actúa sobre las formas de ticker que cada defecto dejó mal, así que no toca ningún
 * activo al que no le afectaran. El razonamiento, y el coste asumido, están en su docblock.
 */
function normalizeAssets(assets: Asset[]): Asset[] {
	return assets.map((guardado) => {
		/*
		 * Una cuenta manual sin tipo de interés se trataba como un activo sin coste, y el saldo
		 * entero salía como beneficio. El alta ya la crea con 0; esto repara las guardadas.
		 */
		const a =
			guardado.ticker.startsWith('CASH-') && guardado.manualInterestRate === undefined
				? { ...guardado, manualInterestRate: 0 }
				: guardado;
		const instrumentType =
			tipoCorregidoPorMigracion(a) ??
			a.instrumentType ??
			(a.manualInterestRate !== undefined
				? 'cash'
				: resolveInstrumentType(a.ticker, a.name, '', a.isin));
		const indice = a.indexKey ?? resolveIndexKey(a.ticker, a.name);
		const normalizado: Asset = {
			...a,
			instrumentType,
			/**
			 * ⚠️ **El icono se recalcula siempre, no solo cuando falta**, que es la otra
			 * excepción al «solo escribe donde hay hueco» de arriba. `Asset.icon` guarda
			 * un glifo, pero **no hay ninguna pantalla donde el usuario lo elija**: es una
			 * caché de lo que decide `resolveAssetIcon()`, y respetarla congelaba en disco
			 * el resultado de la versión que lo guardó. Medido en una cartera real el
			 * 19-ago-2026: dos fondos indexados globales con escudo de «defensivo» y una
			 * acción con un `⚛️` que ya no existe en ninguna parte del código, todos
			 * inmunes a arreglar la deducción. El día que exista un selector de icono,
			 * esto tiene que volver a ser un relleno y guardar aparte lo que el usuario
			 * elija — igual que `indexKey`, que sí es corregible y por eso manda.
			 */
			icon: resolveAssetIcon(a.ticker, a.name, '', {
				indexKey: indice,
				instrumentType,
				manualInterestRate: a.manualInterestRate
			})
		};
		/**
		 * ⚠️ **La clave se omite cuando no hay índice; nunca se escribe `undefined`.**
		 * `resolveIndexKey()` devuelve `string | undefined` —una acción suelta no
		 * replica ningún índice— y `indexKey: undefined` no es lo mismo que no tener
		 * la propiedad: viaja en el `$state.snapshot` que se manda a Firestore, y ahí
		 * un solo `undefined` rechaza el documento **entero**. Es lo que dejó
		 * `user_data` sin recibir una escritura mientras el resto de la app parecía
		 * funcionar. La defensa de verdad está en `sinIndefinidos()`, donde se hace el
		 * daño; esto es no crear el problema de entrada.
		 */
		if (indice !== undefined) normalizado.indexKey = indice;
		return normalizado;
	});
}

export interface User { uid: string; displayName?: string | null; photoURL?: string | null; email?: string | null; }

interface PortfolioBackup {
	holdings: HoldingsMap;
	coreAssets: Asset[];
	satelliteAssets: Asset[];
	stockAssets: Asset[];
	contribution: number;
	transactions: Transaction[];
	holdingEdits: HoldingEdit[];
}

/** Mientras no llegan los precios. Sólo para las divisas que la app pide siempre. */
const CAMBIO_APROXIMADO: Record<string, number> = {
	USD: 1.1,
	CAD: 1.5,
	GBP: 0.85,
	CHF: 0.95,
	AUD: 1.65,
	JPY: 160
};

/** Lo que falta para poder escribir en el libro de un activo. */
export type Impedimento =
	| { motivo: 'divisa'; divisa: string }
	| { motivo: 'precio' | 'coste' | 'libro'; ticker: string };

export class PortfolioStore {
	// --- State (Runes) ---
	holdings = $state<HoldingsMap>({});
	transactions = $state<Transaction[]>([]);
	prices = $state<Record<string, PriceData>>({});
	/**
	 * Dividendos y próxima fecha de resultados, **bajo demanda**.
	 *
	 * ⚠️ Deliberadamente fuera de `prices`: eso se pide cada 30 s y esto cambia una
	 * vez al trimestre. Se rellena la primera vez que alguien abre la ficha de un
	 * activo, con una sola petición para toda la cartera, y no se vuelve a pedir
	 * mientras el conjunto de tickers no cambie. Quien no abra ninguna ficha no
	 * gasta ni una petición. Ver `asegurarFundamentales()`.
	 */
	fundamentals = $state<Record<string, FundamentalData>>({});
	contribution = $state(0);
	loading = $state(true);
	error = $state<string | null>(null);
	timestamp = $state<string | null>(null);
	user = $state<User | null>(null);
	isPrivate = $state(false);
	isInitialized = $state(false);
	history = $state<HistoryPoint[]>([]);
	/**
	 * Log de cambios manuales en las participaciones. Es el libro mayor implícito
	 * del modo manual: sin él, editar 500 a 200 no se distingue de una venta y el
	 * gráfico de rentabilidad se inventa un desplome.
	 */
	holdingEdits = $state<HoldingEdit[]>([]);
	authLoading = $state(false);
	authReady = $state(false);
	isDemo = $state(false);

	// --- User-Configurable Assets ---
	coreAssets = $state<Asset[]>([...DEFAULT_CORE_ASSETS]);
	satelliteAssets = $state<Asset[]>([...DEFAULT_SATELLITE_ASSETS]);
	stockAssets = $state<Asset[]>([...DEFAULT_STOCK_ASSETS]);

	// --- Internal Backup for Demo Mode ---
	private _backup: PortfolioBackup | null = null;

	// --- Derived State ---
	/**
	 * La contabilidad del ledger vive en `$lib/ledger`, no aquí.
	 *
	 * Estaba escrita dentro de este `$derived.by()` y salió de aquí por dos motivos que el
	 * mutation testing puso en números: leía `Date.now()` por dentro —así que el devengo de
	 * intereses no se podía fijar en un test— y tenía dos predicados duplicados que hacían
	 * que 26 de sus 43 mutantes supervivientes fueran el *mismo* mutante contado dos veces.
	 *
	 * El store sigue exponiendo `ledgerHoldings` con la misma forma, así que la suite de
	 * `ledgerHoldings.test.ts` no cambió ni una línea al extraerlo.
	 */
	ledgerHoldings: LedgerHoldings = $derived.by(() =>
		calculateLedgerHoldings(
			this.transactions,
			[...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets],
			Date.now()
		)
	);

	effectiveHoldings: HoldingsMap = $derived.by(() => {
		const merged: HoldingsMap = { ...this.holdings };
		for (const ticker in this.ledgerHoldings) {
			if (this.holdings[ticker]?.useLedger) {
				merged[ticker] = {
					shares: this.ledgerHoldings[ticker].shares,
					avgCost: this.ledgerHoldings[ticker].avgCost,
					// El libro está en euros y esto se enseña en la divisa elegida. Al cambio de
					// hoy, igual que el coste de las posiciones sin libro.
					totalCostBase:
						this.ledgerHoldings[ticker].totalCostBase * (this.getExchangeRateToEur(ui.baseCurrency) ?? 1),
					useLedger: true,
					accruedInterest: this.ledgerHoldings[ticker].accruedInterest
				};
			}
		}
		return merged;
	});

	/**
	 * Los activos que ya no se tienen y cuya historia sí: vendidos o traspasados del todo.
	 *
	 * ⚠️ **Existen por el pasado, no por el presente.** El importador los descartaba por estar a
	 * cero, y con ellos se iba el patrimonio de todos los meses en que valieron algo: quien
	 * traspasó su fondo entero en septiembre veía una cartera nacida en septiembre. Cuentan en el
	 * histórico y en Hacienda, y no en lo que se tiene hoy ni en lo que hay que rebalancear.
	 *
	 * Se deduce del libro en vez de guardarse: apuntar una compra lo devuelve a la cartera solo. Y
	 * con objetivo no está cerrado, está pendiente de comprar.
	 */
	private tickersCerrados: Set<string> = $derived.by(() => {
		const conSalida = new Set(
			this.transactions.filter((t) => t.type === 'sell' || esSalidaDeTraspaso(t.type)).map((t) => t.ticker)
		);
		return new Set(
			[...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets]
				.filter(
					(a) =>
						this.holdings[a.ticker]?.useLedger === true &&
						!(a.targetWeight > 0) &&
						conSalida.has(a.ticker) &&
						(this.ledgerHoldings[a.ticker]?.shares ?? 0) < 1e-6
				)
				.map((a) => a.ticker)
		);
	});

	private abiertos = (lista: Asset[]) =>
		this.tickersCerrados.size === 0 ? lista : lista.filter((a) => !this.tickersCerrados.has(a.ticker));

	/** Las tres carteras sin lo que ya se vendió entero. Es lo que se enseña y se rebalancea. */
	coreActivos: Asset[] = $derived(this.abiertos(this.coreAssets));
	satelliteActivos: Asset[] = $derived(this.abiertos(this.satelliteAssets));
	stockActivos: Asset[] = $derived(this.abiertos(this.stockAssets));

	/** Lo vendido o traspasado del todo, para poder abrir su libro o borrarlo. */
	activosCerrados: Asset[] = $derived(
		[...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets].filter((a) =>
			this.tickersCerrados.has(a.ticker)
		)
	);

	targetLabel = $derived.by(() => {
		const weights = this.coreActivos.map(a => {
			const val = a.targetWeight * 100;
			return val % 1 === 0 ? val.toFixed(0) : val.toFixed(1);
		});
		return weights.join(' / ') || 'Custom';
	});

	allUserTickers = $derived.by(() => {
		const tickers = new Set<string>();
		for (const a of this.coreAssets) tickers.add(a.ticker);
		for (const a of this.satelliteAssets) tickers.add(a.ticker);
		for (const a of this.stockAssets) tickers.add(a.ticker);
		return [...tickers];
	});

	/** La clave del índice con el que se compara la cartera, o `null`. Es una preferencia del aparato. */
	private claveComparada = $state<string | null>(
		typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY_COMPARED_INDEX)
	);
	indiceComparado = $derived(INDICES_COMPARABLES.find((i) => i.key === this.claveComparada) ?? null);

	compararCon(key: string | null) {
		this.claveComparada = key;
		if (typeof localStorage !== 'undefined') {
			if (key) localStorage.setItem(STORAGE_KEY_COMPARED_INDEX, key);
			else localStorage.removeItem(STORAGE_KEY_COMPARED_INDEX);
		}
		if (key) void this.fetchPrices();
	}

	/**
	 * Los ETF de referencia de los índices que replica la cartera, para poder reconstruir el
	 * patrimonio de los días sin valor liquidativo del fondo. Ver `priceProxyOf`.
	 *
	 * Son **por índice y no por activo**, así que tres fondos World comparten una sola
	 * petición y una sola entrada de caché. Y se piden aparte de `allUserTickers` a propósito:
	 * un proxy no es una posición y no debe aparecer en la cartera — sólo su precio entra en el
	 * mapa, que es inocuo porque las posiciones se construyen desde los activos.
	 */
	proxyTickers = $derived.by(() => {
		const proxies = new Set<string>();
		for (const a of [...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets]) {
			const p = priceProxyOf(a);
			if (p && !this.allUserTickers.includes(p)) proxies.add(p);
		}
		const comparado = this.indiceComparado?.ticker;
		if (comparado && !this.allUserTickers.includes(comparado)) proxies.add(comparado);
		return [...proxies];
	});

	/**
	 * Unidades de `currency` por euro, o `null` si no se sabe.
	 *
	 * ⚠️ **No saberlo no es «uno a uno».** Devolvía 1 para cualquier divisa fuera de una lista de
	 * seis, así que diez mil coronas noruegas valían diez mil euros en vez de unos mil. Sin
	 * cambio, el activo se queda **sin valorar** y la cabecera lo dice.
	 */
	getExchangeRateToEur(currency: string): number | null {
		if (currency === 'EUR') return 1;
		const cotizado = this.prices[`EUR${currency}=X`]?.price;
		return cotizado && cotizado > 0 ? cotizado : (CAMBIO_APROXIMADO[currency] ?? null);
	}

	/** Cuántos euros es una unidad de `currency`, para **enseñar**. 0 si no se sabe: sin valorar. */
	cambioAEuros(currency: string): number {
		const porEuro = this.getExchangeRateToEur(currency);
		return porEuro ? 1 / porEuro : 0;
	}

	/**
	 * El cambio que se puede **apuntar** en `Transaction.fxRate`, o `null` si no hay uno cotizado.
	 *
	 * ⚠️ Más estricto que `cambioAEuros` a propósito: una cifra aproximada en pantalla se corrige
	 * sola en el siguiente sondeo, y una escrita en el libro decide el coste y la plusvalía para
	 * siempre. Ni el aproximado de `CAMBIO_APROXIMADO` ni «uno a uno» valen aquí.
	 */
	cambioParaApuntar(currency: string): number | null {
		if (currency === 'EUR') return 1;
		const cotizado = this.prices[`EUR${currency}=X`]?.price;
		return cotizado && cotizado > 0 ? 1 / cotizado : null;
	}

	/** La primera divisa de estos activos sin cambio cotizado, o `null` si se puede apuntar todo. */
	divisaSinCambio(...tickers: string[]): string | null {
		const divisas = tickers.map((t) => this.prices[t]?.currency || 'EUR');
		return divisas.find((d) => this.cambioParaApuntar(d) === null) ?? null;
	}

	/** El precio de un activo en euros, que es la divisa del libro y de Hacienda. 0 si no hay. */
	precioEnEuros(ticker: string): number {
		const p = this.prices[ticker];
		return p ? p.price * this.cambioAEuros(p.currency || 'EUR') : 0;
	}

	/** Lo que costó una posición, en euros: exacto si hay libro, y si no el coste medio de hoy. */
	costeEnEuros(ticker: string): number {
		const { useLedger, shares = 0, avgCost = 0 } = this.holdings[ticker] ?? {};
		if (useLedger) return this.ledgerHoldings[ticker]?.totalCostBase ?? 0;
		return shares * avgCost * this.cambioAEuros(this.prices[ticker]?.currency || 'EUR');
	}

	/**
	 * Precios **en la divisa del activo** más el multiplicador a divisa base.
	 *
	 * Deliberadamente no convierte `price`. El contrato de `calculatePortfolioState`
	 * es «precio crudo × fxRate», el mismo que usa para el coste
	 * (`avgCost × fxRate`, y `avgCost` está guardado en divisa del activo). Cuando
	 * esto devolvía el precio ya convertido *y además* el multiplicador, la función
	 * aplicaba el cambio dos veces: una posición en dólares aparecía un 7,4 % por
	 * debajo de su valor y una en libras un 17,6 % por encima. El coste salía bien,
	 * así que el error se concentraba entero en el beneficio (−32,5 % en el caso de
	 * MSFT de la demo).
	 *
	 * Si alguna vez hace falta el precio ya convertido, multiplícalo por `fxRate`
	 * en el punto de uso; no lo conviertas aquí.
	 */
	pricesWithFx: Record<string, PriceData> = $derived.by(() => this.preciosEn(ui.baseCurrency));

	private preciosEn(base: string): Record<string, PriceData> {
		const res: Record<string, PriceData> = {};
		for (const [ticker, data] of Object.entries(this.prices)) {
			const origen = this.getExchangeRateToEur(data.currency || 'EUR');
			const destino = this.getExchangeRateToEur(base);
			res[ticker] = origen && destino ? { ...data, fxRate: destino / origen } : { ...data, price: 0, fxRate: 1 };
		}
		return res;
	}

	portfolioState: PortfolioState = $derived(calculatePortfolioState(this.coreActivos, this.effectiveHoldings, this.pricesWithFx));
	satelliteState: PortfolioState = $derived(calculatePortfolioState(this.satelliteActivos, this.effectiveHoldings, this.pricesWithFx));
	stockState: PortfolioState = $derived(calculatePortfolioState(this.stockActivos, this.effectiveHoldings, this.pricesWithFx));
	globalCapital = $derived(this.portfolioState.totalCapital + this.satelliteState.totalCapital + this.stockState.totalCapital);
	globalProfit = $derived(this.portfolioState.totalProfit + this.satelliteState.totalProfit + this.stockState.totalProfit);
	globalInvested = $derived(this.portfolioState.totalInvested + this.satelliteState.totalInvested + this.stockState.totalInvested);
	globalProfitPercent = $derived(this.globalInvested > 0 ? this.globalProfit / this.globalInvested : 0);
	globalAnnualCost = $derived(this.portfolioState.totalAnnualCost + this.satelliteState.totalAnnualCost + this.stockState.totalAnnualCost);
	globalWeightedAverageTer = $derived(this.globalCapital > 0 ? this.globalAnnualCost / this.globalCapital : 0);
	globalDailyChangeValue = $derived(this.portfolioState.dailyChangeValue + this.satelliteState.dailyChangeValue + this.stockState.dailyChangeValue);
	globalDailyChangePercent = $derived(this.globalCapital > 0 ? this.globalDailyChangeValue / this.globalCapital : 0);

	/**
	 * Lo que las cifras de arriba **no** incluyen porque no hay cotización con la que
	 * valorarlo, sumando los tres bloques. `undefined` cuando no hay nada fuera.
	 *
	 * ⚠️ Existe porque sin esto el arreglo estaría a medias: dejar la posición fuera de
	 * los agregados evita la pérdida del 100 % inventada, pero **baja el capital global
	 * en silencio**, que es cambiar un número mal por otro sin explicación. El aviso va
	 * pegado a la cifra de la cabecera y no dentro del cajón a propósito: con un solo
	 * bloque las cajas no son pulsables, así que ahí el cajón no se puede abrir.
	 */
	globalUnpriced: { count: number; cost: number } | undefined = $derived.by(() => {
		const partes = [this.portfolioState, this.satelliteState, this.stockState]
			.map((estado) => estado.unpriced)
			.filter((u): u is { count: number; cost: number } => u !== undefined);
		if (partes.length === 0) return undefined;
		return {
			count: partes.reduce((suma, u) => suma + u.count, 0),
			cost: partes.reduce((suma, u) => suma + u.cost, 0)
		};
	});

	/** Posiciones que no entran en la rentabilidad porque no se sabe lo que costaron. */
	globalUncosted = $derived(
		(this.portfolioState.uncosted ?? 0) + (this.satelliteState.uncosted ?? 0) + (this.stockState.uncosted ?? 0)
	);

	sparklineVersion = $state(0); // Incrementa solo cuando cambian los sparklines de la API


	/**
	 * Días que cubre la reconstrucción **como mínimo**, y techo de lo que se llega a pedir.
	 *
	 * ⚠️ Esto era una sola constante de 30 que decía «limitado por lo que da el sparkline de
	 * Yahoo», y era falso: `/api/prices` ya pedía a Yahoo desde el 20 de diciembre del año
	 * anterior —entre 160 y 250 cierres— y los tiraba con un `slice(-30)`. Lo limitaba el
	 * endpoint, no la fuente.
	 */
	static readonly HISTORY_DAYS = 30;
	/** Cinco años, el mismo techo que sirve el endpoint (`SPARKLINE_DIAS_MAX`). */
	static readonly HISTORY_DAYS_MAX = 1830;

	/**
	 * Hasta dónde tiene sentido reconstruir, decidido por **el dato y no por una constante**.
	 *
	 * La reconstrucción multiplica participaciones por el precio de cada día, y las
	 * participaciones de una fecha pasada salen del libro de operaciones o del log de
	 * ediciones. Sin ninguno de los dos, `sharesAt()` devuelve las de hoy para todo el pasado
	 * y lo marca `estimated`: ampliar la ventana ahí no añade historia, **agranda el tramo
	 * inventado**. Y ese tramo es justo el que se excluyó del cálculo de rentabilidades por
	 * contaminarlas.
	 *
	 * Así que se pide tanto histórico como respalde el dato más antiguo que se conoce, con el
	 * mínimo de 30 días de siempre para quien no lleva libro. El otro límite —hasta dónde
	 * llega la serie de precios de cada activo— no se puede saber desde aquí y lo resuelve la
	 * propia reconstrucción marcando `paddedBefore`: medido, Yahoo tiene 229 cierres de un
	 * fondo indexado corriente y 515 de un ETF, así que varía por activo.
	 */
	ventanaHistorica: number = $derived.by(() => {
		const fechas: number[] = [];
		for (const t of this.transactions) fechas.push(t.date);
		for (const e of this.holdingEdits) fechas.push(e.date);
		if (fechas.length === 0) return PortfolioStore.HISTORY_DAYS;

		const masAntigua = Math.min(...fechas);
		const dias = Math.round((hoyDeCalendario() - diaDeOperacion(masAntigua)) / DAY_MS) + 1;
		return Math.min(Math.max(dias, PortfolioStore.HISTORY_DAYS), PortfolioStore.HISTORY_DAYS_MAX);
	});

	/** A qué categoría pertenece cada ticker, sin depender de `asset.category`. */
	private categoryByTicker = $derived.by(() => {
		const map: Record<string, AssetCategory> = {};
		for (const a of this.coreAssets) map[a.ticker] = 'core';
		for (const a of this.satelliteAssets) map[a.ticker] = 'satellite';
		for (const a of this.stockAssets) map[a.ticker] = 'stocks';
		return map;
	});

	/** Lo que se tiene **y** lo que ya se vendió entero, que vale cero hoy y no lo valía antes. */
	allPositions: PortfolioPosition[] = $derived([
		...this.portfolioState.positions,
		...this.satelliteState.positions,
		...this.stockState.positions,
		...calculatePortfolioState(this.activosCerrados, this.effectiveHoldings, this.pricesWithFx).positions
	]);

	/**
	 * La posición de un activo, mire donde mire quien pregunta.
	 *
	 * Existe para no abrir `allPositions` entero: quien necesita una posición suelta
	 * —la ficha del activo— no tiene por qué recibir las tres carteras concatenadas
	 * y elegir. La lista sigue siendo privada.
	 */
	posicionDe(ticker: string): PortfolioPosition | undefined {
		return this.allPositions.find((p) => p.asset.ticker === ticker);
	}

	/**
	 * Valor actual en divisa base de una participación de cada activo.
	 *
	 * Se deriva del valor que la app ya muestra (`totalValue / holdings`) en lugar
	 * de recalcular la conversión de divisa. Así el último punto del gráfico
	 * coincide por construcción con el patrimonio de cabecera y las dos cifras no
	 * pueden contradecirse.
	 */
	perShareBase: Record<string, number> = $derived.by(() => {
		const map: Record<string, number> = {};
		for (const pos of this.allPositions) {
			const { ticker } = pos.asset;
			map[ticker] =
				pos.holdings > 0
					? pos.totalValue / pos.holdings
					: pos.unitPrice * (this.pricesWithFx[ticker]?.fxRate ?? 1);
			/*
			 * Lo que ya no se tiene puede no cotizar en ningún sitio, y valió algo: se cuenta con el
			 * último precio al que se movió. Lo que sí se tiene se queda sin valorar, como en la
			 * cabecera.
			 */
			if (!(map[ticker] > 0) && this.tickersCerrados.has(ticker)) {
				const ultima = anclasDelLibro(ticker, this.transactions).at(-1);
				map[ticker] = (ultima?.precio ?? 0) * (this.getExchangeRateToEur(ui.baseCurrency) ?? 1);
			}
		}
		return map;
	});

	/** Unidades de `currency` por euro, día a día. Sin serie, el cambio de hoy para todos. */
	private cambioDiario(currency: string, days: number, hoy: number): number[] {
		const deHoy = this.getExchangeRateToEur(currency) ?? 0;
		const par = this.prices[`EUR${currency}=X`];
		return serieDePrecios({ cierres: cierresDe(par), precioHoy: deHoy, days, hoy }).series.map((c) => c || deHoy);
	}

	/** Los cierres de un activo en euros, cada uno con el cambio de su día. */
	private cierresEnEuros(ticker: string, days: number, hoy: number): Cierres {
		const precio = this.prices[ticker];
		const cambio = this.cambioDiario(precio?.currency || 'EUR', days, hoy);
		const { precios, dias } = cierresDe(precio);
		const primerDia = hoy / DAY_MS - (days - 1);
		return {
			dias,
			precios: precios?.map((p, i) => {
				// Sin fechas no se sabe de qué día es, y se usa el de hoy.
				const delDia = cambio[Math.max(0, (dias?.[i] ?? Infinity) - primerDia)] ?? cambio[days - 1];
				return delDia > 0 ? p / delDia : 0;
			})
		};
	}

	/**
	 * Los activos cuyo precio no es el de sus operaciones, con cuánto se separan.
	 *
	 * ⚠️ Un fondo enlazado a otra clase no da ningún error: se valora, se dibuja y se rebalancea con
	 * un precio ajeno. Quien lo sabe es el libro.
	 */
	preciosQueNoCuadran: { ticker: string; name: string; desfase: number }[] = $derived.by(() => {
		const days = this.ventanaHistorica;
		const hoy = hoyDeCalendario();
		return this.allPositions.flatMap(({ asset: { ticker, name } }) => {
			if (!this.holdings[ticker]?.useLedger || this.tickersCerrados.has(ticker) || ticker.startsWith('CASH-')) return [];
			const desfase = desfaseDePrecio(this.cierresEnEuros(ticker, days, hoy), anclasDelLibro(ticker, this.transactions));
			return desfase === null ? [] : [{ ticker, name, desfase }];
		});
	});

	/**
	 * El precio de un activo cada día de la ventana, **en la divisa en que se mira la cartera**.
	 *
	 * ⚠️ Con el cambio de cada día y no con el de hoy: una acción en dólares sube o baja en euros
	 * también cuando el dólar se mueve, y en dieciocho meses se ha movido más de un 10 %.
	 */
	private serieDe(asset: Asset, days: number, hoy: number): SerieCompleta {
		const { ticker } = asset;
		const base = this.cambioDiario(ui.baseCurrency, days, hoy);
		const enBase = (serie: SerieCompleta) => ({ ...serie, series: serie.series.map((p, i) => p * base[i]) });

		// El efectivo no cotiza: vale uno todos los días, más el interés que lleve devengado.
		if (ticker.startsWith('CASH-')) {
			const linea = this.positionTimelines.find((t) => t.ticker === ticker);
			const conLibro = this.holdings[ticker]?.useLedger && linea;
			const series = conLibro
				? serieRemunerada(linea, asset.manualInterestRate ?? 0, days, hoy)
				: new Array(days).fill(1);
			return enBase({ series, paddedBefore: 0, estimadoConProxy: 0, conOperaciones: false });
		}

		const proxy = priceProxyOf(asset);
		return enBase(
			serieDePrecios({
				cierres: this.cierresEnEuros(ticker, days, hoy),
				precioHoy: this.precioEnEuros(ticker),
				proxy: proxy && proxy !== ticker ? cierresDe(this.prices[proxy]) : undefined,
				anclas: this.holdings[ticker]?.useLedger ? anclasDelLibro(ticker, this.transactions) : [],
				days,
				hoy
			})
		);
	}

	/**
	 * Una línea temporal por activo, con los tramos en los que las participaciones
	 * fueron constantes.
	 *
	 * El ledger y el log de ediciones producen la misma estructura: el resto del
	 * cálculo no distingue de dónde vino, así que el modo manual y el modo ledger
	 * comparten exactamente el mismo camino de código.
	 */
	positionTimelines: PositionTimeline[] = $derived.by(() => {
		const delLibro = this.transactions.filter(
			(t) => this.holdings[t.ticker]?.useLedger && this.allUserTickers.includes(t.ticker)
		);
		const traspasos = traspasosCompletos(delLibro);
		return this.allUserTickers.map((ticker) =>
			this.holdings[ticker]?.useLedger
				? buildTimelineFromLedger(ticker, delLibro, traspasos)
				: buildTimelineFromEdits(ticker, this.effectiveHoldings[ticker]?.shares ?? 0, this.holdingEdits)
		);
	});

	/**
	 * Las tres series del gráfico más las dos rentabilidades.
	 *
	 * Reconstruye tramo a tramo en lugar de multiplicar las participaciones de hoy
	 * por los precios del pasado: eso último reescribía los 30 días cada vez que
	 * se editaba una posición.
	 */
	performanceSeries: PerformanceSeries = $derived.by(() => {
		// Dependencia explícita para recalcular solo cuando cambian los sparklines
		// y no en cada tick de precio.
		this.sparklineVersion;

		const days = this.ventanaHistorica;
		const hoy = hoyDeCalendario();
		const priceSeries: Record<string, number[]> = {};
		const paddedBefore: Record<string, number> = {};

		let diasConProxy = 0;
		let conOperaciones = false;
		const coste: Record<string, number> = {};
		for (const pos of this.allPositions) {
			const serie = this.serieDe(pos.asset, days, hoy);
			priceSeries[pos.asset.ticker] = serie.series;
			paddedBefore[pos.asset.ticker] = serie.paddedBefore;
			diasConProxy = Math.max(diasConProxy, serie.estimadoConProxy);
			conOperaciones ||= serie.conOperaciones;
			// Sin coste conocido, la ganancia de hoy es cero y no el valor entero, como en la cabecera.
			coste[pos.asset.ticker] = pos.costMissing ? pos.totalValue : pos.totalCost;
		}

		/*
		 * ⚠️ Un activo sin precio queda fuera **entero**, con sus aportaciones: contarlas sin su
		 * valor restaba ese dinero de la rentabilidad el día en que entró. Y los importes del libro
		 * están en euros, así que se pasan a la divisa de la pantalla con el cambio de su día.
		 */
		const base = this.cambioDiario(ui.baseCurrency, days, hoy);
		const cambioDel = (fecha: number) => base[Math.max(0, Math.round((fecha - hoy) / DAY_MS) + days - 1)] ?? base[days - 1];
		const timelines = this.positionTimelines
			.filter((t) => this.perShareBase[t.ticker] > 0)
			.map((t) =>
				this.holdings[t.ticker]?.useLedger
					? { ...t, flows: t.flows.map((f) => ({ ...f, amount: f.amount * cambioDel(f.date) })) }
					: t
			);

		const reconstructed = reconstructDailySeries({
			timelines,
			today: new Date(hoy),
			priceSeries,
			perShareBase: this.perShareBase,
			paddedBefore,
			categoryOf: this.categoryByTicker,
			days
		});

		const points = overlaySnapshots(
			reconstructed,
			this.history.map((h) => ({
				date: h.date,
				total: h.value,
				core: h.core,
				satellite: h.satellite,
				stocks: h.stocks
			}))
		);

		/**
		 * La fecha guardada más antigua, que puede quedar muy por detrás de la ventana:
		 * la reconstrucción llega hasta donde llega el sparkline (30 días) mientras los
		 * snapshots se acumulan indefinidamente. Sin este dato el gráfico no puede
		 * distinguir «no hay más historial» de «hay más y no cabe», y por eso sus rangos
		 * `YTD` y `Todo` no advertían nada.
		 */
		const conocidas = [
			...this.history.map((h) => h.date),
			// El libro puede llegar más atrás que la ventana, y eso también es historial.
			...this.transactions.map((t) => formatDate(new Date(diaDeOperacion(t.date))))
		];
		const oldestKnownDate = conocidas.reduce<string | null>(
			(oldest, d) => (oldest === null || d < oldest ? d : oldest),
			null
		);

		const aportado = aportadoDiario(timelines, { days, hoy, costeDe: (t) => coste[t] ?? 0 });
		return buildPerformanceSeries(points, aportado, oldestKnownDate, diasConProxy, conOperaciones);
	});

	/**
	 * El precio del índice comparado cada día de la ventana, en la divisa de la pantalla y al cambio
	 * de su día. Los días de los que no hay cierre van a cero: aquí no se estima nada.
	 */
	serieComparada: number[] | null = $derived.by(() => {
		const ticker = this.indiceComparado?.ticker;
		if (!ticker || !this.prices[ticker]) return null;
		const days = this.ventanaHistorica;
		const hoy = hoyDeCalendario();
		const base = this.cambioDiario(ui.baseCurrency, days, hoy);
		const { series, paddedBefore } = serieDePrecios({
			cierres: cierresDe(this.prices[ticker]),
			precioHoy: this.precioEnEuros(ticker),
			days,
			hoy
		});
		return series.map((p, i) => (i < paddedBefore ? 0 : p * base[i]));
	});

	/** Cambios registrados que el usuario todavía no ha clasificado. */
	unclassifiedEdits: HoldingEdit[] = $derived(
		this.holdingEdits.filter((e) => e.reason === 'unclassified')
	);

	/** El cambio pendiente más reciente de cada activo, para el aviso de la tarjeta. */
	pendingEditByTicker: Record<string, HoldingEdit> = $derived.by(() => {
		const map: Record<string, HoldingEdit> = {};
		for (const edit of this.unclassifiedEdits) {
			const current = map[edit.ticker];
			if (!current || edit.createdAt > current.createdAt) map[edit.ticker] = edit;
		}
		return map;
	});


	rebalanceResult: RebalanceResult | null = $derived(this.contribution > 0 && Object.keys(this.prices).length > 0 ? calculateRebalance(this.coreActivos, this.effectiveHoldings, this.pricesWithFx, this.contribution) : null);
	/** Hay algo que perder: activos añadidos, aunque aún no tengan participaciones. */
	tieneActivos = $derived(this.coreAssets.length + this.satelliteAssets.length + this.stockAssets.length > 0);
	hasAnyHoldings = $derived(Object.values(this.effectiveHoldings).some((h) => h.shares > 0));

	/**
	 * Rebalanceo con su coste fiscal: qué se puede mover gratis por traspaso y
	 * qué obliga a vender.
	 *
	 * Se calcula por categoría porque es donde los pesos objetivo existen. La
	 * aportación configurada entra para poder comparar «corregir hoy» contra
	 * «corregir en N meses aportando».
	 */
	/**
	 * ⚠️ El panel fiscal va **siempre en euros**, sea cual sea la divisa en la que se mire la
	 * cartera: los tramos del ahorro y los lotes del libro están en euros, y compararlos con un
	 * valor en dólares inventaba plusvalía por el tipo de cambio.
	 */
	private posicionesEnEuros(estado: PortfolioState): PortfolioPosition[] {
		const aEuros = this.cambioAEuros(ui.baseCurrency);
		return estado.positions.map((p) => ({
			...p,
			unitPrice: this.precioEnEuros(p.asset.ticker),
			totalCost: p.totalCost * aEuros,
			totalValue: p.totalValue * aEuros,
			targetValue: p.targetValue * aEuros,
			profit: p.profit * aEuros
		}));
	}

	private categoriasEnEuros = $derived.by(() => [
		{ category: 'core' as const, positions: this.posicionesEnEuros(this.portfolioState) },
		{ category: 'satellite' as const, positions: this.posicionesEnEuros(this.satelliteState) },
		{ category: 'stocks' as const, positions: this.posicionesEnEuros(this.stockState) }
	]);

	taxAwareRebalance = $derived.by(() =>
		calculateTaxAwareRebalance(this.categoriasEnEuros, this.transactions, {
			contribution: this.contribution * this.cambioAEuros(ui.baseCurrency)
		})
	);

	/** Cuánto habría que aportar al mes para tenerla cuadrada en `meses`, en la divisa que se mira. */
	aportacionParaCuadrarEn(meses: number): number | null {
		const euros = aportacionParaCuadrarEn(this.categoriasEnEuros, meses);
		const cambio = this.cambioAEuros(ui.baseCurrency);
		return euros === null || !(cambio > 0) ? null : Math.ceil(euros / cambio / 10) * 10;
	}

	/** Los pesos hoy y tras cada una de las próximas `meses` aportaciones. */
	pesosAportando(meses: number): Record<string, number>[] {
		return trayectoriaAportando(
			this.categoriasEnEuros,
			this.taxAwareRebalance.contributionUsed,
			meses
		);
	}

	/** Los pesos de hoy y los que quedarían haciendo ya todo lo que no tributa. */
	pesosTraspasando(): { antes: Record<string, number>; despues: Record<string, number> } {
		const gratis = this.taxAwareRebalance.plans.flatMap((p) => p.moves).filter((m) => m.taxFree);
		return {
			antes: pesosTrasMover(this.categoriasEnEuros, []),
			despues: pesosTrasMover(this.categoriasEnEuros, gratis)
		};
	}

	/** Lo que toca hacer este mes, en una respuesta. Ver `respuesta-del-mes.ts`. */
	respuestaDelMes = $derived.by(() =>
		respuestaDelMes({
			nucleo: this.portfolioState.positions,
			resto: [...this.satelliteState.positions, ...this.stockState.positions],
			hayPrecios: Object.keys(this.prices).length > 0,
			aportacion: this.rebalanceResult,
			plan: this.taxAwareRebalance,
			aportadoEsteMes: this.aportadoEsteMes
		})
	);

	/** Euros ya apuntados este mes como compra en el núcleo, que es donde va la aportación. */
	aportadoEsteMes = $derived.by(() => {
		// El mes cambia sin que cambie nada más: se mira de nuevo con cada sondeo de precios.
		void this.timestamp;
		return aportadoEnElMes(this.transactions, this.coreAssets.map((a) => a.ticker), Date.now());
	});

	/**
	 * Exposición real por región y sector, y solapamiento entre posiciones.
	 *
	 * Sobre las tres categorías juntas: al usuario le da igual en qué cajón haya
	 * puesto su S&P 500, lo que quiere saber es cuánto EEUU tiene en total.
	 */
	lookThrough = $derived.by(() => calculateLookThrough(this.allPositions));

	/**
	 * Concentración por empresa: cuánto apunta a la misma compañía sumando lo
	 * que va dentro de los fondos y lo que se tiene suelto.
	 *
	 * Sobre las tres categorías y con el **patrimonio global** como denominador,
	 * porque «un 7 % de tu cartera está en Apple» solo es verdad sobre el total.
	 */
	concentracion = $derived.by(() =>
		calcularConcentracion(this.allPositions, { patrimonioTotal: this.globalCapital })
	);

	get btcPrice() { return this.prices['BTC-EUR']?.price || 0; }
	get ethPrice() { return this.prices['ETH-EUR']?.price || 0; }
	get eurUsd() { return this.prices['EURUSD=X']?.price || 1.10; }
	get eurCad() { return this.prices['EURCAD=X']?.price || 1.50; }
	get isLocal() { return storageProvider.isLocal; }

	constructor() {
		this.initAuth();
		this.initPolling();
	}

	private async initAuth() {
		if (typeof window === 'undefined') return;
		
		// 1. Carga inmediata desde Storage (SWR approach)
		this.loadFromStorage();
		
		// 2. Si tenemos activos locales, disparamos fetch de precios de inmediato 
		// sin esperar a Firebase o Auth.
		if (this.hasAnyHoldings) {
			this.fetchPrices();
		}

		if (!storageProvider.onAuthStateChanged) {
			this.isInitialized = true;
			this.loading = false;
			return;
		}

		// Paralelizar getRedirectResult con el listener de auth
		if (!storageProvider.isLocal) {
			import('$lib/firebase').then(async ({ auth }) => {
				if (auth) {
					const { getRedirectResult } = await import('firebase/auth');
					getRedirectResult(auth).catch(e => console.error('Redirect result error:', e));
				}
			}).catch(e => console.error('Firebase load error:', e));
		}

		this.authUnsubscribe = storageProvider.onAuthStateChanged(async (user) => {
			this.authLoading = false;
			this.user = user;
			
			this.nubeLista = false;
			this.historialListo = false;
			if (user) {
				await this.loadFromCloud();
				// Después de la carga inicial, no antes: la escucha compara contra la revisión
				// leída, y sin haberla anotado el primer aviso sería un falso positivo.
				this.escucharLaNube(user.uid);
			} else {
				this.dejarDeEscucharLaNube();
				/*
				 * ⚠️ Aquí se marca como **hecho sin sesión** lo que haya en este navegador, y tiene
				 * que ser antes de que nadie pulse «Entrar»: después ya no hay forma de distinguir
				 * una cartera de prueba de un cambio de la cuenta que no llegó a subir.
				 */
				if (!this.meta) this.guardarMeta({ uid: null, rev: null, pendiente: true, libro: null });
			}

			this.isInitialized = true;
			this.loading = false;
			this.authReady = true;
		}) as (() => void) | undefined;

		// Reducimos el timeout de seguridad a 2s (era 4s)
		setTimeout(() => {
			if (!this.isInitialized) {
				this.isInitialized = true;
				this.loading = false;
				this.authReady = true;
			}
		}, 2000);
	}

	private pollingTimeoutId: ReturnType<typeof setTimeout> | undefined;
	private consecutiveErrors = 0;
	private basePollingInterval = 30000;
	private maxPollingInterval = 300000; // 5 minutos
	private visibilityHandler: (() => void) | undefined;
	private authUnsubscribe: (() => void) | undefined;
	private isFetching = false;
	/** Conjunto de tickers para el que ya se pidió el histórico largo. Ver `fetchPrices`. */
	private firmaHistorialPedido = '';
	private firmaCerradosPedida = '';
	/** Alguien pidió precios con otra petición en marcha: esa no llevaba sus activos. */
	private repetirPrecios = false;

	/** Conjunto de tickers para el que ya se pidieron los fundamentales. Ver `asegurarFundamentales`. */
	private firmaFundamentalesPedida = '';
	private fundamentalesEnCurso = false;

	/**
	 * De quién es lo que hay en este navegador, qué revisión de la nube tiene debajo y qué le
	 * falta por subir. Se guarda en disco con cada cambio. `null`: navegador que viene de una
	 * versión sin marca, y no se estrena hasta saber de quién es.
	 *
	 * ⚠️ **`meta.rev` es la memoria de contra qué se puede escribir.** Se manda en cada guardado
	 * como *compare-and-set* y la escritura se rechaza si la nube ya no está ahí — que es lo que
	 * impide que una pestaña con el estado de hace horas lo suba encima del bueno.
	 */
	private meta: MetaSync | null = null;
	/**
	 * El libro que tenía la nube la última vez que esta pestaña lo vio. `null`: no se sabe.
	 *
	 * En memoria y no en disco, porque es de **esta pestaña**: `localStorage` lo comparten
	 * todas, y con la base de otra una operación suya parecería borrada aquí.
	 */
	private baseLibro: BaseDelLibro | null = null;
	/** Esta sesión ha leído la nube. Hasta entonces no se escribe en ella. */
	private nubeLista = false;
	/** El historial guardado se ha leído: sin eso, guardar el punto de hoy borraría los demás. */
	private historialListo = false;
	/** El navegador se está vaciando —cierre de sesión, cuenta borrada—: ya no se escribe nada. */
	private cerrado = false;
	/** Sube con cada cambio local: dice si se tocó algo mientras una subida estaba en camino. */
	private edicion = 0;
	/** Baja de la escucha en tiempo real. Ver `escucharLaNube`. */
	private bajaDeEscucha: (() => void) | null = null;
	private temporizadorDeSubida: ReturnType<typeof setTimeout> | undefined;

	/** Las versiones de este navegador que se apartaron en vez de pisarse. Ver `apartarCopia`. */
	private copias = $state<CopiaApartada[]>([]);

	/**
	 * Todo lo que habla con la nube va de uno en uno.
	 *
	 * ⚠️ Había una bandera de «guardando» y quien la encontraba puesta **se iba sin hacer nada**.
	 * Al rechazarse una escritura, la recarga intentaba subir con la bandera aún puesta: ni subía
	 * ni aplicaba la nube, y el siguiente cambio pisaba al otro dispositivo — justo lo que el
	 * rechazo acababa de impedir. Una cola no tiene ese camino.
	 */
	private colaNube: Promise<unknown> = Promise.resolve();
	private enSerie<T>(tarea: () => Promise<T>): Promise<T> {
		const turno = this.colaNube.then(tarea);
		this.colaNube = turno.catch(() => {});
		return turno;
	}

	private initPolling() {
		if (typeof window === 'undefined') return;
		
		const scheduleNext = (delay: number) => {
			if (this.pollingTimeoutId) clearTimeout(this.pollingTimeoutId);
			this.pollingTimeoutId = setTimeout(async () => {
				if (document.visibilityState === 'visible' && !this.loading && this.hasAnyHoldings) {
					await this.fetchPrices();
				}
				
				// Calcular siguiente delay basándose en errores
				let nextDelay = this.basePollingInterval;
				if (this.consecutiveErrors > 0) {
					nextDelay = Math.min(this.basePollingInterval * Math.pow(2, this.consecutiveErrors), this.maxPollingInterval);
				}
				scheduleNext(nextDelay);
			}, delay);
		};

		// Iniciar ciclo
		scheduleNext(this.basePollingInterval);

		this.visibilityHandler = () => { 
			if (document.visibilityState === 'visible') {
				// Al volver a la pestaña, si llevamos mucho esperando o hubo errores, forzamos un fetch inmediato
				if (!this.loading && this.hasAnyHoldings) {
					this.fetchPrices(); 
				}
			}
		};
		document.addEventListener('visibilitychange', this.visibilityHandler);
		window.addEventListener('online', this.alVolverLaRed);
	}

	/** Lo que se tocó sin conexión se quedaba sin subir hasta el siguiente cambio. */
	private alVolverLaRed = () => {
		if (this.meta?.pendiente) this.scheduleCloudSave();
	};

	private cleanupPolling() {
		if (this.pollingTimeoutId) clearTimeout(this.pollingTimeoutId);
		clearTimeout(this.temporizadorDeSubida);
		window.removeEventListener('online', this.alVolverLaRed);
		if (this.visibilityHandler) document.removeEventListener('visibilitychange', this.visibilityHandler);
		if (this.authUnsubscribe) this.authUnsubscribe();
		// Una escucha de Firestore que sobrevive al store es una fuga y, peor, sigue
		// escribiendo en un store que ya nadie mira.
		this.dejarDeEscucharLaNube();
	}

	/** Sube los cambios 300 ms después del último: teclear una cifra no son cinco guardados. */
	private scheduleCloudSave() {
		if (!this.user) return;
		clearTimeout(this.temporizadorDeSubida);
		this.temporizadorDeSubida = setTimeout(() => this.enSerie(() => this.subir()), 300);
	}

	private guardarMeta(meta: MetaSync) {
		this.meta = meta;
		if (typeof localStorage === 'undefined' || this.cerrado) return;
		try { localStorage.setItem(STORAGE_KEY_SYNC, JSON.stringify(meta)); } catch (_) {}
	}

	/** Los cambios del libro que faltan por subir. `null`: no se sabe contra qué comparar. */
	private cambiosPendientes() {
		return this.baseLibro && cambiosDelLibro(this.baseLibro, $state.snapshot(this.transactions) as Transaction[]);
	}

	private async subir() {
		// ⚠️ La demo comparte los campos con la cartera de verdad: sin esto, entrar en ella justo
		// después de un cambio subía la cartera de ejemplo a la cuenta.
		if (!this.user || this.isDemo || this.cerrado) return;
		if (!this.nubeLista) {
			// La lectura inicial falló. Se repite antes de escribir nada, y si vuelve a fallar los
			// cambios siguen aquí, marcados como pendientes.
			await this.reconciliar('arranque');
			if (!this.nubeLista) return;
		}
		if (!this.meta?.pendiente) return;

		const uid = this.user.uid;
		const edicion = this.edicion;
		const libro = $state.snapshot(this.transactions) as Transaction[];
		const cambios = this.cambiosPendientes();
		const guardar = new Set(cambios?.guardar);
		try {
			const rev = await storageProvider.saveUserData(
				uid,
				{ ...this.contenidoLocal(), isPrivate: this.isPrivate, updatedAt: new Date().toISOString() },
				{
					revEsperada: this.meta.rev,
					...(cambios && {
						libro: { guardar: libro.filter((t) => guardar.has(t.id)), borrar: cambios.borrar }
					})
				}
			);
			if (this.user?.uid !== uid) return;
			if (cambios) this.baseLibro = baseDe(libro);
			this.guardarMeta({
				uid,
				rev,
				pendiente: edicion !== this.edicion || !cambios,
				libro: this.cambiosPendientes()
			});
		} catch (e) {
			/*
			 * ⚠️ **Un conflicto NO se reintenta, y esa es la diferencia con cualquier otro
			 * fallo.** Reintentar es literalmente lo que destruía el dato: significa «la
			 * nube cambió desde que la leí», así que volver a mandar lo mío es pisar el
			 * cambio de otro dispositivo otra vez, ahora con más ganas. Se relee, se adopta lo
			 * que haya, y lo de aquí se aparta y **se dice**.
			 */
			if (e instanceof ConflictoDeSincronizacion) {
				console.warn('[Portfolio] La nube cambió desde la última lectura. Recargando.');
				await this.reconciliar('conflicto');
				return;
			}
			console.error('Storage save error:', e);
			ui.addToast(get(LL).toasts.save_error(), 'error');
		}
	}

	/** ¿Hay aquí algo que se pueda perder? */
	private get hayAlgo() {
		const activos = this.coreAssets.length + this.satelliteAssets.length + this.stockAssets.length;
		return activos + this.transactions.length + Object.keys(this.holdings).length > 0;
	}

	private contenidoLocal() {
		return {
			holdings: $state.snapshot(this.holdings) as HoldingsMap,
			contribution: this.contribution,
			coreAssets: $state.snapshot(this.coreAssets) as Asset[],
			satelliteAssets: $state.snapshot(this.satelliteAssets) as Asset[],
			stockAssets: $state.snapshot(this.stockAssets) as Asset[]
		};
	}

	/** Lo que dice la nube, con la misma limpieza que recibe la copia local. */
	private contenidoDeLaNube(d: UserData) {
		return {
			holdings: this.sanitizeHoldings(d.holdings || {}),
			contribution: d.contribution || 0,
			coreAssets: normalizeAssets(d.coreAssets ?? []),
			satelliteAssets: normalizeAssets(d.satelliteAssets ?? []),
			stockAssets: normalizeAssets(d.stockAssets ?? [])
		};
	}

	/**
	 * Lee la nube y la pone de acuerdo con lo que hay aquí.
	 *
	 * ⚠️ **Es el único sitio donde se decide qué copia manda**, y lo usan los tres caminos: el
	 * arranque, una escritura rechazada y el aviso de otro dispositivo. Cada uno tenía su
	 * criterio, y el aviso no leía el libro: lo del móvil llegaba al PC sin sus operaciones, y el
	 * siguiente guardado del PC las borraba de la nube por no tenerlas.
	 *
	 * Se lee todo primero y se decide después **sin esperar a nada**, para que un cambio hecho
	 * durante la lectura entre en la decisión. La regla de quién gana está en `decidirCarga`.
	 */
	private async reconciliar(motivo: 'arranque' | 'conflicto' | 'aviso') {
		const uid = this.user?.uid;
		if (!uid) return;
		// En la demo no se toca nada; `exitDemo` vuelve a pasar por aquí.
		if (this.isDemo) {
			this.nubeLista = false;
			return;
		}

		let nube: UserData | null;
		let libroNube: Transaction[] | null;
		let ajustesNube: HoldingEdit[] | null;
		try {
			[nube, libroNube, ajustesNube] = await Promise.all([
				storageProvider.loadUserData(uid),
				storageProvider.loadTransactions ? storageProvider.loadTransactions(uid) : [],
				storageProvider.loadHoldingEdits
					? storageProvider.loadHoldingEdits(uid).catch((e) => {
							console.error('Holding edits load error:', e);
							return null;
						})
					: []
			]);
		} catch (e) {
			console.error('Storage load error:', e);
			ui.addToast(get(LL).toasts.load_error(), 'error');
			return;
		}
		if (this.user?.uid !== uid || this.isDemo) return;

		const meta = this.meta;
		const local = this.contenidoLocal();
		const libroLocal = $state.snapshot(this.transactions) as Transaction[];
		const deLaNube = nube && this.contenidoDeLaNube(nube);
		const marcaLocal = localStorage.getItem('corebalance_updatedAt');
		const mismoLibro = !libroNube || !hayCambios(cambiosDelLibro(baseDe(libroNube), libroLocal));
		const iguales =
			!!deLaNube && mismaCartera(local, deLaNube) && (meta?.uid === uid || mismoLibro);

		const decision = decidirCarga({
			meta,
			uid,
			nube: nube && { rev: nube.rev ?? null },
			hayLocal: this.hayAlgo,
			iguales,
			localMasReciente:
				!!marcaLocal && !!nube?.updatedAt && new Date(marcaLocal) > new Date(nube.updatedAt)
		});

		try {
			const deOtraCuenta = !!meta?.uid && meta.uid !== uid;
			if (decision === 'nube-con-copia' || (deOtraCuenta && meta.pendiente)) {
				this.apartarCopia(meta?.uid ?? null, this.snapshotForTransfer());
			} else if (!meta && decision === 'subir' && deLaNube && !iguales) {
				// Sólo al estrenar la marca: aquí manda la hora, que puede equivocarse.
				const { holdings, contribution, ...assets } = deLaNube;
				this.apartarCopia(uid, {
					v: SYNC_PAYLOAD_VERSION,
					assets,
					holdings,
					contribution,
					transactions: libroNube ?? []
				});
			}
		} catch (e) {
			// Sin copia no se sustituye nada: la nube sigue bien y lo de aquí, también.
			console.error('Backup copy error:', e);
			ui.addToast(get(LL).toasts.load_error(), 'error');
			return;
		}

		const esSuyo = !meta || meta.uid === uid || (meta.uid === null && decision === 'subir');
		if (decision !== 'subir') {
			const c = deLaNube ?? this.contenidoDeLaNube({} as UserData);
			if (deLaNube || decision === 'vaciar') {
				this.holdings = c.holdings;
				this.contribution = c.contribution;
				this.coreAssets = c.coreAssets;
				this.satelliteAssets = c.satelliteAssets;
				this.stockAssets = c.stockAssets;
				this.isPrivate = nube?.isPrivate ?? this.isPrivate;
			}
		}

		if (libroNube) {
			this.transactions = fusionarLibro(
				libroNube,
				libroLocal,
				cambiosQueAplicar({
					meta,
					uid,
					decision,
					hayNube: nube !== null,
					pendientes: this.cambiosPendientes(),
					enLocal: libroLocal.length,
					enNube: libroNube.length
				})
			);
			this.baseLibro = baseDe(libroNube);
		} else {
			/**
			 * ⚠️ **Una lectura fallida no es un libro vacío**: se conserva el de aquí, si es de
			 * esta cuenta, y **se avisa**. Si tampoco se sabe qué tenía la nube, no se sube ni se
			 * borra ninguna operación hasta que una lectura funcione.
			 */
			console.warn('[Portfolio] No se pudo leer el libro de movimientos de la nube. Se conserva la copia local.');
			ui.addToast(get(LL).toasts.ledger_load_failed(), 'error');
			if (!esSuyo) {
				this.transactions = [];
				this.baseLibro = null;
			}
		}

		// Los ajustes se unen por id: quedarse con una de las dos versiones convertiría el cambio
		// del otro dispositivo en un escalón falso del gráfico.
		const ajustesLocales = esSuyo ? ($state.snapshot(this.holdingEdits) as HoldingEdit[]) : [];
		this.holdingEdits = mergeHoldingEdits(ajustesLocales, ajustesNube ?? []);

		const libro = this.cambiosPendientes();
		const pendiente = decision === 'subir' || (libro ? hayCambios(libro) : this.transactions.length > 0);
		this.guardarMeta({ uid, rev: nube?.rev ?? null, pendiente, libro });
		this.nubeLista = true;
		this.syncLocalStorage();
		if (ajustesNube && ajustesLocales.length > 0) this.persistHoldingEdits();
		if (pendiente) this.scheduleCloudSave();

		const { toasts } = get(LL);
		if (decision === 'nube-con-copia') {
			ui.addToast(motivo === 'arranque' ? toasts.sync_local_set_aside() : toasts.sync_conflict(), 'info');
		} else if (motivo === 'aviso' && !(iguales && mismoLibro)) {
			ui.addToast(toasts.sync_remote_change(), 'info');
		}
	}

	/**
	 * Guarda aparte una versión que está a punto de dejar de verse, para que se pueda descargar.
	 *
	 * ⚠️ **Lanza si no puede guardarla**, y quien llama no sustituye nada: una copia que no
	 * existe es justo lo que no se puede anunciar. Sólo se conservan las tres últimas.
	 */
	private apartarCopia(uid: string | null, respaldo: Respaldo) {
		const copia = { uid, fecha: Date.now(), respaldo };
		const todas = [copia, ...($state.snapshot(this.copias) as CopiaApartada[])].slice(0, 3);
		try {
			localStorage.setItem(STORAGE_KEY_COPIES, JSON.stringify(todas));
			this.copias = todas;
		} catch {
			// Sin sitio para todas: la que importa es la de ahora.
			localStorage.setItem(STORAGE_KEY_COPIES, JSON.stringify([copia]));
			this.copias = [copia];
		}
	}

	/** Las copias que puede ver quien está usando la app: las suyas y las hechas sin sesión. */
	get copiasApartadas(): CopiaApartada[] {
		return this.copias.filter((c) => c.uid === null || c.uid === this.user?.uid);
	}

	/**
	 * ⚠️ **Escuchar la nube es la mitad que faltaba, y sin ella la guarda de revisión
	 * solo convierte una pérdida silenciosa en un aviso.**
	 *
	 * `loadFromCloud()` se llamaba desde un único sitio, el callback de la sesión, así
	 * que una pestaña ya abierta **no volvía a leer la nube nunca**: seguía enseñando lo
	 * de hace horas. El `visibilitychange` que ya existía refresca **precios**, no datos.
	 * Con esto, un cambio hecho en el otro dispositivo llega solo.
	 *
	 * ⚠️ Se ignora un documento cuya revisión no sea **mayor** que la vista, y se mira **en su
	 * turno de la cola**: el aviso de una escritura propia puede llegar antes que su
	 * confirmación, y mirado al vuelo parecería de otro dispositivo.
	 */
	private escucharLaNube(uid: string) {
		this.dejarDeEscucharLaNube();
		if (!storageProvider.subscribeUserData) return;
		this.bajaDeEscucha = storageProvider.subscribeUserData(uid, (userData) => {
			void this.enSerie(async () => {
				if (this.user?.uid !== uid) return;
				const rev = userData.rev ?? null;
				if (this.nubeLista && (rev === null || rev <= (this.meta?.rev ?? 0))) return;
				await this.reconciliar('aviso');
			});
		});
	}

	private dejarDeEscucharLaNube() {
		if (this.bajaDeEscucha) {
			this.bajaDeEscucha();
			this.bajaDeEscucha = null;
		}
	}

	private async loadFromCloud() {
		await this.enSerie(() => this.reconciliar('arranque'));
		if (this.nubeLista) await this.loadHistory();
		// Tras cargar los activos del usuario, refrescamos precios si han cambiado los activos
		await this.fetchPrices();
	}

	private async loadHistory() {
		const uid = this.user?.uid;
		if (!uid || this.isDemo) return;
		try {
			let points = await storageProvider.loadHistory(uid);
			if (points.length === 0) {
				// Fallback a migración de historia local si no hay en nube
				const { localDB } = await import('$lib/db/LocalDBStorage');
				const localHistory = await localDB?.history.get('local_user');
				if (localHistory && localHistory.points.length > 0) {
					points = localHistory.points;
					await storageProvider.saveHistory(uid, points);
				}
			}
			if (this.user?.uid !== uid || this.isDemo) return;
			this.history = points;
			this.historialListo = true;
		} catch (e) {
			console.error('History load error:', e);
			ui.addToast(get(LL).toasts.load_error(), 'error');
		}
	}

	private async updateHistoryPoints() {
		if (!this.user || !this.nubeLista || this.isDemo || this.cerrado || this.globalCapital === 0) return;
		if (!this.historialListo) await this.loadHistory();
		if (!this.historialListo || !this.user || this.isDemo) return;
		const today = formatDate(new Date(hoyDeCalendario()));

		// El snapshot guarda el desglose por categoría y el flujo del día, no solo
		// el total: sin el flujo no hay forma de calcular la rentabilidad a
		// posteriori, y sin el desglose las líneas por categoría de días antiguos
		// tendrían que inventarse.
		const latest = this.performanceSeries.points[this.performanceSeries.points.length - 1];
		const currentPoint: HistoryPoint = {
			date: today,
			value: this.globalCapital,
			core: this.portfolioState.totalCapital,
			satellite: this.satelliteState.totalCapital,
			stocks: this.stockState.totalCapital,
			netFlow: latest?.date === today ? latest.netFlow : 0
		};

		let newHistory = [...$state.snapshot(this.history)];
		const index = newHistory.findIndex(p => p.date === today);
		if (index >= 0) {
			const existing = newHistory[index];
			const sameValue = Math.abs(existing.value - currentPoint.value) < 0.01;
			// Los puntos que guardaron versiones anteriores no traen desglose: aunque
			// el total no haya cambiado, hay que reescribirlos para completarlos.
			const alreadyDetailed = existing.core !== undefined && existing.netFlow !== undefined;
			if (sameValue && alreadyDetailed) return;
			newHistory[index] = currentPoint;
		} else newHistory.push(currentPoint);
		newHistory.sort((a, b) => a.date.localeCompare(b.date));
		if (newHistory.length > 365) newHistory = newHistory.slice(-365);
		this.history = newHistory;
		try {
			await storageProvider.saveHistory(this.user.uid, newHistory);
		} catch (e) {
			console.error('Update history error:', e);
			ui.addToast(get(LL).toasts.save_error(), 'error');
		}
	}

	/** Sincroniza el localStorage con el estado actual en memoria. */
	private syncLocalStorage() {
		// En la demo lo que hay en memoria es la cartera de ejemplo.
		if (typeof localStorage === 'undefined' || this.isDemo || this.cerrado) return;
		try {
			localStorage.setItem(STORAGE_KEY_HOLDINGS, JSON.stringify(this.holdings));
			localStorage.setItem(STORAGE_KEY_CONTRIBUTION, this.contribution.toString());
			localStorage.setItem('corebalance_privacy', this.isPrivate.toString());
			localStorage.setItem(STORAGE_KEY_ASSETS, JSON.stringify({
				coreAssets: this.coreAssets,
				satelliteAssets: this.satelliteAssets,
				stockAssets: this.stockAssets
			}));
			localStorage.setItem('corebalance_transactions', JSON.stringify(this.transactions));
			localStorage.setItem(STORAGE_KEY_EDITS, JSON.stringify(this.holdingEdits));
			localStorage.setItem(STORAGE_KEY_PRICES, JSON.stringify(this.prices));
		} catch (e) { console.warn('LocalStorage sync failed:', e); }
	}

	private saveToStorage() {
		if (this.isDemo) return;
		if (typeof localStorage === 'undefined') return;
		// Guardar timestamp para comparar con la nube al recargar
		const now = new Date().toISOString();
		try { localStorage.setItem('corebalance_updatedAt', now); } catch (_) {}
		this.edicion++;
		// Sin marca todavía no se sabe de quién es la copia: decide la primera carga.
		if (this.meta) this.guardarMeta({ ...this.meta, pendiente: true, libro: this.cambiosPendientes() });
		this.syncLocalStorage();
		this.scheduleCloudSave();
	}

	private sanitizeHoldings(holdings: HoldingsMap): HoldingsMap {
		const sanitized: HoldingsMap = {};
		for (const ticker in holdings) {
			if (holdings[ticker]) {
				sanitized[ticker] = {
					shares: sinRuido(holdings[ticker].shares ?? 0),
					avgCost: sinRuido(holdings[ticker].avgCost ?? 0),
					useLedger: holdings[ticker].useLedger ?? false
				};
			}
		}
		return sanitized;
	}

	private loadFromStorage() {
		if (typeof localStorage === 'undefined') return;
		try {
			const savedAssets = localStorage.getItem(STORAGE_KEY_ASSETS);
			if (savedAssets) {
				const parsed = JSON.parse(savedAssets);

				if (parsed.coreAssets && Array.isArray(parsed.coreAssets)) this.coreAssets = normalizeAssets(parsed.coreAssets);
				if (parsed.satelliteAssets && Array.isArray(parsed.satelliteAssets)) this.satelliteAssets = normalizeAssets(parsed.satelliteAssets);
				if (parsed.stockAssets && Array.isArray(parsed.stockAssets)) this.stockAssets = normalizeAssets(parsed.stockAssets);
			}
			const savedHoldings = localStorage.getItem(STORAGE_KEY_HOLDINGS);

			if (savedHoldings) {
				const parsed = JSON.parse(savedHoldings);
				this.holdings = this.sanitizeHoldings(parsed || {});
			} else this.holdings = {};
			const savedTransactions = localStorage.getItem('corebalance_transactions');
			if (savedTransactions) this.transactions = JSON.parse(savedTransactions) || [];
			const savedEdits = localStorage.getItem(STORAGE_KEY_EDITS);
			if (savedEdits) this.holdingEdits = JSON.parse(savedEdits) || [];
			const savedContribution = localStorage.getItem(STORAGE_KEY_CONTRIBUTION);
			if (savedContribution) this.contribution = parseFloat(savedContribution) || 0;
			this.isPrivate = localStorage.getItem('corebalance_privacy') === 'true';
			const savedPrices = localStorage.getItem(STORAGE_KEY_PRICES);
			if (savedPrices) this.prices = JSON.parse(savedPrices) || {};
			this.meta = leerMeta(localStorage.getItem(STORAGE_KEY_SYNC));
			// La base sale de lo que quedó anotado sin subir: sin ello no se sabría distinguir una
			// operación borrada aquí de una que apuntó otro dispositivo.
			this.baseLibro = this.meta?.libro ? baseConPendientes(this.transactions, this.meta.libro) : null;
			this.copias = JSON.parse(localStorage.getItem(STORAGE_KEY_COPIES) ?? '[]');
		} catch (e) { console.error('Storage access error:', e); }
	}

	async login() {
		this.authLoading = true;
		try {
			if (storageProvider.login) {
				await storageProvider.login();
				if (typeof window !== 'undefined') window.location.reload();
			}
		} catch (e: unknown) {
			console.error('Error durante el login:', e);
			ui.addToast(get(LL).toasts.login_error(), 'error');
		} finally {
			this.authLoading = false;
		}
	}

	/**
	 * La cartera de este navegador, lista para viajar a otro dispositivo.
	 *
	 * ⚠️ **Vive aquí y no en el proveedor de almacenamiento a propósito.** `SyncModal`
	 * pedía los datos a `storageProvider.getAllData()`, y con `PUBLIC_USE_FIREBASE=true`
	 * —el entorno que se publica— eso es `FirebaseStorage`, que empieza con
	 * `if (!auth?.currentUser) throw`. Comprobado en pantalla: sin sesión, la pestaña
	 * del QR decía «Debes iniciar sesión para exportar datos» y no dibujaba nada, o sea
	 * que la función no existía para el usuario por defecto de una app cuyo argumento es
	 * que los datos son suyos y locales. El store sí los tiene, siempre.
	 *
	 * No lleva el historial de snapshots ni la caché de precios: el otro dispositivo los
	 * reconstruye, y meterlos es lo que sacaba el QR de su límite de tamaño.
	 */
	snapshotForTransfer(): SyncPayload {
		return {
			v: SYNC_PAYLOAD_VERSION,
			assets: {
				coreAssets: $state.snapshot(this.coreAssets) as Asset[],
				satelliteAssets: $state.snapshot(this.satelliteAssets) as Asset[],
				stockAssets: $state.snapshot(this.stockAssets) as Asset[]
			},
			holdings: $state.snapshot(this.holdings) as HoldingsMap,
			contribution: this.contribution,
			transactions: $state.snapshot(this.transactions) as Transaction[],
			holdingEdits: $state.snapshot(this.holdingEdits) as HoldingEdit[]
		};
	}

	/**
	 * Aplica un traspaso recibido: **reemplaza** la cartera de este dispositivo.
	 *
	 * Reemplazar y no fusionar es deliberado —fusionar dos carteras sin preguntar activo
	 * por activo produce posiciones duplicadas y participaciones sumadas que nadie
	 * tiene—, y por eso `/sync` lo dice con palabras y pide confirmación antes de llamar
	 * aquí. Los pesos objetivo se normalizan como en cualquier otra carga.
	 *
	 * Guarda por el camino de siempre, así que para quien ha iniciado sesión esto sube a
	 * la nube solo, sin que el traspaso tenga que saber nada de la nube.
	 */
	applyTransfer(payload: SyncPayload) {
		// Un QR o un fichero equivocado no tiene vuelta atrás sin esto.
		if (!this.isDemo && this.hayAlgo) {
			this.apartarCopia(this.user?.uid ?? this.meta?.uid ?? null, this.snapshotForTransfer());
		}
		this.isDemo = false;
		this.coreAssets = normalizeAssets(payload.assets.coreAssets ?? []);
		this.satelliteAssets = normalizeAssets(payload.assets.satelliteAssets ?? []);
		this.stockAssets = normalizeAssets(payload.assets.stockAssets ?? []);
		this.holdings = this.sanitizeHoldings(payload.holdings ?? {});
		this.contribution = payload.contribution ?? 0;
		this.transactions = payload.transactions ?? [];
		this.holdingEdits = payload.holdingEdits ?? [];
		this.persistHoldingEdits();
		// El historial no viaja: el del dispositivo que recibe dejaría de corresponder a
		// esta cartera, así que se descarta y se reconstruye.
		this.history = [];
		// Con sesión, el de la cuenta se vuelve a leer: suele ser la misma cartera.
		this.historialListo = false;
		this.saveToStorage();
	}

	/** Un respaldo es un traspaso más el historial. Se puede leer sin haber iniciado sesión. */
	respaldo(): Respaldo {
		/*
		 * ⚠️ **Un respaldo que miente es peor que uno que falla.** Si el libro de la nube no se ha
		 * podido leer y aquí no hay ninguno, el fichero diría «no tenías movimientos».
		 */
		if (this.user && !this.baseLibro && this.transactions.length === 0) {
			throw new Error(get(LL).sync.status_ledger_unread());
		}
		return {
			...this.snapshotForTransfer(),
			history: $state.snapshot(this.history) as HistoryPoint[],
			exportedAt: new Date().toISOString()
		};
	}

	/** Restaura un respaldo ya leído con `leerRespaldo`: **reemplaza** lo que haya. */
	restaurar(respaldo: Respaldo) {
		this.applyTransfer(respaldo);
		if (respaldo.history?.length) {
			this.history = respaldo.history;
			if (this.user && this.nubeLista) {
				this.historialListo = true;
				storageProvider
					.saveHistory(this.user.uid, respaldo.history)
					.catch((e) => console.error('Update history error:', e));
			}
		}
		void this.fetchPrices();
	}

	/**
	 * Borra de este navegador todo lo que es de la persona y deja sus preferencias.
	 *
	 * ⚠️ Se borra **por exclusión**: era una lista de claves, y las que nacieron después —el
	 * registro de ajustes, los mapeos de CSV— se quedaban en el ordenador al cerrar sesión.
	 */
	private limpiarNavegador() {
		// Lo que quede en camino —una respuesta de precios— ya no debe escribir nada.
		this.cleanupPolling();
		this.cerrado = true;
		if (typeof localStorage === 'undefined') return;
		const preferencias = [STORAGE_KEY_THEME, NO_TRACK_KEY, 'corebalance_tour_seen', CLAVE_VERSION_VISTA, 'corebalance_currency', 'corebalance_hidden_history_lines', STORAGE_KEY_COMPARED_INDEX];
		for (const clave of Object.keys(localStorage)) {
			const esDatos = clave.startsWith('corebalance_') || clave.startsWith('csv_mapping_');
			if (esDatos && !preferencias.includes(clave)) localStorage.removeItem(clave);
		}
	}

	/**
	 * Cierra la sesión y vacía el navegador.
	 *
	 * ⚠️ Devuelve `false` **sin cerrar nada** si quedan cambios que no han podido subir: al
	 * vaciar el navegador desaparecería la única copia. Quien llama pregunta y, si la persona
	 * insiste, repite con `aunqueSePierda`.
	 */
	async logout(aunqueSePierda = false): Promise<boolean> {
		this.authLoading = true;
		try {
			if (!aunqueSePierda && this.meta?.pendiente && this.user) {
				clearTimeout(this.temporizadorDeSubida);
				await this.enSerie(() => this.subir());
				if (this.meta.pendiente) return false;
			}
			if (storageProvider.logout) await storageProvider.logout();
			this.limpiarNavegador();
			if (typeof sessionStorage !== 'undefined') {
				sessionStorage.removeItem('bypassLanding');
			}
			if (typeof window !== 'undefined') window.location.reload();
		} catch (e) { console.error('Logout error:', e); } finally { this.authLoading = false; }
		return true;
	}

	/**
	 * Los precios de una lista de activos, en tandas de lo que admite el servidor.
	 *
	 * ⚠️ El límite son cincuenta por petición, contando los índices de referencia, y pasarse no
	 * recortaba: devolvía un 400 y la cartera entera se quedaba sin precios.
	 */
	private async pedirPrecios(tickers: string[], historyDays?: number) {
		const historial = historyDays ? `&historyDays=${historyDays}` : '';
		const tandas: string[][] = [];
		for (let i = 0; i < tickers.length; i += 50) tandas.push(tickers.slice(i, i + 50));
		const respuestas = await Promise.all(
			tandas.map(async (tanda) => {
				const lista = encodeURIComponent(tanda.join(','));
				const response = await fetch(`/api/prices?tickers=${lista}${historial}&t=${Date.now()}`, { cache: 'no-store' });
				if (!response.ok) throw new Error(`HTTP ${response.status}`);
				return response.json();
			})
		);
		const prices: Record<string, PriceData> = Object.assign({}, ...respuestas.map((r) => r.prices));
		return { prices, timestamp: respuestas[0]?.timestamp as string | undefined };
	}

	async fetchPrices() {
		if (this.isFetching) {
			this.repetirPrecios = true;
			return;
		}
		this.isFetching = true;
		this.error = null;
		try {
			// Los proxies de índice viajan en la misma petición: son pocos, se comparten entre
			// activos del mismo índice y su precio en el mapa no crea ninguna posición.
			const cerrados = this.allUserTickers.filter((t) => this.tickersCerrados.has(t));
			const vivos = [...this.allUserTickers.filter((t) => !this.tickersCerrados.has(t)), ...this.proxyTickers];
			if (vivos.length + cerrados.length === 0) return;

			/**
			 * El histórico largo se pide **una vez por conjunto de tickers, ventana y día**, no en
			 * cada sondeo. La ventana va en la firma porque apuntar una compra más antigua la alarga
			 * sin cambiar los activos; y el día, porque una pestaña puede quedarse abierta semanas. Ese array viaja en la respuesta de precios, que se pide cada 30 s: a
			 * 250 puntos por activo son ~20 KB extra por respuesta con nueve activos, o
			 * megabytes por hora de un dato que no se mueve durante la sesión.
			 */
			const quiereLargo = this.ventanaHistorica > PortfolioStore.HISTORY_DAYS;
			const firma = [hoyDeCalendario(), this.ventanaHistorica, ...vivos].join(',');
			const pedirLargo = quiereLargo && this.firmaHistorialPedido !== firma;

			const data = await this.pedirPrecios(vivos, pedirLargo ? this.ventanaHistorica : undefined);

			/*
			 * Lo que ya se vendió sólo hace falta para dibujar el pasado: se pide con el histórico y
			 * no en cada sondeo. Aparte, para que un fondo que ya no existe no deje sin precio a los
			 * que sí se tienen.
			 */
			const firmaCerrados = [hoyDeCalendario(), this.ventanaHistorica, ...cerrados].join(',');
			if (cerrados.length > 0 && this.firmaCerradosPedida !== firmaCerrados) {
				try {
					Object.assign(data.prices, (await this.pedirPrecios(cerrados, this.ventanaHistorica)).prices);
					this.firmaCerradosPedida = firmaCerrados;
				} catch (e) {
					console.error('Closed positions prices error:', e);
				}
			}

			/**
			 * ⚠️ **Un sondeo corto no puede pisar la serie larga**, y esto no es una
			 * optimización: `this.prices = data.prices` reemplaza en bloque, así que sin esta
			 * fusión el histórico llegaba una vez y el siguiente sondeo —que pide 30 días para
			 * no inflar la respuesta— lo dejaba en 30 otra vez. El gráfico se habría encogido
			 * treinta segundos después de cargar, sin ningún error de por medio.
			 *
			 * Los precios y todo lo demás vienen siempre de la respuesta nueva, que es la fresca.
			 */
			const recibidos = data.prices;
			const fusionados: Record<string, PriceData> = {};
			for (const ticker of cerrados) if (this.prices[ticker]) fusionados[ticker] = this.prices[ticker];
			for (const ticker in recibidos) {
				const nuevo = recibidos[ticker];
				const previo = this.prices[ticker];
				const llegaEntera = pedirLargo && (nuevo.sparkline?.length ?? 0) > 0;
				if (llegaEntera || !previo?.sparkline) {
					fusionados[ticker] = nuevo;
					continue;
				}
				const { precios, dias } = unirCierres(cierresDe(previo), cierresDe(nuevo));
				fusionados[ticker] = { ...nuevo, sparkline: precios, sparklineDays: dias };
			}

			if (pedirLargo) this.firmaHistorialPedido = firma;

			if (detectSparklineChange(this.prices, fusionados)) {
				this.sparklineVersion++;
			}

			this.prices = fusionados;
			this.timestamp = data.timestamp || new Date().toISOString();

			// Resetear errores en éxito
			this.consecutiveErrors = 0;

			/**
			 * ⚠️ **Solo se reasigna si de verdad entró algún TER.** `applyTerUpdates`
			 * hace `assets.map(...)`, así que devuelve un array nuevo **aunque
			 * `updated` sea `false`**: reasignar siempre cambiaba la identidad de las
			 * tres listas cada 30 s e invalidaba todo lo que cuelga de ellas
			 * —`portfolioState`, `ledgerHoldings`, los dos mapas, los gráficos— sin
			 * que hubiera cambiado nada. Es equivalente porque, sin TER nuevo, ese
			 * `map` devuelve los mismos objetos elemento a elemento (`priceUtils.ts`).
			 *
			 * No arregla por sí solo el formulario del libro (`this.prices` sí cambia
			 * en cada sondeo y recalcula `portfolioState` igualmente); lo que quita es
			 * trabajo inútil, y una de las dos vías por las que aquel efecto se
			 * re-disparaba.
			 */
			const core = applyTerUpdates(this.coreAssets, this.prices);
			const satellite = applyTerUpdates(this.satelliteAssets, this.prices);
			const stock = applyTerUpdates(this.stockAssets, this.prices);
			if (core.updated) this.coreAssets = core.assets;
			if (satellite.updated) this.satelliteAssets = satellite.assets;
			if (stock.updated) this.stockAssets = stock.assets;
			/*
			 * ⚠️ `syncLocalStorage()` y no `saveToStorage()`: el TER lo pone la app, no la persona.
			 * Contado como cambio suyo, abrir la app en un aparato con la cartera vieja la marcaba
			 * como «lo último que has tocado», y competía con lo que de verdad se cambió en el otro.
			 */
			this.syncLocalStorage();
			if (this.user) await this.updateHistoryPoints();
		} catch (e) {
			console.error('Fetch prices error:', e);
			this.error = e instanceof Error ? e.message : 'Error de conexión';
			// Incrementar errores para el backoff
			this.consecutiveErrors++;
		} finally {
			this.isFetching = false;
		}
		if (this.repetirPrecios) {
			this.repetirPrecios = false;
			await this.fetchPrices();
		}
	}

	/**
	 * Pide los fundamentales **una vez por conjunto de tickers**, y solo cuando
	 * alguien los va a mirar.
	 *
	 * ⚠️ **Esto no se llama nunca desde el sondeo**, y ahí está todo el diseño. Son
	 * datos trimestrales: colgarlos de la petición de precios —que sale cada 30 s—
	 * es el error que `priceHelpers.ts` documenta haber corregido con el sparkline.
	 * La llaman las fichas al abrirse, así que un usuario que no abra ninguna no
	 * gasta ni una petición, y el que abra cinco gasta una sola: `quote()` es en
	 * bloque y la respuesta trae toda la cartera.
	 *
	 * La firma es el conjunto de tickers, igual que `firmaHistorialPedido`: mientras
	 * no cambie la cartera no se vuelve a preguntar, y el servidor además cachea 24 h.
	 */
	async asegurarFundamentales() {
		if (typeof window === 'undefined') return;
		const tickers = this.allUserTickers;
		if (tickers.length === 0) return;

		const firma = tickers.join(',');
		if (firma === this.firmaFundamentalesPedida || this.fundamentalesEnCurso) return;

		this.fundamentalesEnCurso = true;
		try {
			const res = await fetch(`/api/fundamentals?tickers=${encodeURIComponent(firma)}`);
			if (!res.ok) return;
			const data = await res.json();
			this.fundamentals = { ...this.fundamentals, ...(data.fundamentals ?? {}) };
			// Solo se marca como pedida si de verdad llegó: si no, se reintenta al abrir otra ficha.
			this.firmaFundamentalesPedida = firma;
		} catch (e) {
			console.error('Fundamentals fetch error:', e);
		} finally {
			this.fundamentalesEnCurso = false;
		}
	}


	updateHolding(ticker: string, data: Partial<HoldingData>) {
		const current = this.holdings[ticker] ?? { shares: 0, avgCost: 0, useLedger: false };
		const merged = { ...current, ...data };
		if (merged.shares !== undefined) merged.shares = sinRuido(merged.shares);
		if (merged.avgCost !== undefined) merged.avgCost = sinRuido(merged.avgCost);
		this.holdings = { ...this.holdings, [ticker]: merged };
		this.saveToStorage();
	}

	addTransaction(t: Transaction) { this.transactions = [...this.transactions, t]; this.saveToStorage(); }

	/**
	 * Alta en bloque, para la importación de un CSV con fechas.
	 *
	 * Existe por el coste: `addTransaction` guarda en cada llamada, así que un fichero de
	 * veinticinco lotes son veinticinco escrituras a IndexedDB y veinticinco recálculos de
	 * `ledgerHoldings` —que es un `$derived` sobre todo el array—. Aquí se escribe una vez.
	 */
	addTransactions(items: Transaction[]) {
		if (items.length === 0) return;
		this.transactions = [...this.transactions, ...items];
		this.saveToStorage();
	}

	/**
	 * Escribe una importación entera **de una vez**: activos nuevos, libros y posiciones.
	 *
	 * El libro de cada activo llega completo —`fusionarConLibro` ya le ha juntado lo que había— y
	 * sustituye al suyo; los demás no se tocan. En una sola escritura para que no haya un instante,
	 * ni una subida a la nube, con las operaciones puestas y las posiciones todavía viejas.
	 */
	aplicarImportacion(cambios: {
		activos: Asset[];
		libros: Map<string, Transaction[]>;
		posiciones: Map<string, HoldingData>;
	}) {
		const { activos, libros, posiciones } = cambios;
		const nuevos = activos.filter((a) => !this.hasAsset(a.ticker));
		const de = (categoria: AssetCategory) => nuevos.filter((a) => a.category === categoria);
		if (de('core').length > 0) this.coreAssets = [...this.coreAssets, ...de('core')];
		if (de('satellite').length > 0) this.satelliteAssets = [...this.satelliteAssets, ...de('satellite')];
		if (de('stocks').length > 0) this.stockAssets = [...this.stockAssets, ...de('stocks')];

		if (libros.size > 0) {
			this.transactions = [
				...this.transactions.filter((t) => !libros.has(t.ticker)),
				...[...libros.values()].flat()
			];
		}

		const holdings = { ...this.holdings };
		for (const [ticker, p] of posiciones) {
			holdings[ticker] = { ...holdings[ticker], ...p, shares: sinRuido(p.shares), avgCost: sinRuido(p.avgCost) };
		}
		this.holdings = holdings;
		this.saveToStorage();
	}
	removeTransaction(id: string) { this.transactions = this.transactions.filter(t => t.id !== id); this.saveToStorage(); }
	updateTransaction(id: string, updates: Partial<Transaction>) { this.transactions = this.transactions.map(t => t.id === id ? { ...t, ...updates } : t); this.saveToStorage(); }
	toggleLedger(ticker: string, enabled: boolean) { this.updateHolding(ticker, { useLedger: enabled }); }

	/**
	 * Borra las dos patas de un traspaso a la vez.
	 *
	 * Existe porque borrar una sola deja la cartera **descuadrada en silencio**:
	 * desaparecen las participaciones de un lado y se quedan las del otro, y eso no
	 * se ve como un error, se ve como una cartera. Una sola escritura, igual que
	 * `addTransactions` y por el mismo motivo.
	 */
	removeTransferPair(transferId: string) {
		this.transactions = this.transactions.filter((t) => t.transferId !== transferId);
		this.saveToStorage();
	}

	/**
	 * Pasa un activo a modo libro **sin perder la posición que ya tenía**.
	 *
	 * ⚠️ `toggleLedger(ticker, true)` a secas deja la posición en **0** si el activo
	 * no tiene transacciones, porque `effectiveHoldings` deja de mirar los datos
	 * manuales y el libro está vacío. Es la trampa del traspaso hacia un fondo en
	 * modo manual, que es el caso normal: el destino casi nunca lleva libro.
	 *
	 * El saldo inicial es exactamente la pieza que la app ya tiene para esto, así que se
	 * siembra con lo que hubiera y luego se conmuta. **Sólo si no hay nada apuntado**: quien
	 * apaga el modo libro y lo vuelve a encender conserva sus operaciones, y sembrar encima
	 * le doblaría la posición.
	 *
	 * Devuelve la divisa cuyo cambio falta —y entonces no ha tocado nada—, o `null`.
	 */
	seedLedgerFromManual(ticker: string, fecha: number): string | null {
		if (this.holdings[ticker]?.useLedger) return null;
		const siembra = this.siembraDe(ticker, fecha);
		if (siembra === 'sin-cambio') return this.prices[ticker]?.currency || 'EUR';

		this.escribirEnElLibro(siembra ? [siembra] : [], [ticker]);
		return null;
	}

	/** El saldo inicial con el que un activo manual entraría en modo libro, o `null` si no lleva. */
	private siembraDe(ticker: string, fecha: number): Transaction | null | 'sin-cambio' {
		const manual = this.holdings[ticker];
		const shares = manual?.shares ?? 0;
		if (manual?.useLedger || !(shares > 0) || this.transactions.some((t) => t.ticker === ticker)) return null;

		const currency = this.prices[ticker]?.currency || 'EUR';
		const fxRate = this.cambioParaApuntar(currency);
		if (fxRate === null) return 'sin-cambio';

		// El coste medio manual está en divisa del activo, que es lo que espera una
		// transacción: `avgCost` se compara con el precio de cotización.
		return {
			id: crypto.randomUUID(),
			ticker,
			type: 'initial_balance',
			date: fecha,
			shares,
			price: manual?.avgCost ?? 0,
			currency,
			fees: 0,
			fxRate
		};
	}

	/** Operaciones nuevas y paso a modo libro **en una sola escritura**. */
	private escribirEnElLibro(operaciones: Transaction[], tickers: string[]) {
		this.transactions = [...this.transactions, ...operaciones];
		const holdings = { ...this.holdings };
		for (const ticker of tickers) {
			holdings[ticker] = { ...(holdings[ticker] ?? { shares: 0, avgCost: 0 }), useLedger: true };
		}
		this.holdings = holdings;
		this.saveToStorage();
	}

	/** El libro tal y como quedaría con estos activos ya sembrados, para planificar sobre él. */
	libroConSiembra(tickers: string[], fecha: number): Transaction[] {
		const siembras = tickers.map((t) => this.siembraDe(t, fecha));
		return [...this.transactions, ...siembras.filter((s): s is Transaction => !!s && s !== 'sin-cambio')];
	}

	/**
	 * Qué impide apuntar en el libro de estos activos. `null` si se puede.
	 *
	 * ⚠️ Lo que se escribe aquí decide el coste y la plusvalía para siempre, así que lo que no se
	 * sabe se pide antes: sin coste medio, el saldo inicial entraría a 0 € y el libro daría por
	 * ganancia el valor entero; y un libro apagado que no cuadra con las participaciones puestas a
	 * mano las cambiaría al encenderse.
	 */
	impedimentoParaApuntar(...tickers: string[]): Impedimento | null {
		const base = this.cambioParaApuntar(ui.baseCurrency);
		if (base === null) return { motivo: 'divisa', divisa: ui.baseCurrency };

		for (const ticker of tickers) {
			const activo = [...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets].find((a) => a.ticker === ticker);
			if (!this.prices[ticker] && activo?.manualInterestRate === undefined) return { motivo: 'precio', ticker };

			const divisa = this.divisaSinCambio(ticker);
			if (divisa) return { motivo: 'divisa', divisa };

			const manual = this.holdings[ticker];
			if (!manual || manual.useLedger) continue;
			if (this.transactions.some((t) => t.ticker === ticker)) {
				const enLibro = this.ledgerHoldings[ticker]?.shares ?? 0;
				if (Math.abs(enLibro - manual.shares) > 0.001) return { motivo: 'libro', ticker };
			} else if (manual.shares > 0 && !(manual.avgCost > 0)) {
				return { motivo: 'coste', ticker };
			}
		}
		return null;
	}

	/**
	 * Apunta la aportación del mes: una compra por activo, todas o ninguna, en una sola escritura.
	 * Los importes llegan en la divisa en la que se mira la cartera. Devuelve lo que lo impide.
	 */
	apuntarAportacion(filas: FilaDeAportacion[], fecha: number): Impedimento | null {
		const completas = filas.filter(filaCompleta);
		if (completas.length === 0) return null;

		const tickers = completas.map((f) => f.ticker);
		const impedimento = this.impedimentoParaApuntar(...tickers);
		if (impedimento) return impedimento;

		const aEuros = this.cambioParaApuntar(ui.baseCurrency)!;
		const compras = operacionesDeAportacion(
			completas.map((f) => ({ ...f, importe: f.importe * aEuros })),
			{
				fecha,
				divisaDe: (ticker) => {
					const currency = this.prices[ticker]?.currency || 'EUR';
					return { currency, fxRate: this.cambioParaApuntar(currency)! };
				},
				nuevoId: () => crypto.randomUUID()
			}
		);
		// El saldo inicial va delante: con la misma fecha, el orden del array es el del libro.
		const siembras = tickers.map((t) => this.siembraDe(t, fecha));
		this.escribirEnElLibro(
			[...siembras.filter((t): t is Transaction => !!t && t !== 'sin-cambio'), ...compras],
			tickers
		);
		return null;
	}

	/**
	 * Apunta un traspaso entre dos fondos: las dos patas, de una vez, enlazadas.
	 *
	 * ⚠️ **El coste heredado se lee aquí y no en el formulario**, porque depende del
	 * libro completo del origen —lotes FIFO incluidos— y eso lo sabe el store. El
	 * plan llega ya calculado por `planificarTraspaso`, que es quien reusa
	 * `buildFifoLots` + `simulateSale`: aquí no se reimplementa FIFO.
	 *
	 * Una sola escritura para todo —y con ella el paso a modo libro de quien fuera en manual—:
	 * dos llamadas serían dos guardados y dos recálculos de `ledgerHoldings`, que es
	 * un `$derived` sobre todo el array — y, peor, dejarían un instante en el que la
	 * cartera tiene el dinero en ningún sitio.
	 */
	registrarTraspaso(plan: PlanDeTraspaso) {
		if (!meritaApuntar(plan)) return;
		const pareja = [plan.origen.ticker, plan.destino.ticker];
		if (this.divisaSinCambio(...pareja)) return;

		const transferId = crypto.randomUUID();
		// El plan viene en euros y las filas del libro van en la divisa del fondo.
		const divisaDe = (ticker: string) => this.prices[ticker]?.currency || 'EUR';
		const cambioDe = (ticker: string) => this.cambioParaApuntar(divisaDe(ticker))!;

		const salida: Transaction = {
			id: crypto.randomUUID(),
			ticker: plan.origen.ticker,
			type: 'transfer_out',
			date: plan.fecha,
			shares: plan.participacionesOrigen,
			price: plan.precioOrigen / cambioDe(plan.origen.ticker),
			currency: divisaDe(plan.origen.ticker),
			fees: 0,
			fxRate: cambioDe(plan.origen.ticker),
			transferId
		};

		const entrada: Transaction = {
			id: crypto.randomUUID(),
			ticker: plan.destino.ticker,
			type: 'transfer_in',
			date: plan.fecha,
			shares: plan.participacionesDestino,
			/*
			 * ⚠️ **El precio de la fila es el coste unitario SUSCRITO, y en la 1.23.0 era
			 * el heredado — que es el defecto que esta versión corrige.**
			 *
			 * Entonces se razonó que en la pata de entrada el precio era decoración,
			 * porque `ledger.ts` y `fiscal.ts` leían los dos `carriedCostBase`. Ya no:
			 * `ledger.ts` usa el precio, así que esta línea decide el coste medio que la
			 * app enseña — y tiene que ser el que la gestora pondrá en el extracto, no el
			 * valor de adquisición del art. 94, que viaja aparte en `carriedCostBase`.
			 *
			 * Consecuencia práctica y visible: el campo «precio» de esa fila **deja de ser
			 * inerte**. Antes se podía editar sin que cambiara nada y sin que nada lo
			 * dijera — se guardaba, salía el aviso de «actualizado» y el coste medio se
			 * quedaba igual, que es como se descubrió todo esto.
			 */
			price:
				plan.costeSuscripcion !== null && plan.participacionesDestino > 0
					? plan.costeSuscripcion / plan.participacionesDestino / cambioDe(plan.destino.ticker)
					: 0,
			currency: divisaDe(plan.destino.ticker),
			fees: 0,
			fxRate: cambioDe(plan.destino.ticker),
			transferId,
			/*
			 * ⚠️ Solo se escriben si el origen tenía libro. Con `sin-libro` no hay coste
			 * que heredar, y escribir un 0 diría «coste cero» —plusvalía del 100 %— en
			 * lugar de «no se sabe», que es el defecto que este repo arrastra documentado
			 * desde el importador que metía activos a coste 0.
			 */
			...(plan.costeHeredado !== null ? { carriedCostBase: plan.costeHeredado } : {}),
			...(plan.fechaLoteHeredado !== null ? { carriedLotDate: plan.fechaLoteHeredado } : {})
		};

		const siembras = pareja.map((t) => this.siembraDe(t, plan.fecha));
		this.escribirEnElLibro(
			[...siembras.filter((t): t is Transaction => !!t && t !== 'sin-cambio'), salida, entrada],
			pareja
		);
	}

	/**
	 * Valor base de una participación en una fecha pasada, vía el ratio del
	 * sparkline. Permite valorar correctamente un flujo que el usuario retrofecha
	 * en lugar de aplicarle el precio de hoy.
	 */
	private priceBaseAt(ticker: string, date: number): number {
		const base = this.perShareBase[ticker] ?? 0;
		if (!(base > 0)) return 0;

		const hoy = hoyDeCalendario();
		const offset = Math.round((hoy - diaDeOperacion(date)) / DAY_MS);
		const asset = [...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets].find((a) => a.ticker === ticker);
		if (!asset || offset < 0 || offset >= PortfolioStore.HISTORY_DAYS_MAX) return base;

		const days = offset + 1;
		const { series } = this.serieDe(asset, days, hoy);
		const [dayPrice, todayPrice] = [series[0], series[days - 1]];
		return todayPrice > 0 && dayPrice > 0 ? base * (dayPrice / todayPrice) : base;
	}

	/**
	 * Registra un cambio de participaciones para que el gráfico pueda explicarlo.
	 *
	 * Debe llamarse al salir del campo, nunca en cada tecla: teclear "200" sobre
	 * "500" pasa por los estados 2 y 20, y anotarlos generaría flujos que no
	 * existieron.
	 *
	 * El cambio nace `unclassified`, que la reconstrucción trata como corrección.
	 * Es un sesgo deliberado: reescribir el pasado en silencio molesta menos que
	 * inventar una pérdida, y el usuario puede clasificarlo después.
	 */
	commitHoldingEdit(ticker: string, sharesBefore: number, sharesAfter: number, date?: number): HoldingEdit | null {
		if (this.isDemo) return null;
		// En modo ledger el cambio ya queda registrado como transacción.
		if (this.holdings[ticker]?.useLedger) return null;

		const before = sinRuido(sharesBefore);
		const after = sinRuido(sharesAfter);
		if (after === before) return null;

		// Durante el alta inicial no hay pasado que explicar, así que no se pregunta.
		if (before === 0 && this.history.length === 0 && this.holdingEdits.length === 0) return null;

		const when = date ?? hoyDeCalendario();
		const edit: HoldingEdit = {
			id: `${ticker}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
			ticker,
			date: when,
			sharesBefore: before,
			sharesAfter: after,
			reason: 'unclassified',
			priceBase: this.priceBaseAt(ticker, when),
			origin: 'manual',
			createdAt: Date.now()
		};

		this.holdingEdits = [...this.holdingEdits, edit];
		this.persistHoldingEdits();
		return edit;
	}

	/** Clasifica un cambio pendiente, revalorando el flujo si cambia la fecha. */
	classifyEdit(id: string, reason: EditReason, options?: { date?: number }) {
		this.holdingEdits = this.holdingEdits.map((edit) => {
			if (edit.id !== id) return edit;
			const date = options?.date ?? edit.date;
			return { ...edit, reason, date, priceBase: this.priceBaseAt(edit.ticker, date) };
		});
		this.persistHoldingEdits();
	}

	/** Clasifica de golpe todos los cambios pendientes de un activo, o de todos. */
	classifyAllPending(reason: EditReason, ticker?: string) {
		this.holdingEdits = this.holdingEdits.map((edit) =>
			edit.reason === 'unclassified' && (!ticker || edit.ticker === ticker)
				? { ...edit, reason }
				: edit
		);
		this.persistHoldingEdits();
	}

	private persistHoldingEdits() {
		if (this.isDemo) return;
		const snapshot = $state.snapshot(this.holdingEdits) as HoldingEdit[];

		if (typeof localStorage !== 'undefined') {
			try { localStorage.setItem(STORAGE_KEY_EDITS, JSON.stringify(snapshot)); } catch (_) {}
		}
		if (this.user && this.nubeLista && storageProvider.saveHoldingEdits) {
			storageProvider
				.saveHoldingEdits(this.user.uid, snapshot)
				.catch((e) => console.error('Holding edits save error:', e));
		}
	}
	updateContribution(value: number) { this.contribution = value; this.saveToStorage(); }
	togglePrivacy() { this.isPrivate = !this.isPrivate; this.saveToStorage(); }

	/** Descarga un respaldo en el formato que `leerRespaldo` sabe leer. */
	exportJSON(respaldo?: Respaldo) {
		let datos: Respaldo;
		try {
			datos = respaldo ?? this.respaldo();
		} catch (e) {
			ui.addToast((e as Error).message, 'error');
			return;
		}
		descargar(
			`corebalance_backup_${(datos.exportedAt ?? new Date().toISOString()).split('T')[0]}.json`,
			JSON.stringify(datos, null, 2),
			'application/json'
		);
		ui.addToast(get(LL).toasts.portfolio_exported(), 'success');
	}

	/** Resets all portfolio data. Confirmation must be handled by the calling component. */
	reset() {
		this.holdings = {};
		this.transactions = [];
		this.contribution = 0;
		if (typeof sessionStorage !== 'undefined') {
			sessionStorage.removeItem('bypassLanding');
		}
		this.saveToStorage();
	}

	addAsset(asset: Asset) {
		const category = asset.category;
		if (category === 'core') {
			if (this.coreAssets.some(a => a.ticker === asset.ticker)) return;
			this.coreAssets = [...this.coreAssets, asset];
		} else if (category === 'satellite') {
			if (this.satelliteAssets.some(a => a.ticker === asset.ticker)) return;
			this.satelliteAssets = [...this.satelliteAssets, asset];
		} else {
			if (this.stockAssets.some(a => a.ticker === asset.ticker)) return;
			this.stockAssets = [...this.stockAssets, asset];
		}
		this.saveToStorage();
		this.fetchPrices();
	}

	removeAsset(ticker: string) {
		this.coreAssets = this.coreAssets.filter(a => a.ticker !== ticker);
		this.satelliteAssets = this.satelliteAssets.filter(a => a.ticker !== ticker);
		this.stockAssets = this.stockAssets.filter(a => a.ticker !== ticker);
		const { [ticker]: _, ...rest } = this.holdings;
		this.holdings = rest;
		this.transactions = this.transactions.filter(t => t.ticker !== ticker);
		this.saveToStorage();
	}

	updateAsset(ticker: string, updates: Partial<Asset>) {
		const updateInList = (list: Asset[]) => list.map(a => a.ticker === ticker ? { ...a, ...updates } : a);
		this.coreAssets = updateInList(this.coreAssets);
		this.satelliteAssets = updateInList(this.satelliteAssets);
		this.stockAssets = updateInList(this.stockAssets);
		this.saveToStorage();
	}

	hasAsset(ticker: string): boolean { return this.allUserTickers.includes(ticker); }

	moveAsset(ticker: string, newCategory: AssetCategory) {
		const allAssets = [...this.coreAssets, ...this.satelliteAssets, ...this.stockAssets];
		const asset = allAssets.find(a => a.ticker === ticker);
		if (!asset || asset.category === newCategory) return;
		const updatedAsset = { ...asset, category: newCategory, targetWeight: 0 };
		this.coreAssets = this.coreAssets.filter(a => a.ticker !== ticker);
		this.satelliteAssets = this.satelliteAssets.filter(a => a.ticker !== ticker);
		this.stockAssets = this.stockAssets.filter(a => a.ticker !== ticker);
		if (newCategory === 'core') this.coreAssets = [...this.coreAssets, updatedAsset];
		else if (newCategory === 'satellite') this.satelliteAssets = [...this.satelliteAssets, updatedAsset];
		else this.stockAssets = [...this.stockAssets, updatedAsset];
		this.saveToStorage();
	}

	restoreState(state: { core: Asset[], satellite: Asset[], stock: Asset[], holdings: HoldingsMap, transactions?: Transaction[] }) {
		this.coreAssets = [...state.core];
		this.satelliteAssets = [...state.satellite];
		this.stockAssets = [...state.stock];
		this.holdings = { ...state.holdings };
		if (state.transactions) this.transactions = [...state.transactions];
		this.saveToStorage();
	}

	loadDemoData() {
		this._backup = {
			holdings: $state.snapshot(this.holdings),
			coreAssets: $state.snapshot(this.coreAssets),
			satelliteAssets: $state.snapshot(this.satelliteAssets),
			stockAssets: $state.snapshot(this.stockAssets),
			contribution: this.contribution,
			transactions: $state.snapshot(this.transactions),
			holdingEdits: $state.snapshot(this.holdingEdits) as HoldingEdit[]
		};

		this.isDemo = true;
		this.loading = true;
		this.isInitialized = true;
		
		// Sin `color`: lo reparte `assignAssetColors` unas líneas más abajo.
		type SinColor = Omit<Asset, 'color'>;

		/**
		 * ⚠️ **`instrumentType` e `indexKey` van declarados a mano en todos, porque
		 * `loadDemoData` NO pasa por `normalizeAssets()`.** Es el único camino de carga
		 * que no lo hace —el local y el de la nube sí—, así que aquí no hay nadie que
		 * rellene los huecos y todo lo que dependa de esos dos campos cae en la
		 * deducción por nombre. Que para las abreviaturas de Yahoo **falla**: `WLD` no
		 * contiene `WORLD`, que es exactamente el defecto documentado en
		 * `asset-icon.ts`. Los nombres se escriben completos por el mismo motivo, y
		 * porque es como los ve el usuario en su extracto.
		 *
		 * ⚠️ **Y los dos fondos indexados no son decorativos: sin un solo fondo, media
		 * app está apagada en la demo.** Antes eran tres ETF y cinco acciones, o sea
		 * ningún `instrumentType: 'fund'` — y solo un fondo se traspasa con diferimiento
		 * (art. 94 LIRPF). Consecuencia medida en el navegador: «Traspasar a otro fondo»
		 * no aparecía nunca, `canBeTransferred()` decía no a todo, y la ficha no tenía
		 * un solo activo del que contar el caso interesante. La demo es lo primero que
		 * ve cualquier visitante, así que era la peor propaganda posible de la mitad
		 * fiscal de la herramienta.
		 *
		 * ⚠️ **Y es un 80/20 en fondos porque es lo más típico aquí, no para lucir la
		 * herramienta.** Es literalmente lo que enseñan dos lecciones de los cursos de
		 * la propia app («dos fondos bastan», «el 80/20 y ese 20») y lo que vende
		 * cualquier comercializadora española de indexados. La demo anterior era tres
		 * ETF con un sesgo *small cap value* y cinco tecnológicas americanas: una
		 * cartera perfectamente posible y que no se parece a la de nadie que llegue aquí
		 * buscando cómo rebalancear.
		 */
		const demoCore: SinColor[] = [
			{ ticker: '0P0001XF40.F', name: 'iShares Developed World Index Fund', isin: 'IE00BD0NCM55', targetWeight: 0.8, category: 'core', ter: 0.0012, instrumentType: 'fund', indexKey: 'msci-world', icon: resolveAssetIcon('0P0001XF40.F', 'iShares Developed World Index Fund', '', { instrumentType: 'fund', indexKey: 'msci-world' }) },
			{ ticker: '0P0001XF3Z.F', name: 'iShares Emerging Markets Index Fund', isin: 'IE00BD0NCL49', targetWeight: 0.2, category: 'core', ter: 0.002, instrumentType: 'fund', indexKey: 'msci-emerging', icon: resolveAssetIcon('0P0001XF3Z.F', 'iShares Emerging Markets Index Fund', '', { instrumentType: 'fund', indexKey: 'msci-emerging' }) }
		];

		/*
		 * Tres acciones sueltas y no cinco: lo típico de quien llega a lo indexado es
		 * arrastrar unas pocas de antes, no una cartera tecnológica. Sirven para que el
		 * bloque exista, para que el panel de concentración tenga con qué solapar
		 * contra el fondo global, y para enseñar que ahí los objetivos no aplican.
		 */
		const demoStocks: SinColor[] = [
			{ ticker: 'AAPL', name: 'Apple Inc', isin: 'US0378331005', targetWeight: 0, category: 'stocks', instrumentType: 'equity', icon: resolveAssetIcon('AAPL', 'Apple Inc', '', { instrumentType: 'equity' }), ter: 0 },
			{ ticker: 'MSFT', name: 'Microsoft Corp', isin: 'US5949181045', targetWeight: 0, category: 'stocks', instrumentType: 'equity', icon: resolveAssetIcon('MSFT', 'Microsoft Corp', '', { instrumentType: 'equity' }), ter: 0 },
			{ ticker: 'AMZN', name: 'Amazon.com Inc', isin: 'US0231351067', targetWeight: 0, category: 'stocks', instrumentType: 'equity', icon: resolveAssetIcon('AMZN', 'Amazon.com Inc', '', { instrumentType: 'equity' }), ter: 0 }
		];

		/*
		 * El bloque conservador era solo efectivo, así que la renta fija —que es la otra
		 * mitad de lo que la gente pone ahí— no aparecía en ninguna parte: ni en el mapa
		 * de solapamiento, ni en la regla de solapamiento entre índices de bonos que
		 * existe y no tenía con qué dispararse en la demo.
		 */
		const demoSatellite: SinColor[] = [
			{ ticker: 'AGGH.MI', name: 'iShares Core Global Aggregate Bond UCITS ETF', isin: 'IE00BDBRDM35', targetWeight: 0, category: 'satellite', ter: 0.001, instrumentType: 'etf', indexKey: 'global-agg-bond', icon: resolveAssetIcon('AGGH.MI', 'iShares Core Global Aggregate Bond UCITS ETF', '', { instrumentType: 'etf', indexKey: 'global-agg-bond' }) },
			{ ticker: 'CASH-DEMO', name: 'Cuenta Remunerada (Demo)', isin: '', targetWeight: 0, category: 'satellite', instrumentType: 'cash', icon: resolveAssetIcon('CASH-DEMO', 'Cuenta Remunerada (Demo)', '', { manualInterestRate: 0.03 }), ter: 0, manualInterestRate: 0.03 }
		];

		/**
		 * ⚠️ **Los nueve activos del demo llevaban su color de marca a fuego**
		 * —`#00a4ef` de Microsoft, `#4285f4` de Google, `#555555` de Apple,
		 * `#ff9900` de Amazon— y como el demo es lo primero que ve cualquier
		 * visitante, la cartera de ejemplo se saltaba entera la paleta validada:
		 * tres azules casi idénticos en el mismo donut y un gris de activo que
		 * chocaba con el gris de «Otros», o sea dos porciones grises con
		 * significados distintos. Ahora reparte el mismo módulo que usa la app
		 * cuando añades un activo de verdad.
		 *
		 * ⚠️ **El reparto va sobre los tres bloques juntos, no por bloque**: por
		 * separado, la cartera principal y las acciones empezarían las dos por el
		 * primer tono y chocarían en el donut de detalle global, que los mezcla.
		 *
		 * Y el orden no es el de declaración sino el del **peso esperado**, porque
		 * `assignAssetColors` da los seis tonos distintos a los seis primeros: son
		 * los que el donut dibuja por separado antes de plegar la cola en «Otros».
		 * Con el orden de declaración, Alphabet caía séptimo, repetía el ámbar de
		 * IWDA y los dos salían juntos en pantalla.
		 */
		const porPesoEsperado = [
			'0P0001XF40.F',
			'0P0001XF3Z.F',
			'AMZN',
			'AGGH.MI',
			'MSFT',
			'CASH-DEMO',
			'AAPL'
		];
		const orden = (t: string) => {
			const i = porPesoEsperado.indexOf(t);
			return i === -1 ? porPesoEsperado.length : i;
		};
		const todos = [...demoCore, ...demoStocks, ...demoSatellite].sort(
			(a, b) => orden(a.ticker) - orden(b.ticker)
		);
		const coloreados = new Map(assignAssetColors(todos).map((a) => [a.ticker, a.color]));
		const pintar = (assets: SinColor[]): Asset[] =>
			assets.map((a) => ({ ...a, color: coloreados.get(a.ticker) ?? nextAssetColor([]) }));

		this.coreAssets = pintar(demoCore);
		this.stockAssets = pintar(demoStocks);
		this.satelliteAssets = pintar(demoSatellite);

		/**
		 * ⚠️ **La cartera de la demo está deliberadamente FUERA de objetivo, y antes
		 * estaba justo en objetivo — con la consecuencia de que tres paneles decían
		 * «nada que hacer» a todo el que abría la app por primera vez.**
		 *
		 * Está documentado en dos sitios de este repo como el motivo de existir de dos
		 * suites (`TaxAwareRebalance.test.ts`, `e2e/panel-fiscal.spec.ts`): con la
		 * cartera cuadrada, el panel fiscal siempre dice «ya está equilibrada» y el
		 * camino que calcula traspasos no se ejercitaba en ningún navegador. Una
		 * herramienta de rebalanceo cuya demo no tiene nada que rebalancear se enseña
		 * apagada.
		 *
		 * La desviación es la que le pasa a cualquiera que lleve un 80/20 sin tocarlo:
		 * el World ha corrido más que los emergentes, así que el fondo global está
		 * **+8 pp** por encima y el de emergentes **−8 pp** por debajo. Y siendo los dos
		 * fondos, `traspaso.ts` empareja fondo→fondo y sale un traspaso **exento** — el
		 * caso estrella de la app, el que justifica todo el motor fiscal, y el que la
		 * demo no podía enseñar porque no tenía ni un fondo.
		 */
		this.holdings = {
			// El único con libro; sus participaciones salen de las transacciones de abajo.
			'0P0001XF40.F': { shares: 4400, avgCost: 11.24, useLedger: true },
			'0P0001XF3Z.F': { shares: 500, avgCost: 12.6, useLedger: false },
			'AAPL': { shares: 25, avgCost: 150.2, useLedger: false },
			'MSFT': { shares: 15, avgCost: 320.5, useLedger: false },
			'AMZN': { shares: 40, avgCost: 110.8, useLedger: false },
			'AGGH.MI': { shares: 1200, avgCost: 4.72, useLedger: false },
			'CASH-DEMO': { shares: 5000, avgCost: 1, useLedger: false }
		};

		/**
		 * ⚠️ **El libro de la demo, que hasta ahora no existía — y su ausencia dejaba
		 * apagado todo lo que cuelga de él.**
		 *
		 * `loadDemoData` guardaba `transactions` en `_backup` y nunca las escribía, así
		 * que en la demo el libro quedaba con las del usuario: invisibles, porque se
		 * filtran por ticker y los de la demo son otros. Con `useLedger: false` en los
		 * doce activos, el modo libro, el FIFO, el bloque fiscal de la ficha y el coste
		 * heredado de un traspaso no tenían de dónde salir.
		 *
		 * Tres compras, que es lo que tiene quien aporta cada pocos meses, así que hay
		 * lotes de verdad que consumir por FIFO y la plusvalía latente que eso implica
		 * (4.400 participaciones a 11,24 € de coste medio contra unos 12,15 € de
		 * mercado). Y **fechas fijas, no relativas**: la ventana de reconstrucción del
		 * histórico se deriva de la transacción más antigua, así que con fechas
		 * relativas el primer visitante pediría una serie de precios de longitud
		 * distinta cada día.
		 */
		this.transactions = [
			{ id: 'demo-tx-1', ticker: '0P0001XF40.F', type: 'buy', date: Date.UTC(2026, 1, 10), shares: 2500, price: 10.9, currency: 'EUR', fees: 0, fxRate: 1 },
			{ id: 'demo-tx-2', ticker: '0P0001XF40.F', type: 'buy', date: Date.UTC(2026, 3, 22), shares: 1200, price: 11.55, currency: 'EUR', fees: 0, fxRate: 1 },
			{ id: 'demo-tx-3', ticker: '0P0001XF40.F', type: 'buy', date: Date.UTC(2026, 5, 30), shares: 700, price: 11.9, currency: 'EUR', fees: 0, fxRate: 1 }
		];

		this.contribution = 1500;
		this.history = [];
		this.holdingEdits = [];
		/*
		 * Precios de arranque, que `fetchPrices()` sustituye por los reales unas líneas
		 * más abajo. Están puestos cerca de lo medido para que el primer pintado no dé
		 * un salto: los dos fondos cotizan de verdad (comprobado contra
		 * `/api/prices`), que es la condición sin la cual un activo de la demo se
		 * quedaría a cero y desaparecería de los mapas por el filtro de valor.
		 */
		this.prices = {
			'0P0001XF40.F': { name: 'iShares Developed World Index Fund', price: 12.15, currency: 'EUR', change: 0.42 },
			'0P0001XF3Z.F': { name: 'iShares Emerging Markets Index Fund', price: 13.87, currency: 'EUR', change: 0.18 },
			'AAPL': { name: 'Apple Inc', price: 189.45, currency: 'USD', change: -0.85 },
			'MSFT': { name: 'Microsoft Corp', price: 415.20, currency: 'USD', change: 1.25 },
			'AMZN': { name: 'Amazon.com Inc', price: 178.12, currency: 'USD', change: 2.15 },
			'AGGH.MI': { name: 'iShares Core Global Aggregate Bond UCITS ETF', price: 4.90, currency: 'EUR', change: 0.05 },
			'CASH-DEMO': { name: 'Cuenta Remunerada (Demo)', price: 1, currency: 'EUR', change: 0 },
			'EURUSD=X': { name: 'EUR/USD', price: 1.08, currency: 'USD', change: 0 }
		};

		this.fetchPrices();
		this.loading = false;
	}

	exitDemo() {
		if (this._backup) {
			this.holdings = this._backup.holdings;
			this.coreAssets = this._backup.coreAssets;
			this.satelliteAssets = this._backup.satelliteAssets;
			this.stockAssets = this._backup.stockAssets;
			this.contribution = this._backup.contribution;
			this.transactions = this._backup.transactions;
			this.holdingEdits = this._backup.holdingEdits;
		}
		this.isDemo = false;
		this.historialListo = false;
		this.loadFromStorage();
		// Lo que otro dispositivo cambiara mientras se miraba la demo sigue sin leerse.
		if (this.user) void this.enSerie(() => this.reconciliar('aviso'));
	}

	/** Deletes the account permanently. Confirmation must be handled by the calling component. */
	async deleteAccount() {
		this.authLoading = true;
		try {
			if (storageProvider.deleteAccount) {
				// Un guardado a medias volvería a crear los documentos recién borrados.
				this.cerrado = true;
				await this.enSerie(() => storageProvider.deleteAccount!());
				this.limpiarNavegador();
				window.location.reload();
			}
		} catch (e: unknown) {
			this.cerrado = false;
			console.error('Delete account error:', e);
			ui.addToast(get(LL).toasts.delete_account_error(), 'error');
		} finally { this.authLoading = false; }
	}
}

export const portfolio = new PortfolioStore();
