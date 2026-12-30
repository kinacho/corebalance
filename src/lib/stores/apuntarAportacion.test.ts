import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PortfolioStore } from './portfolio.svelte';
import { ui } from './ui.svelte';
import { planificarTraspaso } from '$lib/traspaso-libro';
import type { Asset } from '$lib/types';

vi.mock('$lib/db', () => ({ storageProvider: { isLocal: true, onAuthStateChanged: vi.fn() } }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

/**
 * Lo que «Apuntar esta aportación» y «Apuntar este traspaso» escriben de verdad en el libro. Aquí un
 * error no se ve: se convierte en el coste medio y, el día que se venda, en una plusvalía inventada.
 */
const FECHA = new Date(2026, 11, 5).getTime();

const fondo = (ticker: string, targetWeight: number): Asset => ({
	ticker, name: `Fondo ${ticker}`, isin: '', targetWeight, color: '#000', icon: '', ter: 0,
	category: 'core', instrumentType: 'fund'
});
const precio = (price: number, currency = 'EUR') => ({ name: 'x', price, currency, change: 0 });

let store: PortfolioStore;
let guardar: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(new Date(2026, 11, 30, 12));
	store = new PortfolioStore();
	store.transactions = [];
	store.coreAssets = [fondo('A', 0.8), fondo('B', 0.2)];
	store.satelliteAssets = [];
	store.stockAssets = [];
	store.holdings = {
		A: { shares: 100, avgCost: 8, useLedger: false },
		B: { shares: 0, avgCost: 0, useLedger: false }
	};
	store.prices = { A: precio(10), B: precio(20) };
	guardar = vi.spyOn(store as unknown as { saveToStorage(): void }, 'saveToStorage').mockImplementation(() => {});
});
afterEach(() => {
	ui.baseCurrency = 'EUR';
	vi.useRealTimers();
});

const foto = () => JSON.stringify([store.transactions, store.holdings]);

describe('apuntar la aportación', () => {
	it('⚠️ suma lo comprado a lo que había, sin perder el coste anterior, en una sola escritura', () => {
		const falla = store.apuntarAportacion(
			[{ ticker: 'A', importe: 200, participaciones: 20 }, { ticker: 'B', importe: 300, participaciones: 15 }],
			FECHA
		);
		expect(falla).toBeNull();
		expect(store.effectiveHoldings.A.shares).toBe(120);
		expect(store.globalInvested).toBeCloseTo(100 * 8 + 200 + 300, 6);
		expect(store.effectiveHoldings.B.shares).toBe(15);
		expect(store.transactions.map((t) => [t.ticker, t.type])).toEqual([
			['A', 'initial_balance'], ['A', 'buy'], ['B', 'buy']
		]);
		expect(guardar).toHaveBeenCalledTimes(1);
	});

	it('con el libro ya encendido no vuelve a sembrarlo', () => {
		const compra = () => store.apuntarAportacion([{ ticker: 'A', importe: 200, participaciones: 20 }], FECHA);
		compra();
		compra();
		expect(store.transactions.filter((t) => t.type === 'initial_balance')).toHaveLength(1);
		expect(store.effectiveHoldings.A.shares).toBe(140);
	});

	it('las filas vacías no tocan su activo', () => {
		store.apuntarAportacion([{ ticker: 'A', importe: 200, participaciones: 20 }, { ticker: 'B', importe: 0, participaciones: 0 }], FECHA);
		expect(store.holdings.B.useLedger).toBe(false);
		expect(store.apuntarAportacion([{ ticker: 'B', importe: 0, participaciones: 0 }], FECHA)).toBeNull();
		expect(guardar).toHaveBeenCalledTimes(1);
	});

	it('en dólares, cuesta los euros que se han puesto', () => {
		store.prices = { ...store.prices, B: precio(25, 'USD'), 'EURUSD=X': precio(1.25, 'USD') };
		store.apuntarAportacion([{ ticker: 'B', importe: 300, participaciones: 15 }], FECHA);
		expect(store.transactions[0]).toMatchObject({ price: 25, currency: 'USD', fxRate: 0.8 });
		expect(store.ledgerHoldings.B.totalCostBase).toBeCloseTo(300, 6);
	});

	it('mirando la cartera en dólares, el importe tecleado son dólares', () => {
		ui.baseCurrency = 'USD';
		store.prices = { ...store.prices, 'EURUSD=X': precio(1.25, 'USD') };
		store.apuntarAportacion([{ ticker: 'B', importe: 375, participaciones: 15 }], FECHA);
		expect(store.transactions[0].price * 15).toBeCloseTo(300, 6);
	});

	it.each([
		['no se sabe lo que costó', () => (store.holdings.A.avgCost = 0), { motivo: 'coste', ticker: 'A' }],
		['falta el precio', () => delete store.prices.A, { motivo: 'precio', ticker: 'A' }],
		['falta el cambio', () => (store.prices.A = precio(10, 'SEK')), { motivo: 'divisa', divisa: 'SEK' }],
		['la cartera se mira en una divisa sin cotizar', () => (ui.baseCurrency = 'USD'), { motivo: 'divisa', divisa: 'USD' }],
		[
			'el libro apagado dice otra cosa',
			() =>
				(store.transactions = [
					{ id: '1', ticker: 'A', type: 'buy', date: FECHA, shares: 40, price: 8, currency: 'EUR', fees: 0, fxRate: 1 }
				]),
			{ motivo: 'libro', ticker: 'A' }
		]
	])('⚠️ si %s no se apunta nada, tampoco lo que sí se podría', (_, romper, esperado) => {
		romper();
		const antes = foto();
		const falla = store.apuntarAportacion(
			[{ ticker: 'B', importe: 300, participaciones: 15 }, { ticker: 'A', importe: 200, participaciones: 20 }],
			FECHA
		);
		expect(falla).toEqual(esperado);
		expect(foto()).toBe(antes);
		expect(guardar).not.toHaveBeenCalled();
	});

	it('un libro apagado que sí cuadra se enciende sin doblar la posición', () => {
		store.transactions = [
			{ id: '1', ticker: 'A', type: 'buy', date: FECHA - 1, shares: 100, price: 8, currency: 'EUR', fees: 0, fxRate: 1 }
		];
		expect(store.apuntarAportacion([{ ticker: 'A', importe: 200, participaciones: 20 }], FECHA)).toBeNull();
		expect(store.effectiveHoldings.A.shares).toBe(120);
	});

	it('⚠️ lo apuntado cambia la respuesta: el mes queda hecho y el siguiente vuelve a tocar', () => {
		store.holdings = { ...store.holdings, B: { shares: 12, avgCost: 20, useLedger: false } };
		store.contribution = 500;
		expect(store.respuestaDelMes.tipo).toBe('aporta');
		store.apuntarAportacion(
			[{ ticker: 'A', importe: 400, participaciones: 40 }, { ticker: 'B', importe: 100, participaciones: 5 }],
			FECHA
		);
		expect(store.respuestaDelMes).toMatchObject({ tipo: 'hecho', aportado: 500 });

		vi.setSystemTime(new Date(2027, 0, 2, 12));
		store.timestamp = '2027-01-02T11:00:00.000Z'; // lo que hace cada sondeo de precios
		expect(store.respuestaDelMes.tipo).toBe('aporta');
	});
});

describe('apuntar un traspaso desde un fondo en modo manual', () => {
	const plan = () =>
		planificarTraspaso({
			origen: store.coreAssets[0],
			destino: store.coreAssets[1],
			transacciones: store.libroConSiembra(['A'], FECHA),
			participacionesOrigen: 100,
			precioOrigen: 10,
			precioDestinoHoy: 20,
			cuanto: { modo: 'importe', importe: 200 },
			destinoAntes: { participaciones: 0, costeTotalBase: 0 },
			fecha: FECHA
		});

	it('⚠️ el coste viaja con el dinero: 20 participaciones compradas a 8 € siguen costando 160 €', () => {
		store.registrarTraspaso(plan());
		expect(store.effectiveHoldings.A.shares).toBe(80);
		expect(store.effectiveHoldings.B.shares).toBe(10);
		expect(store.transactions.find((t) => t.type === 'transfer_in')).toMatchObject({ carriedCostBase: 160 });
		expect(store.transactions.map((t) => t.type)).toEqual(['initial_balance', 'transfer_out', 'transfer_in']);
		expect(guardar).toHaveBeenCalledTimes(1);
	});

	it('planificar sobre el libro sembrado no escribe nada', () => {
		const antes = foto();
		plan();
		expect(foto()).toBe(antes);
	});
});

describe('¿cuánto tengo que aportar?', () => {
	it('contesta en la divisa en la que se mira la cartera', () => {
		const euros = store.aportacionParaCuadrarEn(6)!;
		expect(euros).toBeGreaterThan(0);
		ui.baseCurrency = 'USD';
		store.prices = { ...store.prices, 'EURUSD=X': precio(1.25, 'USD') };
		expect(store.aportacionParaCuadrarEn(6)).toBe(Math.ceil((euros * 1.25) / 10) * 10);
	});

	it('y no contesta si ya está cuadrada', () => {
		store.holdings = { A: { shares: 80, avgCost: 8 }, B: { shares: 10, avgCost: 20 } };
		expect(store.aportacionParaCuadrarEn(6)).toBeNull();
	});
});
