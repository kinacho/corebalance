import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { loadLocale } from '$lib/i18n/i18n-util.sync';
import { setLocale } from '$lib/i18n/i18n-svelte';
import { ui } from '$lib/stores/ui.svelte';
import { calculateTaxAwareRebalance } from '$lib/traspaso';
import type { InstrumentType, PortfolioPosition } from '$lib/types';

loadLocale('es');
setLocale('es');

/**
 * Los motores de `traspaso.ts` y `fiscal.ts` ya tienen sus propias pruebas. Esto
 * cubre el tramo que falta y que no cubre ninguna otra: que el plan calculado
 * llegue a la pantalla, y que lo que se apunta desde él sea lo que decía.
 */

function makePositions(
	specs: { ticker: string; name: string; type: InstrumentType; value: number; target: number }[]
): PortfolioPosition[] {
	const total = specs.reduce((sum, s) => sum + s.value, 0);
	return specs.map((spec) => ({
		asset: {
			ticker: spec.ticker,
			name: spec.name,
			isin: '',
			targetWeight: spec.target,
			color: '#3b82f6',
			icon: '🛡️',
			ter: 0,
			category: 'core' as const,
			instrumentType: spec.type
		},
		holdings: spec.value / 100,
		avgCost: 100,
		totalCost: spec.value,
		unitPrice: 100,
		totalValue: spec.value,
		currentWeight: spec.value / total,
		deviation: spec.value / total - spec.target,
		targetValue: total * spec.target,
		targetHoldings: (total * spec.target) / 100,
		profit: 0,
		profitPercent: 0,
		dailyChangeValue: 0,
		dailyChangePercent: 0
	}));
}

const EMPTY_STATE = { positions: [] as PortfolioPosition[] };

/** Cartera 60/40 que se ha ido a 70/30, los dos fondos: traspaso gratis. */
const DEVIATED = makePositions([
	{ ticker: 'WORLD', name: 'Vanguard Global Stock Index', type: 'fund', value: 7000, target: 0.6 },
	{ ticker: 'BONDS', name: 'Vanguard Global Bond Index', type: 'fund', value: 3000, target: 0.4 }
]);

const store = {
	prices: { WORLD: { price: 100, currency: 'EUR', name: 'World', change: 0 } } as Record<
		string,
		unknown
	>,
	transactions: [] as unknown[],
	contribution: 0,
	effectiveHoldings: {} as Record<string, { shares: number; avgCost: number }>,
	pricesWithFx: { WORLD: { price: 100, currency: 'EUR' } } as Record<
		string,
		{ price: number; currency: string }
	>,
	registrarTraspaso: vi.fn(),
	impedimentoParaApuntar: vi.fn((): unknown => null),
	libroConSiembra: vi.fn((): unknown[] => []),
	cambioAEuros: () => 1,
	precioEnEuros: (ticker: string): number => store.pricesWithFx[ticker]?.price ?? 0,
	costeEnEuros: (ticker: string): number =>
		(store.effectiveHoldings[ticker]?.shares ?? 0) * (store.effectiveHoldings[ticker]?.avgCost ?? 0),
	taxAwareRebalance: calculateTaxAwareRebalance(
		[{ category: 'core', positions: DEVIATED }],
		[],
		{}
	),
	portfolioState: { positions: DEVIATED },
	satelliteState: EMPTY_STATE,
	stockState: EMPTY_STATE
};

vi.mock('$lib/stores/portfolio.svelte', () => ({
	get portfolio() {
		return store;
	}
}));

describe('TaxAwareRebalance.svelte', () => {
	it('muestra el traspaso y lo marca como exento', async () => {
		const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
		const { container } = render(TaxAwareRebalance);

		// Los dos extremos del movimiento y el importe exacto que hay que mover.
		expect(container.textContent).toContain('Vanguard Global Stock');
		expect(container.textContent).toContain('Vanguard Global Bond');
		expect(container.textContent).toMatch(/1\.?000/);
		expect(container.textContent).toContain('Sin coste fiscal');
		expect(container.textContent).toContain('Traspaso');

		// Y dice que cuesta cero, difuminable en modo privado como todo el dinero.
		const cifra = container.querySelector('.summary-figure')!;
		expect(cifra.textContent).toContain('0,00');
		expect([...cifra.classList]).toEqual(expect.arrayContaining(['zero', 'privacy-blur']));
	});

	it('no ofrece la sección de ventas cuando todo es traspasable', async () => {
		const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
		const { container } = render(TaxAwareRebalance);
		expect(container.textContent).not.toContain('Obliga a vender');
	});

	it('con aportación, dice que esperar no ahorra impuestos si moverlo es gratis', async () => {
		store.contribution = 200;
		store.taxAwareRebalance = calculateTaxAwareRebalance(
			[{ category: 'core', positions: DEVIATED }],
			[],
			{ contribution: 200 }
		);

		const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
		const { container } = render(TaxAwareRebalance);

		expect(container.textContent).toContain('esperar no te ahorra impuestos');
	});

	it('con un ETF en pérdidas y recompra reciente, saca el aviso de la regla', async () => {
		const DAY = 24 * 60 * 60 * 1000;
		const now = Date.now();
		const withEtf = makePositions([
			{ ticker: 'ETF', name: 'iShares Core MSCI World', type: 'etf', value: 7000, target: 0.6 },
			{ ticker: 'FUND', name: 'Vanguard Global Bond Index', type: 'fund', value: 3000, target: 0.4 }
		]);
		const transactions = [
			{
				id: '1',
				ticker: 'ETF',
				type: 'buy' as const,
				date: now - 300 * DAY,
				shares: 70,
				price: 200,
				currency: 'EUR',
				fees: 0,
				fxRate: 1
			},
			{
				id: '2',
				ticker: 'ETF',
				type: 'buy' as const,
				date: now - 10 * DAY,
				shares: 1,
				price: 100,
				currency: 'EUR',
				fees: 0,
				fxRate: 1
			}
		];

		store.contribution = 0;
		store.portfolioState = { positions: withEtf };
		store.taxAwareRebalance = calculateTaxAwareRebalance(
			[{ category: 'core', positions: withEtf }],
			transactions,
			{ now }
		);

		const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
		const { container } = render(TaxAwareRebalance);

		expect(container.textContent).toContain('Obliga a vender');
		expect(container.textContent).toContain('Esta pérdida no la podrías compensar todavía');
		expect(container.textContent).toContain('regla antiaplicación');
		// Y dice que la pérdida se difiere, no que se pierda: es la diferencia que
		// separa un aviso útil de un susto.
		expect(container.textContent).toContain('la pérdida no se pierde');
	});

	/*
	 * ⚠️ El cero no se quedaba en la fila: subía al total, en verde, y
	 * al veredicto, que aseguraba que el plan «no te cuesta nada».
	 */
	it('⚠️ una venta sin libro no se anuncia como gratis en ningún sitio', async () => {
		const conEtf = makePositions([
			{ ticker: 'ETF', name: 'iShares Core MSCI World', type: 'etf', value: 7000, target: 0.6 },
			{ ticker: 'FUND', name: 'Vanguard Global Bond Index', type: 'fund', value: 3000, target: 0.4 }
		]);
		store.contribution = 200;
		store.portfolioState = { positions: conEtf };
		store.taxAwareRebalance = calculateTaxAwareRebalance(
			[{ category: 'core', positions: conEtf }],
			[],
			{ contribution: 200 }
		);

		const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
		const { container } = render(TaxAwareRebalance);

		const total = container.querySelector('.summary-figure');
		expect(total?.textContent?.trim()).toBe('Sin calcular');
		expect(total?.classList.contains('zero')).toBe(false);

		expect(container.querySelector('.move-tax')).toBeNull();
		expect(container.textContent).toContain('falta a qué precio lo compraste');
		expect(container.querySelector('.verdict')?.textContent).toContain('No podemos decirte');
		expect(container.textContent).not.toContain('no te cuesta nada');
		store.contribution = 0;
	});

	it('con la cartera en objetivo no se dibuja: lo dice la respuesta de arriba', async () => {
		const balanced = makePositions([
			{ ticker: 'A', name: 'Fondo A', type: 'fund', value: 6000, target: 0.6 },
			{ ticker: 'B', name: 'Fondo B', type: 'fund', value: 4000, target: 0.4 }
		]);
		store.taxAwareRebalance = calculateTaxAwareRebalance([{ category: 'core', positions: balanced }], [], {});

		const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
		expect(render(TaxAwareRebalance).container.querySelector('section')).toBeNull();
	});

	/**
	 * El plan se calculaba desde la 1.13 y **no se podía ejecutar**: había que abrir
	 * dos libros y apuntar dos movimientos a mano, con las participaciones sacadas a
	 * ojo. Estos dos casos fijan qué se escribe de un clic y cuándo no se escribe nada.
	 */
	describe('apuntar el traspaso en el libro', () => {
		function restaurarDesviada() {
			store.portfolioState = { positions: DEVIATED };
			store.taxAwareRebalance = calculateTaxAwareRebalance(
				[{ category: 'core', positions: DEVIATED }],
				[],
				{}
			);
		}

		it('⚠️ si falta algo no escribe, y dice de qué fondo falta', async () => {
			restaurarDesviada();
			store.registrarTraspaso.mockClear();
			const avisos = vi.spyOn(ui, 'addToast').mockImplementation(() => {});
			store.impedimentoParaApuntar.mockReturnValueOnce({ motivo: 'coste', ticker: 'WORLD' });

			const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
			const { container } = render(TaxAwareRebalance);
			await fireEvent.click(container.querySelector('.apuntar-btn')!);

			expect(store.registrarTraspaso).not.toHaveBeenCalled();
			expect(avisos).toHaveBeenCalledWith(expect.stringContaining('coste medio de Vanguard Global Stock'), 'error');
			avisos.mockRestore();
		});

		it('⚠️ apunta el par con el coste y la fecha del libro sembrado, no del que hay', async () => {
			restaurarDesviada();
			store.effectiveHoldings = { WORLD: { shares: 70, avgCost: 100 } };
			store.pricesWithFx = {
				WORLD: { price: 100, currency: 'EUR' },
				BONDS: { price: 100, currency: 'EUR' }
			};
			// El origen está en modo manual: su compra solo existe en el libro ya sembrado.
			store.transactions = [];
			store.libroConSiembra.mockReturnValue([
				{
					id: 'c1', ticker: 'WORLD', type: 'initial_balance',
					// Fecha fija: el coste heredado arrastra su fecha, o sea aritmética de fechas.
					date: Date.UTC(2023, 2, 12), shares: 70, price: 60, currency: 'EUR', fees: 0, fxRate: 1
				}
			]);
			store.registrarTraspaso.mockClear();

			const TaxAwareRebalance = (await import('./TaxAwareRebalance.svelte')).default;
			const { container } = render(TaxAwareRebalance);

			const boton = container.querySelector('.apuntar-btn') as HTMLButtonElement;
			expect(boton).not.toBeNull();

			await fireEvent.click(boton);

			expect(store.registrarTraspaso).toHaveBeenCalledTimes(1);
			const plan = store.registrarTraspaso.mock.calls[0][0];
			expect(plan.origen.ticker).toBe('WORLD');
			expect(plan.destino.ticker).toBe('BONDS');
			expect(plan.sinTributar).toBe(true);
			// El coste y la fecha heredados, que es lo que hace honesta la ficha del destino.
			expect(plan.fechaLoteHeredado).toBe(Date.UTC(2023, 2, 12));
			expect(plan.costeHeredado).toBeCloseTo(600, 6); // 10 de las 70, a 60 €
		});
	});
});
