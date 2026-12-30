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

test('el móvil se nivela aportando y se vuelve a inclinar con el mercado', async ({ page }) => {
	await page.goto('/');
	const movil = page.locator('.hero-movil');
	const barra = movil.locator('path.barra').first();
	/** Cuánto baja un extremo respecto al otro, en unidades del dibujo. */
	const desnivel = async () => {
		const [, y1, y2] = (await barra.getAttribute('d'))!.match(/M\S+ (\S+)L\S+ (\S+)/)!;
		return Math.abs(+y1 - +y2);
	};
	await expect(movil).toContainText('Bolsa mundial pesa el 78 % y querías el 70 %');
	await expect.poll(desnivel).toBeGreaterThan(30);

	for (let mes = 1; mes <= 3; mes++) {
		await movil.getByRole('button', { name: 'Aportar 500 €' }).click();
		await expect(movil).toContainText(`Mes ${mes}:`);
	}
	await expect(movil).toContainText('En equilibrio');
	await expect.poll(desnivel).toBeLessThan(1);

	await movil.getByRole('button', { name: 'Que se mueva el mercado' }).click();
	await expect(movil).toContainText('Emergentes pesa');
	await expect.poll(desnivel).toBeGreaterThan(10);
});

for (const [ruta, tema, sufijo] of [
	['/', 'light', 'es-claro'],
	['/en', 'dark', 'en-oscuro']
]) {
	test(`las capturas de ${ruta} son las de su idioma y su tema, y cargan`, async ({ page }) => {
		await page.addInitScript((t) => localStorage.setItem('corebalance_theme', t), tema);
		await page.goto(ruta);
		const fotos = page.locator('.colgadas img:visible');
		await expect(fotos).toHaveCount(3);
		for (const foto of await fotos.all()) {
			await foto.scrollIntoViewIfNeeded();
			await expect(foto).toHaveAttribute('src', new RegExp(`-${sufijo}\\.webp$`));
			// Que llega y que mide lo que la página le reserva: si no, el texto salta al cargar.
			await expect
				.poll(() =>
					foto.evaluate((f: HTMLImageElement) => Math.round((f.naturalWidth / f.naturalHeight) * 50))
				)
				.toBe(
					await foto.evaluate((f) => Math.round((+f.getAttribute('width')! / +f.getAttribute('height')!) * 50))
				);
		}
	});
}

test('⚠️ los pasos de una guía van numerados, y las listas con viñeta', async ({ page }) => {
	await page.goto('/blog/importar-movimientos-myinvestor');
	await expect(page.locator('.markdown-body ol').first()).toHaveCSS('list-style-type', 'decimal');
	await expect(page.locator('.markdown-body ul').first()).toHaveCSS('list-style-type', 'disc');
	await expect(page.locator('.related-grid')).toHaveCSS('list-style-type', 'none');
});

test('⚠️ una tabla ancha del blog se desplaza ella, no la página', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/blog/importar-movimientos-myinvestor');
	const tabla = page.locator('.markdown-body table').first();
	await expect(tabla.locator('td').first()).not.toHaveCSS('padding-left', '0px');
	expect(await tabla.evaluate((t) => t.scrollWidth - t.clientWidth)).toBeGreaterThan(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

/**
 * En un móvil medio la portada se ve dos segundos antes de que cargue el JavaScript, y en uno
 * modesto cinco. Lo que se tocaba en ese rato se perdía sin ninguna señal.
 */
for (const [boton, llega] of [
	['.hero .btn-demo', '.demo-ribbon'],
	['.hero .btn-primary', '.dashboard-header']
]) {
	test(`⚠️ un toque antes de que cargue el JavaScript no se pierde: ${boton}`, async ({ page }) => {
		await page.addInitScript(() => localStorage.setItem('corebalance_tour_seen', 'true'));
		let soltar = () => {};
		const retenido = new Promise<void>((r) => (soltar = r));
		await page.route('**/_app/**/*.js', async (ruta) => {
			await retenido;
			await ruta.continue();
		});
		await page.goto('/', { waitUntil: 'commit' });
		await page.locator(boton).click();
		await expect(page.locator(boton)).toHaveAttribute('aria-busy', 'true');
		expect(new URL(page.url()).pathname).toBe('/');

		soltar();
		await expect(page.locator(llega)).toBeVisible();
		expect(new URL(page.url()).pathname).toBe('/dashboard');
	});
}
