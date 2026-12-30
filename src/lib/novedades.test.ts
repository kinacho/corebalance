import { describe, it, expect } from 'vitest';
import { DESTACADA, VERSIONES, numeroDe, tocaContarNovedades } from './novedades';
import es from './i18n/es';

const numero = numeroDe(DESTACADA);

describe('a quién se le cuentan las novedades', () => {
	it('a quien ya usaba la app y no las ha visto', () => {
		expect(tocaContarNovedades(null, true)).toBe(true);
		expect(tocaContarNovedades('1.9.0', true)).toBe(true);
	});

	it('⚠️ no a quien entra por primera vez', () => {
		expect(tocaContarNovedades(null, false)).toBe(false);
	});

	it('una sola vez, y no vuelven con una versión de arreglos', () => {
		const [mayor, menor] = numero.split('.');
		expect(tocaContarNovedades(numero, true)).toBe(false);
		expect(tocaContarNovedades(`${mayor}.${menor}.9`, true)).toBe(false);
		expect(tocaContarNovedades(`${Number(mayor) + 1}.0.0`, true)).toBe(false);
	});

	it('la 1.9 va antes que la 1.26: se comparan números y no letras', () => {
		expect(numero.localeCompare('1.9.0')).toBeLessThan(0);
		expect(tocaContarNovedades('1.9.0', true)).toBe(true);
	});
});

it('⚠️ si la última versión con cosas nuevas no es la destacada, falta decidir qué se cuenta', () => {
	// Las de arreglos (x.y.1, x.y.2…) no obligan a nada.
	expect(DESTACADA).toBe(VERSIONES.find((v) => v.endsWith('_0')));
});

it('son tres cosas como mucho: es un aviso, no el historial', () => {
	expect(es.novedades.puntos.length).toBeLessThanOrEqual(3);
});
