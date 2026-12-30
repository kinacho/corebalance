import { test, expect, type Page } from '@playwright/test';
import { FONDOS_CON_LIBRO, sembrarCartera } from './util/cartera';

/**
 * El ojo de la cabecera promete que nadie ve tus cifras. Tener la clase no basta: el panel de gestión
 * la llevaba y colgaba fuera del contenedor que la activa, así que se pregunta por el filtro calculado
 * y se recorre todo el texto, no una lista de sitios.
 *
 * Se perdona lo que no es tuyo: el precio de mercado y los importes para invitar a un café.
 */
const aLaVista = (page: Page) =>
	page.evaluate(() => {
		const tapado = (e: Element | null) => {
			for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).filter.includes('blur')) return true;
			return false;
		};
		const fuera: string[] = [];
		const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (textos.nextNode()) {
			const texto = textos.currentNode.textContent!.trim();
			const padre = textos.currentNode.parentElement!;
			if (!/\d\s?€|€\s?\d|\d (participaciones|part\.)/.test(texto) || !padre.getClientRects().length) continue;
			if (padre.closest('script, style, .metric-value, .amount-chip') || tapado(padre)) continue;
			fuera.push(texto);
		}
		for (const casilla of document.querySelectorAll<HTMLInputElement>('input[type="number"]:not(.no-privacy-blur)')) {
			if (casilla.value && casilla.getClientRects().length && casilla !== document.activeElement && !tapado(casilla))
				fuera.push(`casilla ${casilla.id || casilla.className}: ${casilla.value}`);
		}
		return fuera;
	});

for (const privado of [true, false]) {
	test(privado ? '⚠️ en modo privado no queda un importe a la vista' : 'sin él, la medida sí los encuentra', async ({ page }) => {
		await sembrarCartera(page, FONDOS_CON_LIBRO);
		await page.addInitScript((p) => localStorage.setItem('corebalance_privacy', String(p)), privado);
		await page.goto('/dashboard');
		await expect(page.locator('#tour-que-hago .titular')).toBeVisible();

		const comprobar = async (donde: string) => {
			if (privado) await expect.poll(() => aLaVista(page), { message: donde }).toEqual([]);
			else await expect.poll(async () => (await aLaVista(page)).length, { message: donde }).toBeGreaterThan(3);
		};

		// Los simuladores están montados aunque sigan plegados, así que ya cuentan aquí.
		await comprobar('la cartera');

		const seccion = page.locator('.section-header-btn[aria-expanded="false"]').first();
		if (await seccion.count()) await seccion.click();
		await page.locator('.asset-card .asset-icon-wrapper').first().click();
		await page.locator('.ledger-panel [role=tab]').nth(1).click();
		await expect(page.locator('.ledger-panel .tx-shares').first()).toBeAttached();
		await comprobar('el libro');
		await page.keyboard.press('Escape');
		await expect(page.locator('.ledger-panel')).toHaveCount(0);

		await page.evaluate(() => window.dispatchEvent(new CustomEvent('tour-step', { detail: { target: 'manage' } })));
		await expect(page.locator('.manage-panel')).toBeVisible();
		await comprobar('el panel de gestión');
	});
}
