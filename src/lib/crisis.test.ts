import { describe, expect, it } from 'vitest';
import { horizonteDelGrafico, mesesHastaRecuperar, valorTrasCaida } from './crisis';

const base = { capital: 10_000, caida: 40, aportacion: 300, rentabilidad: 7 };

/** El mismo cálculo mes a mes, que es lo que cualquiera haría en una hoja. */
function aMano(s: typeof base): number {
	let valor = s.capital * (1 - s.caida / 100);
	let meses = 0;
	while (valor < s.capital) {
		valor = valor * Math.pow(1 + s.rentabilidad / 100, 1 / 12) + s.aportacion;
		meses++;
	}
	return meses;
}

describe('mesesHastaRecuperar', () => {
	it.each([
		{ ...base },
		{ ...base, aportacion: 50 },
		{ ...base, aportacion: 0 },
		{ ...base, aportacion: 75, rentabilidad: 1 },
		{ ...base, aportacion: 50, rentabilidad: 0 },
		{ ...base, caida: 90, aportacion: 0 }
	])('coincide con la cuenta mes a mes: $aportacion € al $rentabilidad %, caída $caida %', (s) => {
		expect(mesesHastaRecuperar(s)).toBe(aMano(s));
	});

	it('⚠️ una aportación pequeña tarda más, no «nunca»', () => {
		const grande = mesesHastaRecuperar({ ...base, capital: 98_000, rentabilidad: 0, aportacion: 500 });
		const chica = mesesHastaRecuperar({ ...base, capital: 98_000, rentabilidad: 0, aportacion: 50 });
		expect(grande).toBe(79);
		expect(chica).toBe(784);
	});

	it('solo es nunca cuando de verdad no vuelve', () => {
		expect(mesesHastaRecuperar({ ...base, aportacion: 0, rentabilidad: 0 })).toBeNull();
		expect(mesesHastaRecuperar({ ...base, caida: 100, aportacion: 0 })).toBeNull();
	});

	it('sin caída o sin capital no hay nada que recuperar', () => {
		expect(mesesHastaRecuperar({ ...base, caida: 0 })).toBe(0);
		expect(mesesHastaRecuperar({ ...base, capital: 0 })).toBe(0);
	});

	it('el mes que da es el primero en que el valor llega', () => {
		const meses = mesesHastaRecuperar(base)!;
		expect(valorTrasCaida(base, meses)).toBeGreaterThanOrEqual(base.capital);
		expect(valorTrasCaida(base, meses - 1)).toBeLessThan(base.capital);
	});

	it('un resultado exacto no suma un mes por el redondeo', () => {
		expect(mesesHastaRecuperar({ capital: 1000, caida: 30, aportacion: 0.1, rentabilidad: 0 })).toBe(3000);
	});
});

it('el gráfico cambia de escala a saltos, y lo que no vuelve se ve en treinta años', () => {
	expect(horizonteDelGrafico([42, 91])).toBe(120);
	expect(horizonteDelGrafico([12, 60])).toBe(60);
	expect(horizonteDelGrafico([5, 9])).toBe(12);
	expect(horizonteDelGrafico([42, null])).toBe(360);
	expect(horizonteDelGrafico([784, 91])).toBe(360);
});
