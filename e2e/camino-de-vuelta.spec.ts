import fs from 'node:fs';
import { test, expect } from './util/test-base';
import {
	abrirDashboard,
	recogerErrores,
	sembrarCartera,
	sembrarHistorial,
	FONDOS_CON_LIBRO,
	type Semilla
} from './util/cartera';

/**
 * El futuro del gráfico de desviación y la imagen que se comparte. Las dos cosas viven en un
 * `<canvas>`, así que lo que hay que comprobar solo existe en un navegador.
 */

/** 100.000 € en un fondo y 10.000 € en el otro, a partes iguales de objetivo. */
const SEMILLA: Semilla = structuredClone(FONDOS_CON_LIBRO);

test('la imagen compartida lleva porcentajes y ningún importe', async ({ page }) => {
	const errores = recogerErrores(page);
	await sembrarCartera(page, SEMILLA);
	await sembrarHistorial(page, 200);
	// Lo que se escribe en cualquier lienzo que no esté en la página: solo el de la imagen.
	await page.addInitScript(() => {
		const escrito: string[] = [];
		Object.assign(window, { escrito });
		const original = CanvasRenderingContext2D.prototype.fillText;
		CanvasRenderingContext2D.prototype.fillText = function (texto: string, ...resto) {
			if (!this.canvas.isConnected) escrito.push(String(texto));
			return original.call(this, texto, ...(resto as [number, number]));
		};
	});
	await page.setViewportSize({ width: 1440, height: 900 });
	await abrirDashboard(page);

	const camino = page.locator('.is-drift .camino');
	await expect(camino).toContainText('Traspasando hoy');
	const lienzo = page.locator('.is-drift canvas');
	const antes = await lienzo.evaluate((c: HTMLCanvasElement) => [c.width, c.height]);

	const descarga = page.waitForEvent('download');
	await camino.getByRole('button', { name: 'Compartir como imagen' }).click();
	const fichero = await descarga;
	expect(fichero.suggestedFilename()).toBe('corebalance.png');
	const png = fs.readFileSync(await fichero.path());
	expect(png.readUInt32BE(16)).toBe(1080);

	const escrito = await page.evaluate(() => (window as unknown as { escrito: string[] }).escrito);
	expect(escrito).toContain('Mi cartera, de vuelta a su objetivo');
	expect(escrito.some((t) => t.includes('Desde hoy es un supuesto'))).toBe(true);
	expect(escrito.some((t) => /91\s?% → 50\s?%/.test(t))).toBe(true);
	expect(escrito.filter((t) => /[€$£]|\d{4,}|\d\.\d{3}/.test(t))).toEqual([]);

	// Y el gráfico de la página se queda como estaba.
	expect(await lienzo.evaluate((c: HTMLCanvasElement) => [c.width, c.height])).toEqual(antes);
	expect(errores).toEqual([]);
});

test('elegir un camino cambia el dibujo, y volver lo deja igual', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await sembrarCartera(page, SEMILLA);
	await sembrarHistorial(page, 200);
	await page.addInitScript(() => localStorage.setItem('corebalance_contribution', '10000'));
	await page.setViewportSize({ width: 1440, height: 900 });
	await abrirDashboard(page);

	const vias = page.locator('.is-drift .via');
	await expect(vias).toHaveCount(2);
	await expect(vias.nth(0)).toHaveAttribute('aria-pressed', 'true');
	const firma = () =>
		page.locator('.is-drift canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
	// El dibujo se rehace cuando llegan el histórico y la tipografía: se espera a que pare.
	await page.evaluate(() => document.fonts.ready);
	let aportando = '';
	await expect
		.poll(
			async () => {
				const antes = aportando;
				aportando = await firma();
				return antes === aportando;
			},
			{ intervals: [700] }
		)
		.toBe(true);
	await vias.nth(1).click();
	await expect(vias.nth(1)).toHaveAttribute('aria-pressed', 'true');
	await expect.poll(firma).not.toBe(aportando);
	await vias.nth(0).click();
	await expect.poll(firma).toBe(aportando);
});
