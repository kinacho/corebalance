import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { FONDOS_CON_LIBRO, sembrarCartera } from './util/cartera';

/**
 * Guardar una copia y recuperarla, **sin iniciar sesión**.
 *
 * ⚠️ Existe porque no se podía y nada lo decía: con la nube activada, exportar exigía sesión y
 * restaurar aceptaba un formato distinto del que escribía el menú. Los tests unitarios de cada
 * pieza estaban en verde; lo que faltaba era recorrer el camino que recorre una persona.
 */

async function abrirSincronizacion(page: Page) {
	await sembrarCartera(page, FONDOS_CON_LIBRO);
	await page.goto('/dashboard', { waitUntil: 'load' });
	await page.locator('.user-btn').click();
	await page.getByRole('menuitem', { name: 'Sincronizar Dispositivos' }).click();
	await expect(page.locator('.file-section')).toBeVisible();
}

const enElNavegador = (page: Page) =>
	page.evaluate(() => ({
		holdings: JSON.parse(localStorage.getItem('corebalance_holdings_v2') ?? '{}'),
		movimientos: JSON.parse(localStorage.getItem('corebalance_transactions') ?? '[]').length
	}));

test('una copia se descarga y se restaura sin cuenta, y lo sustituido queda aparte', async ({ page }) => {
	await abrirSincronizacion(page);

	const [descarga] = await Promise.all([
		page.waitForEvent('download'),
		page.locator('.export-btn').click()
	]);
	const respaldo = JSON.parse(readFileSync(await descarga.path(), 'utf8'));
	expect(respaldo.transactions).toHaveLength(1);
	expect(respaldo.assets.coreAssets).toHaveLength(2);

	// Una cartera distinta en el fichero, para que restaurar se note.
	respaldo.holdings['0P0001EFGH'].shares = 321;
	await page.locator('.file-section input[type=file]').setInputFiles({
		name: 'copia.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(respaldo))
	});

	await expect.poll(async () => (await enElNavegador(page)).holdings['0P0001EFGH']?.shares).toBe(321);
	expect((await enElNavegador(page)).movimientos).toBe(1);

	// Y la que había se puede descargar.
	const [apartada] = await Promise.all([
		page.waitForEvent('download'),
		page.locator('.copias .action-btn').first().click()
	]);
	const anterior = JSON.parse(readFileSync(await apartada.path(), 'utf8'));
	expect(anterior.holdings['0P0001EFGH'].shares).toBe(100);
});

test('un fichero que no es una copia se rechaza sin tocar la cartera', async ({ page }) => {
	await abrirSincronizacion(page);
	const antes = await enElNavegador(page);

	await page.locator('.file-section input[type=file]').setInputFiles({
		name: 'otra-cosa.json',
		mimeType: 'application/json',
		buffer: Buffer.from('{"history":[]}')
	});

	await expect(page.locator('.status-msg')).toBeVisible();
	expect(await enElNavegador(page)).toEqual(antes);
	await expect(page.locator('.copias')).toHaveCount(0);
});
