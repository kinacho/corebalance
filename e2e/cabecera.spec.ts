import { test, expect } from './util/test-base';
import {
	abrirDashboard,
	sembrarCartera,
	CON_OBJETIVOS,
	FONDOS_DESVIADOS,
	SIN_OBJETIVOS
} from './util/cartera';

/**
 * La cabecera del dashboard, donde el móvil sustituye a las píldoras de peso.
 *
 * Lo que se mide aquí necesita disposición de verdad: que el móvil tenga tamaño (nació con cero
 * de ancho y las pruebas de componente no se enteraban) y que las cajas no se pisen.
 */

for (const [caso, semilla, conMovil] of [
	['con móvil', CON_OBJETIVOS, true],
	['con píldoras', SIN_OBJETIVOS, false]
] as const) {
	test(`⚠️ ninguna cifra se sale de su caja en escritorio · ${caso}`, async ({ page }) => {
		await sembrarCartera(page, semilla);
		await abrirDashboard(page);
		for (const ancho of [1024, 1100, 1280, 1440]) {
			await page.setViewportSize({ width: ancho, height: 900 });
			await expect(page.locator('.hero-summary svg.movil')).toHaveCount(conMovil ? 1 : 0);
			if (conMovil) {
				const dibujo = (await page.locator('.hero-summary svg.movil').boundingBox())!;
				expect(dibujo.width, `a ${ancho}`).toBeGreaterThan(200);
			}
			const fuera = await page.locator('.metric-card').evaluateAll((cajas) =>
				cajas.flatMap((caja) => {
					const limite = caja.getBoundingClientRect().right;
					return [...caja.querySelectorAll('.metric-value, .metric-badge')]
						.filter((e) => e.getBoundingClientRect().right > limite)
						.map((e) => e.textContent);
				})
			);
			expect(fuera, `a ${ancho}`).toEqual([]);
		}
	});
}

test('el móvil baja del lado del fondo que pesa de más', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await sembrarCartera(page, FONDOS_DESVIADOS);
	await abrirDashboard(page);
	const movil = page.locator('.hero-summary svg.movil');
	await expect(movil).toHaveAttribute('aria-label', /Vanguard Global Stock.*pesa el 91.%/);
	// El mayor cuelga a la izquierda: si pesa de más, su extremo queda más abajo.
	await expect
		.poll(async () => {
			const d = (await movil.locator('path.barra').first().getAttribute('d'))!;
			const [, y1, y2] = d.match(/M\S+ (\S+)L\S+ (\S+)/)!;
			return +y1 - +y2;
		})
		.toBeGreaterThan(30);
});

for (const ancho of [390, 1440]) {
	test(`⚠️ sin un solo precio ni dice cero ni enseña gráficos vacíos, a ${ancho} px`, async ({ page }) => {
		await page.setViewportSize({ width: ancho, height: 900 });
		await sembrarCartera(page, { ...structuredClone(FONDOS_DESVIADOS), prices: {} });
		await abrirDashboard(page);
		await expect(page.locator('.hero-summary .summary-value')).toHaveText('—');
		await expect(page.locator('.desktop-charts-section')).toBeHidden();
		await expect(page.locator('.history-section')).toBeHidden();
	});
}
