import { test, expect } from '@playwright/test';

/**
 * ⚠️ La barra de la portada desbordaba en silencio: con los siete enlaces, el botón de entrar
 * acababa en el píxel 1.648 de una ventana de 1.440. Una captura no lo enseña, porque lo que se sale
 * es lo que no está en la imagen. Se prueba en los dos idiomas porque el largo de los rótulos cambia.
 */
for (const ruta of ['/', '/en', '/blog']) {
	test(`la barra cabe a cualquier ancho en ${ruta}`, async ({ page }) => {
		await page.goto(ruta);
		for (const ancho of [360, 768, 899, 900, 1024, 1199, 1200, 1280, 1366, 1440, 1599, 1600, 1920]) {
			await page.setViewportSize({ width: ancho, height: 800 });
			const derecha = await page.evaluate(() =>
				Math.max(
					...[...document.querySelectorAll('.nav-container *')]
						.filter((e) => e.getClientRects().length > 0)
						.map((e) => e.getBoundingClientRect().right)
				)
			);
			expect(derecha, `a ${ancho} px`).toBeLessThanOrEqual(ancho);
		}
	});
}

test('el botón dice lo que hace, y debajo que no hay nada que pagar', async ({ page }) => {
	await page.goto('/');
	const grupo = page.locator('.hero .cta-group');
	await expect(grupo.locator('.btn-primary')).toHaveText('Abrir la calculadora');
	await expect(grupo).toContainText('Gratis, sin registro y de código abierto');
	await grupo.locator('.btn-primary').click();
	await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/dashboard');
});
