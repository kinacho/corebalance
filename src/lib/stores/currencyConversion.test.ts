import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PortfolioStore } from './portfolio.svelte';
import { ui } from './ui.svelte';
import { STORAGE_KEY_ASSETS } from '$lib/constants';
import type { Asset } from '$lib/types';

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$lib/db', () => ({ storageProvider: { isLocal: true, onAuthStateChanged: vi.fn() } }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

/**
 * El doble cambio de divisa no estaba en `calculatePortfolioState`, que siempre
 * respetó su contrato, sino en lo que el store le pasaba: precios ya convertidos
 * *y* el multiplicador para convertirlos. La función pura pasaba sus tests y la
 * app mostraba cifras mal, así que la red hay que ponerla aquí.
 */
function stockAsset(ticker: string): Asset {
	return {
		ticker,
		name: ticker,
		isin: '',
		targetWeight: 1,
		color: '#fff',
		icon: '',
		ter: 0,
		category: 'stocks'
	};
}

describe('PortfolioStore - conversión de divisa', () => {
	let store: PortfolioStore;

	beforeEach(() => {
		vi.clearAllMocks();
		store = new PortfolioStore();
		store.transactions = [];
		store.holdingEdits = [];
		store.history = [];
		store.coreAssets = [];
		store.satelliteAssets = [];
	});

	it('valora una posición en dólares al cambio, no al cambio dos veces', () => {
		store.stockAssets = [stockAsset('MSFT')];
		store.holdings = { MSFT: { shares: 15, avgCost: 320.5, useLedger: false } };
		store.prices = {
			MSFT: { name: 'Microsoft', price: 415.2, currency: 'USD', change: 0 },
			'EURUSD=X': { name: 'EUR/USD', price: 1.08, currency: 'USD', change: 0 }
		};

		expect(store.globalCapital).toBeCloseTo((15 * 415.2) / 1.08, 2); // 5766,67 €
		expect(store.globalInvested).toBeCloseTo((15 * 320.5) / 1.08, 2); // 4451,39 €
		expect(store.globalProfit).toBeCloseTo(1315.28, 2);
	});

	it('valora una posición en libras al cambio, cuyo error tenía el signo opuesto', () => {
		store.stockAssets = [stockAsset('ULVR.L')];
		store.holdings = { 'ULVR.L': { shares: 100, avgCost: 40, useLedger: false } };
		store.prices = {
			'ULVR.L': { name: 'Unilever', price: 45, currency: 'GBP', change: 0 },
			'EURGBP=X': { name: 'EUR/GBP', price: 0.85, currency: 'GBP', change: 0 }
		};

		expect(store.globalCapital).toBeCloseTo((100 * 45) / 0.85, 2); // 5294,12 €
	});

	it('no toca los activos denominados en la divisa base', () => {
		store.stockAssets = [stockAsset('IWDA.AS')];
		store.holdings = { 'IWDA.AS': { shares: 500, avgCost: 70, useLedger: false } };
		store.prices = {
			'IWDA.AS': { name: 'iShares Core MSCI World', price: 124.23, currency: 'EUR', change: 0 }
		};

		expect(store.globalCapital).toBeCloseTo(500 * 124.23, 2);
		expect(store.pricesWithFx['IWDA.AS'].fxRate).toBe(1);
	});

	it('deja el precio en la divisa del activo y expone solo el multiplicador', () => {
		store.stockAssets = [stockAsset('MSFT')];
		store.holdings = { MSFT: { shares: 1, avgCost: 1, useLedger: false } };
		store.prices = {
			MSFT: { name: 'Microsoft', price: 415.2, currency: 'USD', change: 0 },
			'EURUSD=X': { name: 'EUR/USD', price: 1.08, currency: 'USD', change: 0 }
		};

		// Si alguien vuelve a convertir aquí, el doble cambio regresa.
		expect(store.pricesWithFx['MSFT'].price).toBe(415.2);
		expect(store.pricesWithFx['MSFT'].fxRate).toBeCloseTo(1 / 1.08, 9);
	});

	it('reparte la aportación con el valor correcto de cada divisa', () => {
		// Dos posiciones que valen lo mismo en euros: 5.400 € cada una.
		store.coreAssets = [
			{ ...stockAsset('EURF.AS'), category: 'core', targetWeight: 0.5 },
			{ ...stockAsset('USDF.US'), category: 'core', targetWeight: 0.5 }
		];
		store.stockAssets = [];
		store.holdings = {
			'EURF.AS': { shares: 54, avgCost: 100, useLedger: false },
			'USDF.US': { shares: 54, avgCost: 100, useLedger: false }
		};
		store.prices = {
			'EURF.AS': { name: 'Euro fund', price: 100, currency: 'EUR', change: 0 },
			'USDF.US': { name: 'Dollar fund', price: 108, currency: 'USD', change: 0 },
			'EURUSD=X': { name: 'EUR/USD', price: 1.08, currency: 'USD', change: 0 }
		};
		store.contribution = 1000;

		const result = store.rebalanceResult!;
		expect(result).not.toBeNull();

		// Ya están equilibradas, así que la aportación se parte por la mitad.
		const [eur, usd] = result.allocations;
		expect(eur.amountToInvest).toBeCloseTo(500, 1);
		expect(usd.amountToInvest).toBeCloseTo(500, 1);
		// 500 € en un fondo que cuesta 100 € por participación → 5 participaciones.
		expect(eur.sharesToBuy).toBeCloseTo(5, 2);
		expect(usd.sharesToBuy).toBeCloseTo(5, 2);
	});

	it('⚠️ una divisa sin cambio conocido no se toma uno a uno: queda sin valorar', () => {
		// 10.000 coronas suecas eran 10.000 €. Sin cambio, mejor sin precio que diez veces más.
		store.stockAssets = [stockAsset('VOLV-B.ST')];
		store.holdings = { 'VOLV-B.ST': { shares: 100, avgCost: 90, useLedger: false } };
		store.prices = { 'VOLV-B.ST': { name: 'Volvo', price: 100, currency: 'SEK', change: 0 } };
		expect(store.globalCapital).toBe(0);
		expect(store.precioEnEuros('VOLV-B.ST')).toBe(0);

		store.prices = {
			...store.prices,
			'EURSEK=X': { name: 'EUR/SEK', price: 11, currency: 'SEK', change: 0 }
		};
		expect(store.globalCapital).toBeCloseTo(10000 / 11, 2);
		expect(store.precioEnEuros('VOLV-B.ST')).toBeCloseTo(100 / 11, 6);
	});

	describe('con la divisa base en dólares', () => {
		beforeEach(() => {
			ui.baseCurrency = 'USD';
			store.coreAssets = [
				{ ...stockAsset('A.AS'), category: 'core', instrumentType: 'fund', targetWeight: 0.5 },
				{ ...stockAsset('B.AS'), category: 'core', instrumentType: 'fund', targetWeight: 0.5 }
			];
			store.stockAssets = [];
			store.holdings = {
				'A.AS': { shares: 0, avgCost: 0, useLedger: true },
				'B.AS': { shares: 20, avgCost: 100, useLedger: false }
			};
			store.transactions = [
				{ id: '1', ticker: 'A.AS', type: 'buy', date: Date.UTC(2025, 0, 10), shares: 80, price: 50, currency: 'EUR', fees: 0, fxRate: 1 }
			];
			store.prices = {
				'A.AS': { name: 'A', price: 100, currency: 'EUR', change: 0 },
				'B.AS': { name: 'B', price: 100, currency: 'EUR', change: 0 },
				'EURUSD=X': { name: 'EUR/USD', price: 1.25, currency: 'USD', change: 0 }
			};
		});
		afterEach(() => {
			ui.baseCurrency = 'EUR';
		});

		it('el coste del libro, que va en euros, se pasa a dólares como el valor', () => {
			// 80 a 50 € y 20 a 100 €: 6.000 € invertidos, 10.000 € de valor.
			expect(store.globalInvested).toBeCloseTo(6000 * 1.25, 2);
			expect(store.globalCapital).toBeCloseTo(10000 * 1.25, 2);
			expect(store.costeEnEuros('A.AS')).toBeCloseTo(4000, 2);
			expect(store.costeEnEuros('B.AS')).toBeCloseTo(2000, 2);
		});

		it('⚠️ el panel fiscal sigue en euros: es la divisa de Hacienda', () => {
			const plan = store.taxAwareRebalance;
			// Sobran 3.000 € de A, no 3.750.
			expect(plan.taxFreeAmount).toBeCloseTo(3000, 0);
			ui.baseCurrency = 'EUR';
			expect(store.taxAwareRebalance.taxFreeAmount).toBeCloseTo(plan.taxFreeAmount, 2);
		});
	});

	it('sembrar el libro de una acción en dólares apunta el cambio de verdad', () => {
		store.stockAssets = [stockAsset('MSFT')];
		store.holdings = { MSFT: { shares: 10, avgCost: 300, useLedger: false } };
		store.prices = {
			MSFT: { name: 'Microsoft', price: 400, currency: 'USD', change: 0 },
			'EURUSD=X': { name: 'EUR/USD', price: 1.25, currency: 'USD', change: 0 }
		};
		const antes = store.globalInvested;
		store.seedLedgerFromManual('MSFT', Date.UTC(2026, 0, 2));

		expect(store.transactions[0]).toMatchObject({ type: 'initial_balance', price: 300, currency: 'USD', fxRate: 0.8 });
		expect(store.globalInvested).toBeCloseTo(antes, 2);
	});

	it('⚠️ apagar el libro y volver a encenderlo no dobla la posición', () => {
		store.stockAssets = [stockAsset('X')];
		store.holdings = { X: { shares: 10, avgCost: 300, useLedger: false } };
		store.prices = { X: { name: 'X', price: 400, currency: 'EUR', change: 0 } };

		expect(store.seedLedgerFromManual('X', Date.UTC(2026, 0, 2))).toBeNull();
		expect(store.effectiveHoldings.X.shares).toBe(10);

		store.toggleLedger('X', false);
		expect(store.seedLedgerFromManual('X', Date.UTC(2026, 1, 2))).toBeNull();
		expect(store.transactions).toHaveLength(1);
		expect(store.effectiveHoldings.X.shares).toBe(10);
	});

	it('un activo vacío pasa a libro aunque falte su cambio: no hay nada que apuntar', () => {
		store.stockAssets = [stockAsset('X')];
		store.holdings = { X: { shares: 0, avgCost: 0, useLedger: false } };
		store.prices = { X: { name: 'X', price: 400, currency: 'SEK', change: 0 } };

		expect(store.seedLedgerFromManual('X', Date.UTC(2026, 0, 2))).toBeNull();
		expect(store.transactions).toEqual([]);
		expect(store.holdings.X.useLedger).toBe(true);
	});

	/*
	 * Lo que se enseña mal se corrige en el siguiente sondeo; lo que se escribe en el libro se
	 * queda. Así que sin cambio cotizado no se escribe, ni uno a uno ni con el aproximado.
	 */
	it.each([
		['desconocida', 'SEK'],
		['de la que sólo hay un aproximado', 'USD']
	])('⚠️ una divisa %s no se apunta en el libro sin su cambio', (_, currency) => {
		store.stockAssets = [stockAsset('X')];
		store.holdings = { X: { shares: 10, avgCost: 300, useLedger: false } };
		store.prices = { X: { name: 'X', price: 400, currency, change: 0 } };

		expect(store.divisaSinCambio('X')).toBe(currency);
		expect(store.seedLedgerFromManual('X', Date.UTC(2026, 0, 2))).toBe(currency);
		expect(store.transactions).toEqual([]);
		expect(store.holdings.X).toMatchObject({ shares: 10, useLedger: false });

		store.prices = { ...store.prices, [`EUR${currency}=X`]: { name: 'c', price: 4, currency, change: 0 } };
		expect(store.divisaSinCambio('X')).toBeNull();
		store.seedLedgerFromManual('X', Date.UTC(2026, 0, 2));
		expect(store.transactions[0]).toMatchObject({ currency, fxRate: 0.25 });
	});

	it('⚠️ ni un traspaso: no se apunta ninguna de las dos patas', () => {
		store.holdings = { A: { shares: 10, avgCost: 0, useLedger: true }, B: { shares: 0, avgCost: 0, useLedger: true } };
		store.prices = {
			A: { name: 'A', price: 10, currency: 'EUR', change: 0 },
			B: { name: 'B', price: 10, currency: 'SEK', change: 0 }
		};
		const plan = {
			origen: { ticker: 'A' }, destino: { ticker: 'B' }, fecha: Date.UTC(2026, 0, 2), importe: 100,
			participacionesOrigen: 10, participacionesDestino: 10, precioOrigen: 10,
			costeSuscripcion: 100, costeHeredado: null, fechaLoteHeredado: null
		} as unknown as Parameters<typeof store.registrarTraspaso>[0];

		store.registrarTraspaso(plan);
		expect(store.transactions).toEqual([]);

		store.prices = { ...store.prices, 'EURSEK=X': { name: 'c', price: 10, currency: 'SEK', change: 0 } };
		store.registrarTraspaso(plan);
		expect(store.transactions).toHaveLength(2);
	});

	it('⚠️ una cuenta manual guardada sin interés no convierte su saldo en beneficio', () => {
		// Así las creaba el buscador antes de la 1.24.1; la carga las repara.
		const cuenta: Asset = { ...stockAsset('CASH-ABC'), category: 'satellite' };
		localStorage.setItem(STORAGE_KEY_ASSETS, JSON.stringify({ satelliteAssets: [cuenta] }));
		(store as unknown as { loadFromStorage(): void }).loadFromStorage();
		localStorage.clear();
		store.holdings = { 'CASH-ABC': { shares: 5000, avgCost: 0, useLedger: false } };
		store.prices = { 'CASH-ABC': { name: 'Cuenta', price: 1, currency: 'EUR', change: 0 } };

		expect(store.satelliteAssets[0].manualInterestRate).toBe(0);
		expect(store.globalCapital).toBe(5000);
		expect(store.globalProfit).toBe(0);
	});
});
