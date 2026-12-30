import { test, expect, type Page } from '@playwright/test';
import { abrirDemo, sembrarCartera, CON_OBJETIVOS } from './util/cartera';

/**
 * Que el tutorial salga donde sirve, que cada parada se vea entera y que al acabar no quede nada
 * por medio.
 *
 * ⚠️ **Que el recuadro asome en pantalla no basta.** La versión anterior de este fichero pedía eso y
 * estaba en verde con la frase que se explicaba cortada bajo la cabecera, que es pegajosa y driver.js
 * no la tiene en cuenta. Aquí se mide contra ella, y que el globo no tape lo que señala.
 */
const globo = (page: Page) => page.locator('.driver-popover');
const siguiente = (page: Page) => page.locator('.driver-popover-next-btn');
const boton = (page: Page) => page.locator('.footer-link-btn', { hasText: 'Tutorial' });

/** Lo que tarda en salir solo es un segundo; con el doble y pico, si no ha salido es que no sale. */
const LO_QUE_TARDARIA = 2500;

interface Parada {
	que: string;
	/** Píxeles de lo señalado que quedan bajo la cabecera, las pestañas o fuera de la ventana. */
	cortado: number;
	/** Parte de lo señalado que tapa el globo, de 0 a 1. */
	tapado: number;
	globoFuera: number;
	/** Botones cuyo rótulo no cabe y parte en dos líneas. No crecen: tienen un alto mínimo. */
	partidos: string[];
}

const medir = (page: Page): Promise<Parada> =>
	page.evaluate(() => {
		const el = document.querySelector('.driver-active-element')!;
		const r = el.getBoundingClientRect();
		const g = document.querySelector('.driver-popover')!.getBoundingClientRect();
		const techo = Math.max(
			0,
			...[...document.querySelectorAll('.demo-ribbon, .dashboard-header, .tabs-sticky-nav')]
				.filter((p) => !p.contains(el))
				.map((p) => p.getBoundingClientRect())
				// Las pestañas solo tapan cuando están pegadas; más abajo son una sección más.
				.filter((p) => p.height > 0 && p.top < 160 && p.top < r.top)
				.map((p) => p.bottom)
		);
		const pegajoso = !!el.closest('.demo-ribbon, .dashboard-header');
		const ancho = Math.min(r.right, g.right) - Math.max(r.left, g.left);
		const alto = Math.min(r.bottom, g.bottom) - Math.max(r.top, g.top);
		return {
			que: el.id || el.className,
			cortado: Math.max(0, pegajoso ? 0 : techo - r.top, -r.top, r.bottom - innerHeight),
			tapado: (Math.max(0, ancho) * Math.max(0, alto)) / (r.width * r.height),
			globoFuera: Math.max(0, -g.top, -g.left, g.bottom - innerHeight, g.right - innerWidth),
			partidos: [...document.querySelectorAll<HTMLElement>('.driver-popover-navigation-btns button')]
				.filter((b) => {
					const texto = document.createRange();
					texto.selectNodeContents(b);
					return new Set([...texto.getClientRects()].map((c) => Math.round(c.top))).size > 1;
				})
				.map((b) => b.textContent!)
		};
	});

/** Recorre hasta la última parada, midiendo cada una con el globo ya quieto. */
async function recorrer(page: Page, esperadas: RegExp[]) {
	for (const [i, que] of esperadas.entries()) {
		await expect
			.poll(async () => (await globo(page).count()) && (await medir(page)).que, { message: `parada ${i + 1}` })
			.toMatch(que);
		await page.waitForTimeout(600);
		const p = await medir(page);
		const donde = `parada ${i + 1}: ${JSON.stringify(p)}`;
		expect(p.cortado, donde).toBeLessThanOrEqual(1);
		expect(p.tapado, donde).toBeLessThan(0.05);
		expect(p.globoFuera, donde).toBeLessThanOrEqual(1);
		expect(p.partidos, donde).toEqual([]);
		if (i < esperadas.length - 1) await siguiente(page).click();
	}
}

const sinHaberloVisto = (page: Page) => page.addInitScript(() => localStorage.removeItem('corebalance_tour_seen'));

for (const [nombre, viewport] of [
	['escritorio', { width: 1280, height: 860 }],
	['móvil', { width: 390, height: 844 }],
	// Aquí el globo ya no cabe debajo de la respuesta: tiene que irse encima.
	['móvil pequeño', { width: 375, height: 667 }]
] as const) {
	test(`⚠️ en la cartera de ejemplo sale solo y sus tres paradas se ven enteras · ${nombre}`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await abrirDemo(page);
		await recorrer(page, [/respuesta/, /block/, /tour-demo-exit/]);
		// Quien siga mirando la demo sigue desde arriba: en el móvil acababa en el pie.
		expect(await page.evaluate(() => scrollY)).toBe(0);

		// «Empezar la mía» deja en el panel vacío y no en la portada, que es donde acaba «Salir de Demo».
		await siguiente(page).click();
		await expect(page.locator('#respuesta-del-mes')).toHaveText('Empieza por tus fondos');
		await expect(globo(page)).toHaveCount(0);
		await expect(page.locator('.driver-overlay')).toHaveCount(0);
		expect(await page.evaluate(() => location.pathname)).toBe('/dashboard');
		// Sin cinta, la cabecera sube: se quedaba descolgada y cortaba la primera tarjeta.
		await expect.poll(async () => (await page.locator('.dashboard-header').boundingBox())!.y).toBe(0);
	});
}

test('⚠️ a quien ya ha bajado un poco no le enseña la respuesta cortada', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 860 });
	await abrirDemo(page);
	// Dentro de la ventana y debajo de la cabecera: driver.js lo da por visible y no lo mueve.
	await page.locator('#tour-que-hago .respuesta').evaluate((el) =>
		window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 20, behavior: 'instant' })
	);
	const caja = async (que: string) => (await page.locator(que).boundingBox())!;
	const cabecera = await caja('.dashboard-header');
	expect((await caja('#tour-que-hago .respuesta')).y, 'empieza tapada').toBeLessThan(cabecera.y + cabecera.height);

	await recorrer(page, [/respuesta/, /block/, /tour-demo-exit/]);
});

test('⚠️ irse con el tutorial abierto no lo deja encima de la portada', async ({ page }) => {
	await abrirDemo(page);
	await expect(globo(page)).toBeVisible();
	await page.goBack();
	await expect.poll(() => page.evaluate(() => location.pathname)).toBe('/');
	await expect(globo(page)).toHaveCount(0);
	await expect(page.locator('.driver-overlay')).toHaveCount(0);
});

test('⚠️ sin precios no hay respuesta que explicar, y no se da por visto', async ({ page }) => {
	await abrirDemo(page, { conPrecios: false });
	await page.waitForTimeout(LO_QUE_TARDARIA);
	await expect(globo(page)).toHaveCount(0);
	expect(await page.evaluate(() => localStorage.getItem('corebalance_tour_seen'))).toBeNull();
});

test('⚠️ con la cartera propia no sale solo: se pide en el pie', async ({ page }) => {
	await sembrarCartera(page, CON_OBJETIVOS);
	await sinHaberloVisto(page);
	await page.goto('/dashboard');
	await expect(boton(page)).toBeVisible();
	await page.waitForTimeout(LO_QUE_TARDARIA);
	await expect(globo(page)).toHaveCount(0);

	await boton(page).click();
	await recorrer(page, [/respuesta/, /block/, /tour-manage-btn/]);

	// Lo señalado es el botón de verdad: pulsarlo cierra el tutorial y abre el panel.
	await page.locator('#tour-manage-btn').click();
	await expect(globo(page)).toHaveCount(0);
	await expect(page.locator('.manage-panel')).toBeVisible();
});

test('⚠️ con la cartera vacía ni sale ni se ofrece: la pantalla ya dice por dónde empezar', async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('bypassLanding', 'true'));
	await page.goto('/dashboard');
	await expect(page.locator('#respuesta-del-mes')).toHaveText('Empieza por tus fondos');
	await page.waitForTimeout(LO_QUE_TARDARIA);
	await expect(globo(page)).toHaveCount(0);
	await expect(boton(page)).toHaveCount(0);
});
