import { test, expect, type Page } from '@playwright/test';
import { abrirDemo, sembrarCartera, FONDOS_DESVIADOS } from './util/cartera';

/**
 * El resto de la batería arranca con las novedades vistas (`storageState` de la configuración): un
 * modal en medio se come los clics. Aquí se deja como estaba quien usaba la versión anterior.
 */
const CLAVE = 'corebalance_version_vista';
const modal = (page: Page) => page.locator('.novedades');

/** Una sola vez: si se borrara en cada carga, la recarga no probaría nada. */
async function sinHaberlasVisto(page: Page) {
	await page.addInitScript((clave) => {
		if (sessionStorage.getItem('sembrado')) return;
		sessionStorage.setItem('sembrado', '1');
		localStorage.removeItem(clave);
	}, CLAVE);
}

test('⚠️ a quien ya usaba la app le salen una vez, y no vuelven al recargar', async ({ page }) => {
	await sembrarCartera(page, FONDOS_DESVIADOS);
	await sinHaberlasVisto(page);
	await page.goto('/dashboard');
	await expect(modal(page)).toBeVisible();

	// Centrado, y con la página quieta detrás.
	const caja = (await modal(page).boundingBox())!;
	const { width, height } = page.viewportSize()!;
	expect(Math.abs(caja.x + caja.width / 2 - width / 2)).toBeLessThan(12);
	expect(Math.abs(caja.y + caja.height / 2 - height / 2)).toBeLessThan(12);
	await expect(page.locator('body')).toHaveClass(/modal-open/);

	await page.keyboard.press('Escape');
	await expect(modal(page)).toHaveCount(0);
	await expect(page.locator('body')).not.toHaveClass(/modal-open/);

	await page.reload();
	await expect(page.locator('#tour-que-hago')).toBeVisible();
	await page.waitForTimeout(800);
	await expect(modal(page)).toHaveCount(0);
});

test('«Todos los cambios» lleva al historial', async ({ page }) => {
	await sembrarCartera(page, FONDOS_DESVIADOS);
	await sinHaberlasVisto(page);
	await page.goto('/dashboard');
	await modal(page).locator('.todo').click();
	await expect(modal(page)).toHaveCount(0);
	await expect(page.locator('#changelog-title')).toBeVisible();
});

test('⚠️ a quien nunca vio el tutorial también le salen', async ({ page }) => {
	// Con cartera propia el tutorial ya no sale solo, así que su marca no dice quién usaba la app.
	await sembrarCartera(page, FONDOS_DESVIADOS);
	await page.addInitScript((clave) => {
		localStorage.removeItem('corebalance_tour_seen');
		localStorage.setItem(clave, '1.25.0');
	}, CLAVE);
	await page.goto('/dashboard');
	await expect(modal(page)).toBeVisible();
});

test('⚠️ ni a quien llega por la cartera de ejemplo y empieza la suya', async ({ page }) => {
	await sinHaberlasVisto(page);
	await abrirDemo(page);
	for (let i = 0; i < 3; i++) {
		await page.locator('.driver-popover-progress-text', { hasText: `${i + 1} / 3` }).waitFor({ state: 'attached' });
		await page.locator('.driver-popover-next-btn').click();
	}
	await expect(page.locator('#respuesta-del-mes')).toHaveText('Empieza por tus fondos');

	// Da de alta sus fondos y vuelve otro día.
	await page.evaluate(({ assets, holdings }) => {
		localStorage.setItem('corebalance_user_assets', JSON.stringify(assets));
		localStorage.setItem('corebalance_holdings_v2', JSON.stringify(holdings));
	}, FONDOS_DESVIADOS);
	await page.reload();
	await expect(page.locator('#respuesta-del-mes')).toBeVisible();
	await page.waitForTimeout(800);
	await expect(modal(page)).toHaveCount(0);
});

test('⚠️ a quien entra por primera vez no', async ({ page }) => {
	await sinHaberlasVisto(page);
	await page.goto('/');
	await page.evaluate(() => sessionStorage.setItem('bypassLanding', 'true'));
	await page.goto('/dashboard');
	await expect(page.locator('#respuesta-del-mes')).toHaveText('Empieza por tus fondos');
	await page.waitForTimeout(800);
	await expect(modal(page)).toHaveCount(0);
	// Y queda anotada, para que tampoco le salte cuando vuelva con su cartera puesta.
	expect(await page.evaluate((c) => localStorage.getItem(c), CLAVE)).toMatch(/^\d+\.\d+\.\d+$/);
});

test('a 390 px cabe, y el botón está siempre a la vista', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 640 });
	await sembrarCartera(page, FONDOS_DESVIADOS);
	await sinHaberlasVisto(page);
	await page.goto('/dashboard');
	const boton = modal(page).locator('.seguir');
	await expect(boton).toBeInViewport({ ratio: 1 });
	const caja = (await modal(page).boundingBox())!;
	expect(caja.x).toBeGreaterThanOrEqual(0);
	expect(caja.x + caja.width).toBeLessThanOrEqual(390);
	await boton.click();
	await expect(modal(page)).toHaveCount(0);
});
