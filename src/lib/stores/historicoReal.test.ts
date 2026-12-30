import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioStore } from './portfolio.svelte';
import { ui } from './ui.svelte';
import { DAY_MS } from '$lib/history';
import type { Asset, PriceData, Transaction } from '$lib/types';

/**
 * El patrimonio pasado contra lo que de verdad pasó, a través del store.
 *
 * Sale de un usuario de MyInvestor que importó sus operaciones y vio nacer su cartera meses después
 * de haberla empezado: los fondos que había traspasado enteros no contaban, y los demás llevaban
 * los precios corridos.
 */
vi.mock('$lib/db', () => ({
	storageProvider: { isLocal: true, onAuthStateChanged: vi.fn(), saveHoldingEdits: vi.fn() }
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

/** Miércoles 30 de septiembre de 2026, a mediodía. */
const HOY = Date.UTC(2026, 8, 30);
const dia = (n: number) => HOY / DAY_MS - n;

const activo = (ticker: string, extra: Partial<Asset> = {}): Asset => ({
	ticker,
	name: `Fondo ${ticker}`,
	isin: '',
	targetWeight: 0,
	color: '#fff',
	icon: '',
	ter: 0,
	category: 'core',
	instrumentType: 'fund',
	...extra
});

let n = 0;
const op = (ticker: string, type: Transaction['type'], haceDias: number, shares: number, price: number, extra: Partial<Transaction> = {}): Transaction => ({
	id: `o${++n}`,
	ticker,
	type,
	date: HOY - haceDias * DAY_MS,
	shares,
	price,
	currency: 'EUR',
	fees: 0,
	fxRate: 1,
	...extra
});

/** Una cotización con un cierre por día laborable, del más antiguo a hoy. */
const cotiza = (precioDe: (haceDias: number) => number, desde: number, extra: Partial<PriceData> = {}): PriceData => {
	const dias = Array.from({ length: desde + 1 }, (_, i) => desde - i).filter(
		(d) => ![0, 6].includes(new Date(HOY - d * DAY_MS).getUTCDay())
	);
	return {
		name: 'x',
		price: precioDe(0),
		currency: 'EUR',
		change: 0,
		sparkline: dias.map(precioDe),
		sparklineDays: dias.map(dia),
		...extra
	};
};

const conLibro = (...tickers: string[]) =>
	Object.fromEntries(tickers.map((t) => [t, { shares: 0, avgCost: 0, useLedger: true }]));

let store: PortfolioStore;
beforeEach(() => {
	vi.useFakeTimers({ now: HOY + DAY_MS / 2 });
	ui.baseCurrency = 'EUR';
	store = new PortfolioStore();
	store.coreAssets = [];
	store.satelliteAssets = [];
	store.stockAssets = [];
	store.transactions = [];
	store.holdingEdits = [];
	store.history = [];
	store.prices = {};
	store.holdings = {};
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	localStorage.clear();
	ui.baseCurrency = 'EUR';
});

const punto = (haceDias: number) => {
	const { points, invested, gain } = store.performanceSeries;
	const i = points.length - 1 - haceDias;
	return { ...points[i], aportado: invested[i], ganancia: gain[i] };
};

describe('un fondo traspasado entero', () => {
	beforeEach(() => {
		store.coreAssets = [activo('VIEJO'), activo('NUEVO')];
		store.holdings = conLibro('VIEJO', 'NUEVO');
		store.transactions = [
			op('VIEJO', 'buy', 100, 100, 10),
			op('VIEJO', 'transfer_out', 20, 100, 12, { transferId: 'p' }),
			op('NUEVO', 'transfer_in', 15, 60, 20, { transferId: 'p' })
		];
		store.prices = { VIEJO: cotiza(() => 12, 100), NUEVO: cotiza(() => 20, 100) };
	});

	it('⚠️ sigue contando en el patrimonio de cuando se tenía', () => {
		expect(punto(100).total).toBeCloseTo(1200, 6);
		expect(punto(21).total).toBeCloseTo(1200, 6);
		expect(punto(0).total).toBeCloseTo(1200, 6);
	});

	it('⚠️ los días en que el dinero iba de camino no lo pierden', () => {
		for (let d = 100; d >= 0; d--) expect(punto(d).total).toBeCloseTo(1200, 6);
	});

	it('lo aportado son los 1.000 € del principio, y el traspaso no los mueve', () => {
		expect(punto(100).aportado).toBe(1000);
		expect(punto(0).aportado).toBe(1000);
		expect(punto(0).ganancia).toBeCloseTo(200, 6);
		expect(store.performanceSeries.points.filter((p) => p.netFlow !== 0)).toHaveLength(1);
	});

	it('y ya no está entre lo que se tiene ni en lo que hay que rebalancear', () => {
		expect(store.coreActivos.map((a) => a.ticker)).toEqual(['NUEVO']);
		expect(store.activosCerrados.map((a) => a.ticker)).toEqual(['VIEJO']);
		expect(store.globalCapital).toBeCloseTo(1200, 6);
	});

	it('si ya no cotiza en ningún sitio, vale lo que dicen sus operaciones, y se avisa', () => {
		store.prices = { NUEVO: store.prices.NUEVO };
		expect(punto(100).total).toBeCloseTo(1000, 6);
		expect(punto(20).total).toBeCloseTo(1200, 6);
		expect(punto(21).estimated).toBe(true);
		expect(store.performanceSeries.reconstructedWithTrades).toBe(true);
	});

	it('comprarlo otra vez lo devuelve a la cartera', () => {
		store.transactions = [...store.transactions, op('VIEJO', 'buy', 1, 1, 12)];
		expect(store.activosCerrados).toEqual([]);
	});
});

it('⚠️ cada precio cae en su día: el lunes no lleva el del viernes', () => {
	store.coreAssets = [activo('F')];
	store.holdings = conLibro('F');
	store.transactions = [op('F', 'buy', 90, 1, 1)];
	store.prices = { F: cotiza((d) => 1000 - d, 90) };

	for (const d of [87, 60, 33, 12, 1]) {
		const esLaborable = ![0, 6].includes(new Date(HOY - d * DAY_MS).getUTCDay());
		if (esLaborable) expect(punto(d).total).toBeCloseTo(1000 - d, 6);
	}
	expect(store.performanceSeries.points.at(-1)!.date).toBe('2026-09-30');
});

it('una acción en dólares se valora con el cambio de cada día, no con el de hoy', () => {
	store.stockAssets = [activo('AAPL', { category: 'stocks', instrumentType: 'equity' })];
	store.holdings = conLibro('AAPL');
	store.transactions = [op('AAPL', 'buy', 60, 10, 100, { currency: 'USD', fxRate: 0.5 })];
	store.prices = {
		AAPL: cotiza(() => 100, 60, { currency: 'USD' }),
		// El dólar valía la mitad que hoy hace dos meses.
		'EURUSD=X': cotiza((d) => (d > 30 ? 2 : 1), 60, { currency: 'USD' })
	};
	expect(punto(60).total).toBeCloseTo(500, 6);
	expect(punto(0).total).toBeCloseTo(1000, 6);
	expect(store.performanceSeries.twrPeriod).toBeCloseTo(1, 6);
});

it('mirando en dólares, lo aportado en euros se cuenta al cambio del día en que entró', () => {
	ui.baseCurrency = 'USD';
	store.coreAssets = [activo('F')];
	store.holdings = conLibro('F');
	store.transactions = [op('F', 'buy', 60, 10, 100)];
	store.prices = {
		F: cotiza(() => 100, 60),
		'EURUSD=X': cotiza((d) => (d > 30 ? 2 : 1), 60, { currency: 'USD' })
	};
	expect(punto(60)).toMatchObject({ total: 2000, aportado: 2000 });
	expect(punto(0).total).toBeCloseTo(1000, 6);
});

it('el interés de una cuenta remunerada crece cada día, no aparece el primero', () => {
	store.satelliteAssets = [activo('CASH-A', { category: 'satellite', manualInterestRate: 0.0365, instrumentType: 'cash' })];
	store.holdings = conLibro('CASH-A');
	store.transactions = [op('CASH-A', 'buy', 100, 10000, 1)];
	store.prices = { 'CASH-A': { name: 'c', price: 1, currency: 'EUR', change: 0 } };

	expect(punto(100).total).toBeCloseTo(10000, 0);
	expect(punto(50).total).toBeCloseTo(10050, 0);
	expect(punto(0).total).toBeCloseTo(store.globalCapital, 6);
	// Y vale uno cada día porque sí: no hay nada que estimar.
	expect(store.performanceSeries.points.some((p) => p.estimated)).toBe(false);
});

it('un activo sin precio queda fuera entero: su compra no hunde la rentabilidad de los demás', () => {
	store.coreAssets = [activo('F'), activo('MUDO')];
	store.holdings = conLibro('F', 'MUDO');
	store.transactions = [op('F', 'buy', 60, 10, 100), op('MUDO', 'buy', 30, 10, 100)];
	store.prices = { F: cotiza(() => 100, 60) };

	expect(store.performanceSeries.twrPeriod).toBeCloseTo(0, 9);
	expect(punto(0)).toMatchObject({ total: 1000, aportado: 1000 });
});

it('un libro más antiguo que la ventana se sabe, para poder decir que falta', () => {
	store.coreAssets = [activo('F')];
	store.holdings = conLibro('F');
	store.transactions = [op('F', 'buy', 2500, 10, 100), op('F', 'buy', 5, 1, 100)];
	store.prices = { F: cotiza(() => 100, 1840) };

	expect(store.performanceSeries.points).toHaveLength(PortfolioStore.HISTORY_DAYS_MAX);
	expect(store.performanceSeries.oldestKnownDate).toBe('2019-11-26');
	// Lo que entró antes de la ventana ya estaba puesto el primer día.
	expect(store.performanceSeries.invested[0]).toBe(1000);
});

it('valorar un cambio pasado usa el cierre de ese día', () => {
	store.coreAssets = [activo('F')];
	store.holdings = { F: { shares: 10, avgCost: 1, useLedger: false } };
	store.history = [{ date: '2026-01-01', value: 1 }];
	store.prices = { F: cotiza((d) => 1000 - d, 200) };

	const haceCien = store.commitHoldingEdit('F', 9, 10, HOY - 100 * DAY_MS)!;
	expect(haceCien.priceBase).toBeCloseTo(900, 6);
	expect(store.commitHoldingEdit('F', 10, 11)!.priceBase).toBeCloseTo(1000, 6);
	expect(store.commitHoldingEdit('F', 11, 12, HOY + DAY_MS)!.priceBase).toBeCloseTo(1000, 6);
});

describe('un activo enlazado al precio de otro', () => {
	beforeEach(() => {
		store.coreAssets = [activo('F')];
		store.holdings = conLibro('F');
		store.prices = { F: cotiza(() => 80, 90) };
	});

	it('⚠️ se avisa: el libro sabe a cuánto se compró', () => {
		store.transactions = [op('F', 'buy', 60, 1, 100), op('F', 'buy', 30, 1, 100)];
		expect(store.preciosQueNoCuadran).toHaveLength(1);
		expect(store.preciosQueNoCuadran[0].desfase).toBeCloseTo(-0.2, 9);
	});

	it('si cuadra, si ya se vendió o si no lleva libro, no hay aviso', () => {
		store.transactions = [op('F', 'buy', 60, 1, 81), op('F', 'buy', 30, 1, 79)];
		expect(store.preciosQueNoCuadran).toEqual([]);
		store.transactions = [op('F', 'buy', 60, 1, 100), op('F', 'sell', 30, 1, 100)];
		expect(store.preciosQueNoCuadran).toEqual([]);
		store.transactions = [op('F', 'buy', 60, 1, 100)];
		store.holdings = { F: { shares: 1, avgCost: 100, useLedger: false } };
		expect(store.preciosQueNoCuadran).toEqual([]);
	});

	it('en dólares se compara con el cambio de su día', () => {
		store.transactions = [op('F', 'buy', 60, 1, 80, { currency: 'USD', fxRate: 0.5 })];
		store.prices = {
			F: cotiza(() => 80, 90, { currency: 'USD' }),
			'EURUSD=X': cotiza((d) => (d > 30 ? 2 : 1), 90, { currency: 'USD' })
		};
		expect(store.preciosQueNoCuadran).toEqual([]);
	});
});

describe('el sondeo de precios', () => {
	/** Servidor de mentira: cincuenta activos por petición, como el de verdad. */
	const servidor = (precio: (t: string, largo: boolean) => PriceData | undefined = () => cotiza(() => 10, 29)) => {
		const pedidas: { tickers: string[]; dias: string | null }[] = [];
		vi.stubGlobal(
			'fetch',
			vi.fn(async (url: string) => {
				const q = new URL(url, 'http://x').searchParams;
				const tickers = q.get('tickers')!.split(',');
				pedidas.push({ tickers, dias: q.get('historyDays') });
				if (tickers.length > 50) return { ok: false, status: 400 };
				const prices = Object.fromEntries(
					tickers.map((t) => [t, precio(t, q.has('historyDays'))]).filter(([, p]) => p)
				);
				return { ok: true, json: async () => ({ prices, timestamp: 'T' }) };
			})
		);
		return pedidas;
	};

	it('⚠️ con más de cincuenta activos pide en tandas en vez de quedarse sin ninguno', async () => {
		const pedidas = servidor();
		store.coreAssets = Array.from({ length: 70 }, (_, i) => activo(`T${i}`));
		await store.fetchPrices();

		expect(pedidas.map((p) => p.tickers.length)).toEqual([50, 20]);
		expect(Object.keys(store.prices)).toHaveLength(70);
	});

	it('⚠️ un activo añadido con otra petición en marcha no se queda sin precio', async () => {
		const pedidas = servidor();
		store.coreAssets = [activo('A')];
		const enMarcha = store.fetchPrices();
		store.coreAssets = [activo('A'), activo('B')];
		void store.fetchPrices();
		await enMarcha;

		expect(pedidas).toHaveLength(2);
		expect(store.prices.B.price).toBe(10);
	});

	it('y sin nadie esperando no repite', async () => {
		const pedidas = servidor();
		store.coreAssets = [activo('A')];
		await store.fetchPrices();
		expect(pedidas).toHaveLength(1);
	});

	it('el sondeo corto añade el día nuevo sin perder el histórico largo', async () => {
		store.coreAssets = [activo('A')];
		store.holdings = conLibro('A');
		store.transactions = [op('A', 'buy', 90, 1, 1)];
		servidor((_, largo) => (largo ? cotiza(() => 5, 90) : cotiza(() => 6, 1)));
		await store.fetchPrices();
		await store.fetchPrices();

		expect(store.prices.A.sparklineDays![0]).toBe(dia(90));
		expect(store.prices.A.sparkline!.slice(-3)).toEqual([5, 6, 6]);
		expect(store.prices.A.price).toBe(6);
	});

	it('⚠️ apuntar una compra más antigua vuelve a pedir el histórico', async () => {
		const pedidas = servidor();
		store.coreAssets = [activo('A')];
		store.holdings = conLibro('A');
		store.transactions = [op('A', 'buy', 60, 1, 1)];
		await store.fetchPrices();
		await store.fetchPrices();
		store.transactions = [...store.transactions, op('A', 'buy', 200, 1, 1)];
		await store.fetchPrices();

		expect(pedidas.map((p) => p.dias)).toEqual(['61', null, '201']);
	});

	describe('con un fondo ya vendido', () => {
		beforeEach(() => {
			store.coreAssets = [activo('A'), activo('VENDIDO')];
			store.holdings = conLibro('A', 'VENDIDO');
			store.transactions = [op('A', 'buy', 60, 1, 1), op('VENDIDO', 'buy', 50, 1, 1), op('VENDIDO', 'sell', 40, 1, 1)];
		});

		it('lo pide una vez, con su historia, y conserva su precio en los sondeos', async () => {
			const pedidas = servidor();
			for (let i = 0; i < 3; i++) await store.fetchPrices();

			expect(pedidas.filter((p) => p.tickers.includes('VENDIDO'))).toEqual([{ tickers: ['VENDIDO'], dias: '61' }]);
			expect(store.prices.VENDIDO.price).toBe(10);
		});

		it('si falla no deja sin precios a lo que sí se tiene, y lo vuelve a intentar', async () => {
			const callado = vi.spyOn(console, 'error').mockImplementation(() => {});
			let caido = true;
			const pedidas = servidor((t) => {
				if (t === 'VENDIDO' && caido) throw new Error('caído');
				return cotiza(() => 10, 29);
			});
			await store.fetchPrices();
			expect(store.prices.A.price).toBe(10);
			expect(store.error).toBeNull();

			caido = false;
			await store.fetchPrices();
			expect(store.prices.VENDIDO.price).toBe(10);
			expect(pedidas.filter((p) => p.tickers.includes('VENDIDO'))).toHaveLength(2);
			callado.mockRestore();
		});
	});
});

describe('la comparación con un índice', () => {
	const conIndice = (desde: number) => {
		store.coreAssets = [activo('F')];
		store.holdings = conLibro('F');
		store.transactions = [op('F', 'buy', 60, 10, 100)];
		store.prices = { F: cotiza(() => 100, 60), 'CSPX.AS': cotiza((d) => 200 - d, desde) };
		vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ prices: store.prices }) })));
	};

	it('sin elegir ninguno no pide nada de más ni dibuja nada', () => {
		conIndice(60);
		expect(store.serieComparada).toBeNull();
		expect(store.proxyTickers).toEqual([]);
	});

	it('elegido, se piden sus precios, y se recuerda en este aparato', () => {
		conIndice(60);
		store.compararCon('sp500');
		expect(store.proxyTickers).toEqual(['CSPX.AS']);
		expect(vi.mocked(fetch).mock.calls[0][0]).toContain('CSPX.AS');
		expect(new PortfolioStore().indiceComparado?.nombre).toBe('S&P 500');

		store.compararCon(null);
		expect(new PortfolioStore().indiceComparado).toBeNull();
	});

	it('cuadra día a día con la cartera, y en la divisa de la pantalla al cambio de su día', () => {
		conIndice(67);
		store.compararCon('sp500');
		expect(store.serieComparada).toHaveLength(store.performanceSeries.points.length);
		// Hace sesenta días fue sábado: vale el cierre del viernes.
		expect(store.serieComparada![0]).toBe(139);
		expect(store.serieComparada!.at(-1)).toBe(200);

		ui.baseCurrency = 'USD';
		store.prices = { ...store.prices, 'EURUSD=X': cotiza((d) => (d > 30 ? 2 : 1), 60, { currency: 'USD' }) };
		expect(store.serieComparada![0]).toBe(278);
		expect(store.serieComparada!.at(-1)).toBe(200);
	});

	it('⚠️ los días de los que no hay cierre van a cero, no a una estimación', () => {
		conIndice(20);
		store.compararCon('sp500');
		expect(store.serieComparada![0]).toBe(0);
		expect(store.serieComparada!.at(-1)).toBe(200);
	});

	it('una clave guardada que ya no existe se ignora', () => {
		localStorage.setItem('corebalance_comparar_indice', 'inventado');
		expect(new PortfolioStore().indiceComparado).toBeNull();
	});
});

describe('aplicarImportacion', () => {
	it('sustituye el libro de lo importado y no toca el de los demás', () => {
		store.coreAssets = [activo('A'), activo('B')];
		store.holdings = conLibro('A', 'B');
		store.transactions = [op('A', 'buy', 9, 1, 1), op('B', 'buy', 9, 2, 1)];
		const libroNuevo = [op('A', 'buy', 9, 1, 1), op('A', 'buy', 3, 4, 1)];

		store.aplicarImportacion({
			activos: [activo('A', { name: 'otro' }), activo('S', { category: 'stocks' })],
			libros: new Map([['A', libroNuevo]]),
			posiciones: new Map([['S', { shares: 0.1 + 0.2, avgCost: 7 }]])
		});

		expect(store.ledgerHoldings.A.shares).toBe(5);
		expect(store.ledgerHoldings.B.shares).toBe(2);
		// Lo que ya estaba conserva su nombre y su sitio; lo nuevo va a su cartera.
		expect(store.coreAssets.map((a) => a.name)).toEqual(['Fondo A', 'Fondo B']);
		expect(store.stockAssets.map((a) => a.ticker)).toEqual(['S']);
		expect(store.holdings.S).toEqual({ shares: 0.3, avgCost: 7 });
	});

	it('una posición sin libro no le quita el libro a la que lo tenía', () => {
		store.coreAssets = [activo('A')];
		store.holdings = conLibro('A');
		store.aplicarImportacion({ activos: [], libros: new Map(), posiciones: new Map([['A', { shares: 3, avgCost: 2 }]]) });
		expect(store.holdings.A).toEqual({ shares: 3, avgCost: 2, useLedger: true });
	});
});
