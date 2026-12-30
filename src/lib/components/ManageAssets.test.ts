import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { tick } from 'svelte';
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
const descartar = (c: Element) => fireEvent.click(c.querySelector('.btn-descartar')!);
const casillas = (c: Element) => [...c.querySelectorAll<HTMLInputElement>('.campos input')];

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

		// Descartar después deshace lo de este panel, no lo que ya se confirmó en el importador.
		expect(container.querySelector('.btn-descartar')).toBeNull();
		portfolio.coreAssets = portfolio.coreAssets.map((a) => ({ ...a, targetWeight: 0.5 }));
		await tick();
		await descartar(container);
		expect(portfolio.coreAssets.map((a) => a.targetWeight)).toEqual([1, 0]);

		await cerrarConLaX(container);
		expect(onClose).toHaveBeenCalled();
		expect(portfolio.coreAssets.map((a) => a.ticker)).toEqual(['A.MC', 'IWDA.AS']);
		expect(portfolio.effectiveHoldings['IWDA.AS'].shares).toBe(10);
		expect(portfolio.effectiveHoldings['A.MC'].shares).toBe(10);
	});

	it('⚠️ borrar un activo y descartar lo devuelve con su libro', async () => {
		const { container } = abrir();
		await fireEvent.click(container.querySelector('.action-delete')!);
		expect(portfolio.hasAsset('A.MC')).toBe(false);
		expect(portfolio.transactions).toEqual([]);

		await descartar(container);
		expect(portfolio.transactions).toHaveLength(1);
		expect(portfolio.effectiveHoldings['A.MC'].shares).toBe(10);
	});

	it('descartar deshace los pesos, y no se lleva lo que otro dispositivo apuntó mientras tanto', async () => {
		const { container } = abrir();
		portfolio.coreAssets = [activo('A.MC', 0.4)];
		portfolio.transactions = [...portfolio.transactions, { ...portfolio.transactions[0], id: '2' }];
		await tick();
		await descartar(container);
		expect(portfolio.coreAssets[0].targetWeight).toBe(1);
		expect(portfolio.transactions.map((t) => t.id)).toEqual(['1', '2']);
	});

	it('sin haber tocado nada no se ofrece descartar, y un sondeo de precios no cuenta como cambio', async () => {
		const { container } = abrir();
		portfolio.coreAssets = [{ ...portfolio.coreAssets[0], ter: 0.002 }];
		await tick();
		expect(container.querySelector('.btn-descartar')).toBeNull();
	});
});

describe('participaciones y coste en la fila', () => {
	beforeEach(() => {
		portfolio.coreAssets = [activo('B.MC', 0.5), activo('C.MC', 0.5)];
		portfolio.holdings = { 'B.MC': { shares: 5, avgCost: 20, useLedger: false } };
		portfolio.transactions = [];
		portfolio.holdingEdits = [];
		portfolio.history = [{ date: '2026-01-01', value: 1, invested: 1 }] as never;
	});

	it('⚠️ lo tecleado se queda aunque se cierre con la X', async () => {
		const { container } = abrir();
		const [, , participaciones, coste] = casillas(container);
		expect(participaciones.value).toBe('');
		await fireEvent.input(participaciones, { target: { value: '12.5' } });
		await fireEvent.input(coste, { target: { value: '8.1' } });
		await cerrarConLaX(container);
		expect(portfolio.effectiveHoldings['C.MC']).toMatchObject({ shares: 12.5, avgCost: 8.1 });
	});

	it('⚠️ al histórico llega un ajuste por fondo con el resultado, no uno por tecla; y descartado, ninguno', async () => {
		const { container } = abrir();
		const [participaciones] = casillas(container);
		for (const value of ['2', '20', '200']) await fireEvent.input(participaciones, { target: { value } });
		await descartar(container);
		expect(portfolio.holdings['B.MC'].shares).toBe(5);
		expect(portfolio.holdingEdits).toEqual([]);

		for (const value of ['2', '20', '200']) await fireEvent.input(casillas(container)[0], { target: { value } });
		await cerrarConLaX(container);
		expect(portfolio.holdingEdits).toHaveLength(1);
		expect(portfolio.holdingEdits[0]).toMatchObject({ ticker: 'B.MC', sharesBefore: 5, sharesAfter: 200 });
	});

	it('una cuenta solo pide el saldo', () => {
		portfolio.coreAssets = [{ ...activo('CASH-1'), manualInterestRate: 0 }];
		expect(casillas(abrir().container)).toHaveLength(1);
	});
});

describe('cuadrar con el banco', () => {
	it('⚠️ con libro no se teclean las participaciones: se comparan, y se dice qué operación falla', async () => {
		portfolio.transactions = [
			{ id: '1', ticker: 'A.MC', type: 'buy', date: Date.UTC(2025, 0, 10), shares: 10, price: 5, currency: 'EUR', fees: 0, fxRate: 1 },
			{ id: '2', ticker: 'A.MC', type: 'buy', date: Date.UTC(2025, 1, 10), shares: 3, price: 5, currency: 'EUR', fees: 0, fxRate: 1 }
		];
		const { container } = abrir();
		expect(casillas(container)).toHaveLength(0);
		await fireEvent.click(container.querySelector('.del-libro .enlace')!);
		const banco = container.querySelector<HTMLInputElement>('.cuadrar input')!;
		await fireEvent.input(banco, { target: { value: '7' } });
		expect(container.querySelector('.veredicto')!.textContent).toContain('justo el doble de las 3 del 10/2/2025');
		expect(portfolio.effectiveHoldings['A.MC'].shares).toBe(13);
		await fireEvent.input(banco, { target: { value: '13' } });
		expect(container.querySelector('.veredicto.bien')).not.toBeNull();
	});

	it('lo que falta llega puesto al formulario del libro', async () => {
		const { container } = abrir();
		await fireEvent.click(container.querySelector('.del-libro .enlace')!);
		await fireEvent.input(container.querySelector('.cuadrar input')!, { target: { value: '12,5' } });
		await fireEvent.click(container.querySelector('.cuadrar .enlace')!);
		expect(container.querySelector<HTMLInputElement>('#tx-shares')!.value).toBe('2.5');
	});
});
