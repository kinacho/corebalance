import { test, expect } from './util/test-base';
import { abrirDashboard, sembrarCartera, FONDOS_DESVIADOS } from './util/cartera';

/**
 * El panel fiscal con un plan de verdad dentro.
 *
 * ⚠️ **La cartera de demostración está exactamente en objetivo**, así que en un navegador
 * ese panel siempre dice «nada que mover» y el camino poblado —el que calcula traspasos,
 * cuenta lo que tributa y estima el IRPF— no se ejercitaba en ningún sitio salvo en un
 * test de componente con el store simulado. Aquí se siembra el estado que lo llena: dos
 * **fondos** del core, uno muy por encima de su objetivo y otro por debajo.
 *
 * Y fondos, no ETF, porque es la distinción de la que cuelga todo: solo las
 * participaciones de fondo se traspasan con diferimiento fiscal (art. 94 LIRPF). Con dos
 * ETF el panel propondría un reembolso tributable y este spec comprobaría otra cosa.
 */
test.describe('Panel fiscal', () => {
	test('propone un traspaso entre fondos y lo marca como no tributable', async ({ page }) => {
		await sembrarCartera(page, FONDOS_DESVIADOS);
		await abrirDashboard(page);

		const panel = page.locator('#tour-tax');
		await expect(panel).toBeVisible();

		const movimientos = panel.locator('.move');
		await expect(movimientos.first()).toBeVisible({ timeout: 15_000 });

		// El origen es el fondo sobreponderado y el destino el infraponderado.
		await expect(movimientos.first()).toContainText('Global Stock');
		await expect(movimientos.first()).toContainText('Emerging Markets');

		// Un traspaso entre fondos no tributa: la clase `taxed` marca justo lo contrario,
		// así que no debe estar. Es la afirmación con consecuencias fiscales del panel.
		await expect(movimientos.first()).not.toHaveClass(/taxed/);

		// Y la respuesta de arriba dice lo mismo, con el mismo importe.
		const importe = await panel.locator('.move-amount').first().innerText();
		const titular = page.locator('#tour-que-hago .titular');
		await expect(titular).toContainText('Traspasa');
		await expect(titular).toContainText(importe.replace(/,\d\d/, ''));
		await expect(titular).toContainText('Cero impuestos');
	});

	test('⚠️ apuntarlo mueve el dinero de un fondo a otro y la respuesta cambia', async ({ page }) => {
		await sembrarCartera(page, FONDOS_DESVIADOS);
		await abrirDashboard(page);
		const antes = await page.locator('#tour-global-summary .summary-value').innerText();
		await page.locator('#tour-tax .apuntar-btn').click();
		await expect(page.locator('#tour-tax')).toHaveCount(0);
		await expect(page.locator('#tour-que-hago .titular')).toHaveText('No toques nada');
		await expect(page.locator('#tour-global-summary .summary-value')).toHaveText(antes);

		// Y sigue ahí al volver, con las dos patas enlazadas y lo invertido intacto.
		const libro = await page.evaluate(() => JSON.parse(localStorage.getItem('corebalance_transactions') ?? '[]'));
		expect(libro.map((t: { type: string }) => t.type).sort()).toEqual(['initial_balance', 'initial_balance', 'transfer_in', 'transfer_out']);
	});
});

test('⚠️ apuntar la aportación: la app se entera y el mes queda hecho', async ({ page }) => {
	await sembrarCartera(page, FONDOS_DESVIADOS);
	await abrirDashboard(page);
	await page.locator('#contribution-input').fill('1000');
	await page.locator('#tour-rebalance .btn-apuntar').click();
	const panel = page.locator('.apuntar');
	const casillas = panel.locator('.fila input');
	await expect(casillas.first()).toHaveValue('1000');
	await casillas.nth(0).fill('990');
	await casillas.nth(1).fill('9.875');
	await panel.locator('.confirmar').click();

	await expect(panel).toHaveCount(0);
	const libro = await page.evaluate(() => JSON.parse(localStorage.getItem('corebalance_transactions') ?? '[]'));
	const compra = libro.find((t: { type: string }) => t.type === 'buy');
	expect(compra.shares).toBe(9.875);
	expect(compra.shares * compra.price).toBeCloseTo(990, 6);
	await expect(page.locator('#tour-rebalance')).toContainText('Este mes ya has apuntado');
});
