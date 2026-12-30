import { test, expect } from './util/test-base';
import { abrirDashboard, sembrarCartera, CON_OBJETIVOS } from './util/cartera';

/**
 * Las aportaciones pequeñas en los dos simuladores de crisis.
 *
 * Lo reportó un usuario: «si pongo 50, me sale 500». Aquel salto ya no se reproducía cuando se
 * miró, pero quedaban dos cosas debajo: 50 € eran dos píxeles de una pista de diez mil, y la
 * cuenta se cortaba a los treinta años y decía «-1 meses».
 */
test('⚠️ en el panel, 50 € son 50 €, y ningún plazo sale negativo', async ({ page }) => {
	await sembrarCartera(page, CON_OBJETIVOS);
	await page.addInitScript(() => localStorage.setItem('corebalance_contribution', '1500'));
	await abrirDashboard(page);
	const panel = page.locator('#tour-crisis');
	await panel.locator('.panel-header').click();
	const campo = panel.locator('#dca');
	await expect(campo).toHaveValue('1500');
	for (const cifra of ['500', '50', '7', '1234']) {
		await campo.fill(cifra);
		await expect(campo).toHaveValue(cifra);
	}

	// Lo tecleado aquí manda aunque después cambie la aportación de la cartera.
	await campo.fill('50');
	const aportar = page.locator('#tour-rebalance');
	await aportar.locator('.panel-header').click();
	await aportar.locator('#contribution-input').fill('800');
	await panel.locator('.panel-header').click();
	await expect(campo).toHaveValue('50');

	await panel.locator('#return').fill('0');
	await expect(panel.locator('.stats-grid')).toContainText('Nunca');
	await expect(panel.locator('.stats-grid')).not.toContainText('-1');
	await expect(panel.locator('.stat-card.highlight-green .stat-value')).toHaveText(/^(\d+ meses|Más de 100 años)$/);
	await expect(campo).toHaveValue('50');
});

test('en la herramienta pública, aportar menos nunca acorta el plazo', async ({ page }) => {
	await page.goto('/herramientas/simulador-crisis');
	const meses = async (euros: string) => {
		// La página viene prerenderizada: hasta que no contesta el rótulo, nadie escucha el campo.
		await expect(async () => {
			await page.locator('#monthly-dca').fill(euros);
			await expect(page.locator('.recovery-breakdown')).toContainText(`${euros} €`, { timeout: 500 });
		}).toPass();
		return parseInt(await page.locator('.value-recovery').first().innerText());
	};
	const plazos = [await meses('500'), await meses('300'), await meses('50')];
	expect(plazos[0]).toBeGreaterThan(0);
	expect(plazos).toEqual([...plazos].sort((a, b) => a - b));
	expect(new Set(plazos).size).toBe(3);

	// 4.000 € a 5 € al mes sin rentabilidad: 800 meses. Antes, «más de 50 años».
	await page.locator('#annual-return').fill('0');
	expect(await meses('5')).toBe(800);
});
