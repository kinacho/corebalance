import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

/**
 * Dar de alta una cartera a mano, desde cero. Eran unas dieciséis acciones para dos fondos: añadir,
 * cerrar, buscar la tarjeta, desplegarla, teclear, volver a abrir el panel para los objetivos…
 */
test('⚠️ de cero a la respuesta del mes sin salir del panel', async ({ page }) => {
	const FONDOS = [
		{ ticker: 'MUNDO.F', name: 'Fondo Global Uno', type: 'MUTUALFUND', exchange: 'FRA' },
		{ ticker: 'EMERG.F', name: 'Fondo Emergente Dos', type: 'MUTUALFUND', exchange: 'FRA' }
	];
	await page.route('**/api/search**', (r) => r.fulfill({ json: { results: FONDOS } }));
	await page.route('**/api/prices**', (r) =>
		r.fulfill({
			json: {
				prices: {
					'MUNDO.F': { name: 'x', price: 10, currency: 'EUR', change: 0 },
					'EMERG.F': { name: 'x', price: 20, currency: 'EUR', change: 0 }
				},
				timestamp: '2026-12-30T10:00:00.000Z',
				errors: []
			}
		})
	);
	await page.addInitScript(() => {
		localStorage.setItem('corebalance_tour_seen', 'true');
		sessionStorage.setItem('bypassLanding', 'true');
	});
	await page.goto('/dashboard');

	await page.locator('#tour-que-hago .accion').click();
	await page.locator('.manage-panel #tour-add-asset').first().click();
	await page.locator('.search-panel input').first().fill('fondo');
	await page.locator('.search-panel').getByText('Fondo Global Uno').click();
	await page.locator('.search-panel').getByText('Fondo Emergente Dos').click();
	await page.keyboard.press('Escape');
	// Sin participaciones no hay gráfico: en escritorio salía uno vacío, con un eje de -0,5 a 1 €.
	await expect(page.locator('.history-section')).toBeHidden();

	// El cursor ya está en la primera casilla vacía: se sigue con el teclado.
	const casilla = page.locator('[data-participaciones="MUNDO.F"]');
	await expect(casilla).toBeFocused();
	await page.keyboard.type('830');
	await page.keyboard.press('Tab');
	await page.keyboard.type('8');
	await page.locator('[data-participaciones="EMERG.F"]').fill('85');
	const objetivo = page.locator('.weight-number-input').first();
	await objetivo.fill('80');

	// Tocar fuera no pierde nada.
	await page.keyboard.press('Escape');
	await expect(page.locator('.manage-panel')).toHaveCount(0);
	await expect(page.locator('#tour-que-hago .titular')).toHaveText('No toques nada');

	// Sin nada que hacer, el aviso del mes que viene se descarga de verdad.
	const descarga = page.waitForEvent('download');
	await page.locator('#tour-que-hago .accion').click();
	const cita = await readFile(await (await descarga).path(), 'utf8');
	expect(cita).toContain('RRULE:FREQ=MONTHLY');
	expect(cita).toContain('SUMMARY:Revisar mi cartera');

	await page.locator('#contribution-input').fill('300');
	await expect(page.locator('#tour-que-hago .titular')).toHaveText('Pon 300 € en Emergente Dos');

	await page.reload();
	await expect(page.locator('.history-section')).toBeVisible();
	await expect(page.locator('#tour-global-summary .summary-value')).toHaveText(/10\.000,00/);
});
