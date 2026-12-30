import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { loadLocale } from '$lib/i18n/i18n-util.sync';
import { setLocale } from '$lib/i18n/i18n-svelte';
import type { RebalanceResult } from '$lib/types';
import RebalancePanel from './RebalancePanel.svelte';

loadLocale('es');
setLocale('es');

vi.mock('$lib/stores/portfolio.svelte', () => ({ portfolio: { portfolioState: { positions: [] } } }));

const reparto = (...filas: [objetivo: number, importe: number][]): RebalanceResult => ({
	allocations: filas.map(([targetWeight, amountToInvest], i) => ({
		asset: { ticker: `F${i}`, name: `Fondo ${i}`, isin: '', targetWeight, color: '#000', icon: '', ter: 0, category: 'core' },
		amountToInvest,
		sharesToBuy: 1,
		resultingWeight: targetWeight
	})),
	totalContribution: 500,
	newTotalCapital: 1500
});
const panel = (result: RebalanceResult) =>
	render(RebalancePanel, { props: { contribution: 500, result, onContributionChange: () => {}, abierto: true, onAlternar: () => {} } })
		.container;

describe('RebalancePanel', () => {
	it('⚠️ sin objetivos pide ponerlos, en vez de recomendar 0,00 € con un ✓', async () => {
		const c = panel(reparto([0, 0], [0, 0]));
		expect(c.querySelector('.alloc-row')).toBeNull();
		expect(c.textContent).not.toContain('✓');

		const abierto = vi.fn();
		window.addEventListener('tour-step', (e) => abierto((e as CustomEvent).detail.target), { once: true });
		await fireEvent.click(c.querySelector('.btn-objetivos')!);
		expect(abierto).toHaveBeenCalledWith('manage');
	});

	it('el ✓ es de quien está en su objetivo, no de quien no lo tiene', () => {
		const filas = [...panel(reparto([1, 500], [0, 0])).querySelectorAll('.convergence-info')];
		expect(filas.map((f) => f.textContent!.includes('✓'))).toEqual([false, false]);
		expect(panel(reparto([0.0001, 500])).querySelector('.perfect')).not.toBeNull();
	});

	it('dice lo que se ha quedado sin repartir', () => {
		expect(panel(reparto([0.8, 400])).textContent).toContain('Quedan 100,00');
		expect(panel(reparto([1, 500])).textContent).not.toContain('sin repartir');
	});
});
