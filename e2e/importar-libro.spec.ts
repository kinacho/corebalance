import { test, expect } from './util/test-base';
import { abrirDashboard, sembrarCartera, SIN_OBJETIVOS } from './util/cartera';

/**
 * Importar un extracto sin ISIN —Interactive Brokers— y que cada activo acabe donde debe.
 *
 * ⚠️ Lo que se vigila es el **cableado** entre lo que resuelve el buscador y las operaciones del
 * fichero, que vive en `ImportModal` y no tiene pruebas unitarias: con `ITX` resuelto a `ITX.MC`
 * el activo entraba sin su libro y nadie se enteraba.
 */
const CABECERA =
	'Trades,Header,DataDiscriminator,Asset Category,Currency,Symbol,Date/Time,Quantity,T. Price,C. Price,Proceeds,Comm/Fee,Basis,Realized P/L,MTM P/L,Code';
const EXTRACTO = [
	'Statement,Header,Field Name,Field Value',
	'Statement,Data,BrokerName,Interactive Brokers',
	CABECERA,
	// Se resuelve con otro ticker, en euros y con todo su historial: entra con libro.
	'Trades,Data,Order,Stocks,EUR,ITX,"2025-01-16, 10:30:00",100,45,45,-4500,-1,4501,0,0,O',
	// En dólares: sin el cambio de cada día no hay libro.
	'Trades,Data,Order,Stocks,USD,F,"2025-01-15, 10:30:00",100,12.5,12.5,-1250,-1,1251,0,0,O',
	// Se vende antes de comprar: al fichero le falta historial.
	'Trades,Data,Order,Stocks,EUR,SAN,"2025-01-10, 10:30:00",-10,5,5,50,-1,0,0,0,C',
	'Trades,Data,Order,Stocks,EUR,SAN,"2025-02-16, 10:30:00",50,5,5,-250,-1,251,0,0,O'
].join('\n');

test('cada activo entra con su libro o dice por qué no', async ({ page }) => {
	await page.route('**/api/resolve', (route) => {
		const { tickers } = route.request().postDataJSON() as { tickers: string[] };
		return route.fulfill({
			json: {
				resolved: tickers.map((query) => ({
					query,
					ticker: query === 'ITX' ? 'ITX.MC' : query,
					name: `${query} de prueba`,
					type: 'EQUITY',
					exchange: ''
				}))
			}
		});
	});
	await sembrarCartera(page, SIN_OBJETIVOS);
	await abrirDashboard(page);

	await page.evaluate(() =>
		window.dispatchEvent(new CustomEvent('tour-step', { detail: { target: 'manage' } }))
	);
	await page
		.locator('.manage-panel button', { hasText: /Importar/i })
		.first()
		.click();
	await page
		.locator('input.file-input')
		.setInputFiles({ name: 'ib.csv', mimeType: 'text/csv', buffer: Buffer.from(EXTRACTO) });
	await page.locator('.btn-import').click();

	const avisos = page.locator('.done-ledger');
	await expect(avisos).toHaveCount(3);
	await expect(avisos.nth(0)).toContainText('1 de ellos con su libro');
	await expect(avisos.nth(1)).toContainText('1 sin libro, porque sus operaciones no están en euros');
	await expect(avisos.nth(2)).toContainText('1 sin libro, porque al fichero le faltan operaciones');

	const libro = await page.evaluate(() => {
		const holdings = JSON.parse(localStorage.getItem('corebalance_holdings_v2') ?? '{}');
		return Object.fromEntries(
			['ITX.MC', 'F', 'SAN'].map((t) => [t, [holdings[t]?.shares, holdings[t]?.useLedger ?? false]])
		);
	});
	// Las 10 vendidas de SAN no constan compradas, así que no se restan de las 50.
	expect(libro).toEqual({ 'ITX.MC': [100, true], F: [100, false], SAN: [50, false] });
});
