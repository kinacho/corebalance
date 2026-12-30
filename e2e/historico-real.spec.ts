import { test, expect } from '@playwright/test';
import { abrirDashboard, recogerErrores, sembrarCartera, FONDOS_DESVIADOS, type Movimiento, type Semilla } from './util/cartera';

const DIA = 86_400_000;
const HOY = Math.floor(Date.now() / DIA);
const [VENDIDO, ACTUAL] = FONDOS_DESVIADOS.assets.coreAssets.map((a) => a.ticker);

const op = (id: string, ticker: string, type: Movimiento['type'], hace: number, shares: number, price: number): Movimiento => ({
	id, ticker, type, date: (HOY - hace) * DIA, shares, price, currency: 'EUR', fees: 0, fxRate: 1
});
/** Un precio con sus últimos cierres, cada uno con su día y sin fines de semana. */
const cotiza = (precio: (hace: number) => number) => {
	const dias = Array.from({ length: 420 }, (_, i) => HOY - 419 + i).filter((d) => ![2, 3].includes(d % 7) || d === HOY || d === HOY - 365);
	return { price: precio(0), currency: 'EUR', name: '', change: 0, fxRate: 1, sparkline: dias.map((d) => precio(HOY - d)), sparklineDays: dias };
};

/** Un año en un fondo que se traspasó entero a otro hace un mes: el caso que se reportó. */
const TRASPASADA: Semilla = {
	assets: FONDOS_DESVIADOS.assets,
	holdings: {
		[VENDIDO]: { shares: 0, avgCost: 0, useLedger: true },
		[ACTUAL]: { shares: 0, avgCost: 0, useLedger: true }
	},
	prices: {
		[VENDIDO]: cotiza(() => 100),
		[ACTUAL]: cotiza(() => 50),
		'CSPX.AS': cotiza((hace) => 500 + (365 - hace))
	},
	transactions: [
		op('1', VENDIDO, 'buy', 365, 100, 100),
		{ ...op('2', VENDIDO, 'transfer_out', 30, 100, 100), transferId: 't' },
		{ ...op('3', ACTUAL, 'transfer_in', 27, 200, 50), transferId: 't' }
	]
};

test('el patrimonio de un fondo ya traspasado sigue en el gráfico, y se compara con un índice', async ({ page }) => {
	const errores = recogerErrores(page);
	await sembrarCartera(page, TRASPASADA);
	await abrirDashboard(page);

	const grafico = page.locator('.chart-container:has(.view-toggle)');
	await grafico.scrollIntoViewIfNeeded();
	// Un año de historia y no el mes desde el traspaso: por eso están vivos todos los rangos.
	expect(await grafico.locator('.range-btn').count()).toBeGreaterThanOrEqual(3);

	// 10.000 € quietos contra un índice que pasa de 500 a 865.
	await grafico.locator('.comparar select').selectOption({ label: 'S&P 500' });
	await expect(grafico).toContainText('Vas 7300,00 € por debajo del S&P 500.');
	expect(errores).toEqual([]);
});

test('recargar sin haber puesto participaciones no te echa a la portada', async ({ page }) => {
	await sembrarCartera(page, {
		assets: FONDOS_DESVIADOS.assets,
		holdings: {},
		prices: FONDOS_DESVIADOS.prices
	});
	await page.addInitScript(() => sessionStorage.removeItem('bypassLanding'));
	await page.goto('/dashboard');
	await page.waitForTimeout(2500);
	expect(await page.evaluate(() => location.pathname)).toBe('/dashboard');
});
