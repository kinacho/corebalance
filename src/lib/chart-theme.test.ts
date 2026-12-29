import { describe, it, expect, vi } from 'vitest';
import { reaplicarCromo, chartAxisInk, chartGrid } from './chart-theme';

/**
 * Chart.js devuelve en `chart.options` las opciones **ya resueltas**: leer ahí un color que
 * es una función da el color, no la función. Lo escrito a mano se ve en `chart.config`.
 */
const grafico = (rejilla: unknown) => {
	const resuelta = { ticks: { color: 'viejo' }, grid: { color: 'viejo' } };
	return {
		config: { options: { scales: { y: { grid: { color: rejilla } } } } },
		options: { scales: { y: resuelta } },
		update: vi.fn(),
		resuelta
	};
};

describe('reaplicarCromo', () => {
	it('repinta los colores fijos de los ejes', () => {
		const g = grafico('rgba(255, 255, 255, 0.05)');
		reaplicarCromo(g);
		expect(g.resuelta.grid.color).toBe(chartGrid());
		expect(g.resuelta.ticks.color).toBe(chartAxisInk());
		expect(g.update).toHaveBeenCalledWith('none');
	});

	it('⚠️ no pisa una rejilla que se calcula: borraba la línea del cero al cambiar de tema', () => {
		const g = grafico(() => chartGrid());
		reaplicarCromo(g);
		expect(g.resuelta.grid.color).toBe('viejo');
		expect(g.resuelta.ticks.color).toBe(chartAxisInk());
	});

	it('un gráfico sin escalas, como el donut, no falla', () => {
		const update = vi.fn();
		expect(() => reaplicarCromo({ options: {}, update })).not.toThrow();
		expect(update).toHaveBeenCalled();
	});
});
