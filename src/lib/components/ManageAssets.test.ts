import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import { loadLocale } from '$lib/i18n/i18n-util.sync';
import { setLocale } from '$lib/i18n/i18n-svelte';

loadLocale('es');
setLocale('es');

/**
 * Lo que se conserva y lo que se deshace al cerrar el panel. Con el store y el importador de verdad:
 * cada pieza estaba bien por su cuenta y lo que fallaba era el orden en que se llaman.
 */
vi.mock('$lib/db', () => ({
	storageProvider: {
		isLocal: true,
		onAuthStateChanged: vi.fn(),
		savePortfolio: vi.fn(async () => {}),
		saveHistory: vi.fn(async () => {})
	}
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

const { portfolio } = await import('$lib/stores/portfolio.svelte');
const { default: ManageAssets } = await import('./ManageAssets.svelte');

const activo = (ticker: string, targetWeight = 1) => ({
	ticker, name: ticker, isin: '', targetWeight, color: '#000', icon: '', ter: 0, category: 'core' as const
});

beforeEach(() => {
	portfolio.coreAssets = [activo('A.MC')];
	portfolio.satelliteAssets = [];
	portfolio.stockAssets = [];
	portfolio.holdings = { 'A.MC': { shares: 0, avgCost: 0, useLedger: true } };
	portfolio.transactions = [
		{ id: '1', ticker: 'A.MC', type: 'buy', date: Date.UTC(2025, 0, 10), shares: 10, price: 5, currency: 'EUR', fees: 0, fxRate: 1 }
	];
	vi.stubGlobal('confirm', () => true);
	vi.stubGlobal('fetch', vi.fn(async (url: string) =>
		String(url).includes('/api/resolve')
			? new Response(JSON.stringify({ resolved: [{ query: 'IE00B4L5Y983', ticker: 'IWDA.AS', name: 'World', type: 'ETF', exchange: '' }] }))
			: new Response('{}', { status: 500 })
	));
});
afterEach(() => vi.unstubAllGlobals());

const abrir = () => {
	const onClose = vi.fn();
	return { ...render(ManageAssets, { props: { onClose } }), onClose };
};
const cerrarConLaX = (c: Element) => fireEvent.click(c.querySelector('.manage-panel .close-btn')!);

describe('ManageAssets', () => {
	it('⚠️ importar y cerrar con la X conserva lo importado', async () => {
		const { container, onClose } = abrir();
		await fireEvent.click(container.querySelector('.import-csv-btn')!);
		const texto = 'Fecha de la orden;ISIN;Tipo operación;Importe estimado;Nº de participaciones;Estado\n10/01/2025;IE00B4L5Y983;Suscripción;1000;10;Finalizada';
		const file = new File([texto], 'x.csv');
		Object.defineProperty(file, 'arrayBuffer', { value: async () => new TextEncoder().encode(texto).buffer });
		const input = container.querySelector('input[type=file]') as HTMLInputElement;
		Object.defineProperty(input, 'files', { value: [file] });
		await fireEvent.change(input);
		await waitFor(() => expect(container.querySelector('.position-row')).not.toBeNull());
		await fireEvent.click(container.querySelector('.btn-import')!);
		await waitFor(() => expect(container.querySelector('.done-state')).not.toBeNull());

		await cerrarConLaX(container);
		expect(onClose).toHaveBeenCalled();
		expect(portfolio.coreAssets.map((a) => a.ticker)).toEqual(['A.MC', 'IWDA.AS']);
		expect(portfolio.effectiveHoldings['IWDA.AS'].shares).toBe(10);
		expect(portfolio.effectiveHoldings['A.MC'].shares).toBe(10);
	});

	it('⚠️ borrar un activo y cancelar lo devuelve con su libro', async () => {
		const { container } = abrir();
		await fireEvent.click(container.querySelector('.action-delete')!);
		expect(portfolio.hasAsset('A.MC')).toBe(false);
		expect(portfolio.transactions).toEqual([]);

		await cerrarConLaX(container);
		expect(portfolio.transactions).toHaveLength(1);
		expect(portfolio.effectiveHoldings['A.MC'].shares).toBe(10);
	});

	it('cancelar deshace los pesos, y no se lleva lo que otro dispositivo apuntó mientras tanto', async () => {
		const { container } = abrir();
		portfolio.coreAssets = [activo('A.MC', 0.4)];
		portfolio.transactions = [...portfolio.transactions, { ...portfolio.transactions[0], id: '2' }];
		await cerrarConLaX(container);
		expect(portfolio.coreAssets[0].targetWeight).toBe(1);
		expect(portfolio.transactions.map((t) => t.id)).toEqual(['1', '2']);
	});
});
