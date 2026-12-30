/**
 * Las capturas de la portada (`static/portada/`), hechas sobre la app de verdad.
 *
 * No es parte de ninguna suite ni del build: se pasa a mano cuando cambia el aspecto de uno
 * de los tres paneles que enseña. Build, `vite preview`, y luego:
 *
 *   node scripts/capturar-portada.mjs            (o con ORIGIN=http://localhost:4173)
 *
 * La cartera, los precios y la fecha son fijos, así que dos pasadas sobre el mismo código dan
 * la misma imagen. Es la cartera del móvil de la portada: 70 / 20 / 10 con la bolsa mundial
 * pasada de peso.
 */
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import fs from 'node:fs';

const ORIGIN = process.env.ORIGIN || 'http://localhost:4173';
const SALIDA = 'static/portada';
const HOY = new Date('2026-12-30T10:00:00Z').getTime();
const DIA = 86400000;
const DIAS = 420;

/** Precios de más de un año. La bolsa mundial sube más que el resto, que es lo que inclina la cartera. */
const serie = (hoy, subida, vaiven, fase) => {
	const v = Array.from(
		{ length: DIAS },
		(_, i) => (1 + (subida * i) / DIAS) * (1 + vaiven * Math.sin(i / 23 + fase) + (vaiven / 3) * Math.sin(i / 5 + fase))
	);
	return v.map((x) => +((x * hoy) / v[DIAS - 1]).toFixed(4));
};

const FONDOS = [
	{ ticker: '0P0001XF40.F', name: 'iShares Developed World Index', targetWeight: 0.7, color: '#2563eb', indexKey: 'msci-world', ter: 0.0012, precio: 26, valor: 15600, serie: [0.34, 0.03, 0] },
	{ ticker: '0P0001XF3Z.F', name: 'iShares Emerging Markets Index', targetWeight: 0.2, color: '#d97706', indexKey: 'msci-emerging', ter: 0.0018, precio: 14, valor: 3000, serie: [-0.12, 0.05, 2] },
	{ ticker: '0P00000G12.F', name: 'Vanguard Global Bond Index', targetWeight: 0.1, color: '#059669', indexKey: 'global-agg-bond', ter: 0.0015, precio: 11, valor: 1400, serie: [-0.03, 0.01, 1] }
];

const precios = {};
const holdings = {};
const movimientos = [];
for (const f of FONDOS) {
	const sparkline = serie(f.precio, ...f.serie);
	precios[f.ticker] = { name: f.name, price: f.precio, currency: 'EUR', fxRate: 1, change: 0, marketState: 'CLOSED', sparkline };
	const participaciones = f.valor / f.precio;
	holdings[f.ticker] = { shares: participaciones, avgCost: f.precio, useLedger: true };
	// Doce aportaciones iguales, una al mes: así el gráfico tiene de dónde sacar el pasado.
	for (let mes = 0; mes < 12; mes++) {
		const haceDias = 395 - mes * 30;
		movimientos.push({
			id: `${f.ticker}-${mes}`, ticker: f.ticker, type: 'buy', date: HOY - haceDias * DIA,
			shares: +(participaciones / 12).toFixed(6), price: sparkline[DIAS - 1 - haceDias] ?? sparkline[0],
			currency: 'EUR', fees: 0, fxRate: 1
		});
	}
}

const semilla = {
	corebalance_user_assets: {
		coreAssets: FONDOS.map(({ precio, valor, serie, ...a }) => ({ ...a, isin: '', icon: '', category: 'core', instrumentType: 'fund' })),
		satelliteAssets: [],
		stockAssets: []
	},
	corebalance_holdings_v2: holdings,
	corebalance_prices_cache: precios,
	corebalance_transactions: movimientos,
	corebalance_contribution: 500
};

fs.mkdirSync(SALIDA, { recursive: true });
const medidas = {};
const navegador = await chromium.launch();

for (const lang of ['es', 'en']) {
	for (const [tema, atributo] of [['claro', 'light'], ['oscuro', 'dark']]) {
		const contexto = await navegador.newContext({
			viewport: { width: 430, height: 1900 },
			deviceScaleFactor: 2,
			reducedMotion: 'reduce'
		});
		await contexto.addCookies([{ name: 'lang', value: lang, url: ORIGIN }]);
		const page = await contexto.newPage();
		await page.clock.setFixedTime(HOY);
		await page.route('**/api/prices**', (r) =>
			r.fulfill({ json: { prices: precios, timestamp: new Date(HOY).toISOString(), errors: [] } })
		);
		await page.addInitScript(
			([datos, t]) => {
				for (const k in datos) {
					localStorage.setItem(k, typeof datos[k] === 'object' ? JSON.stringify(datos[k]) : String(datos[k]));
				}
				localStorage.setItem('corebalance_tour_seen', 'true');
				localStorage.setItem('corebalance_version_vista', '999.0.0');
				localStorage.setItem('corebalance_theme', t);
				sessionStorage.setItem('bypassLanding', 'true');
			},
			[semilla, atributo]
		);
		await page.goto(`${ORIGIN}/dashboard`);
		await page.locator('#tour-que-hago').waitFor({ state: 'attached' });
		await page.waitForTimeout(1200);
		/*
		 * Se quita lo que en la portada sobra: lo pegajoso, que se pinta encima; el título de cada
		 * panel, que ya está escrito al lado; y las notas al pie. Lo que queda no se retoca.
		 */
		await page.addStyleTag({
			content: `
				.dashboard-header, .tabs-sticky-nav, .leccion-link, .is-lookthrough .head-text,
				.is-lookthrough h4, .is-lookthrough .ranking ~ *, .is-drift > h4, .is-drift > .chart-sub,
				#tour-tax .summary ~ *, .summary-row ~ *, .move .apuntar-btn, .is-drift .compartir { display: none !important; }
				.is-lookthrough, .is-drift { padding: 20px !important; background: var(--bg-elevated) !important; }`
		});

		/** Hasta dónde llega la foto, si no es entera. */
		const foto = async (clave, objetivo, hasta) => {
			const nombre = `${clave}-${lang}-${tema}`;
			await objetivo.scrollIntoViewIfNeeded();
			await page.waitForTimeout(500);
			let imagen = sharp(await objetivo.screenshot());
			if (hasta) {
				const [caja, fin] = [await objetivo.boundingBox(), await hasta.boundingBox()];
				const { width } = await imagen.metadata();
				const alto = Math.round((fin.y + fin.height + 20 - caja.y) * 2);
				imagen = sharp(await imagen.extract({ left: 0, top: 0, width, height: alto }).png().toBuffer());
			}
			const { width, height } = await imagen.metadata();
			await imagen.webp({ quality: 82 }).toFile(`${SALIDA}/${nombre}.webp`);
			medidas[nombre] = { ancho: Math.round(width / 2), alto: Math.round(height / 2) };
			console.log(nombre, medidas[nombre], `${Math.round(fs.statSync(`${SALIDA}/${nombre}.webp`).size / 1024)} KB`);
		};

		const pestana = async (i) => {
			await page.locator('.tab-btn').nth(i).evaluate((b) => b.click());
			await page.waitForTimeout(900);
		};

		await foto('que-hago', page.locator('#tour-que-hago'), page.locator('#tour-tax .summary-row').first());
		await pestana(2);
		await page.locator('.is-lookthrough .rank-row').first().click();
		await foto('donde', page.locator('.map-box.is-lookthrough'));
		await foto('rumbo', page.locator('.is-drift'));
		await contexto.close();
	}
}

await navegador.close();
fs.writeFileSync('src/lib/data/capturas-portada.json', `${JSON.stringify(medidas, null, '\t')}\n`);
