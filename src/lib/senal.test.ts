import { describe, it, expect } from 'vitest';
import { calculateLookThrough } from './lookthrough';
import { leerSenal, mismaSenal, parteDeActivos, valorPorFranja } from './senal';
import type { PortfolioPosition } from './types';

const pos = (ticker: string, name: string, totalValue: number, indexKey?: string) =>
	({
		asset: { ticker, name, indexKey, category: 'core', targetWeight: 0, color: '#2563eb' },
		totalValue
	}) as unknown as PortfolioPosition;

const MUNDO = pos('MUNDO', 'iShares Core MSCI World', 6000, 'msci-world');
const EMERGENTES = pos('EMER', 'iShares Core MSCI EM IMI', 3000, 'msci-emerging');
const EEUU = pos('SP', 'iShares Core S&P 500', 1000, 'sp500');
const APPLE = pos('AAPL', 'Apple Inc', 500);
const CARTERA = [MUNDO, EMERGENTES, EEUU, APPLE];

describe('parteDeActivos', () => {
	it('señalando un activo se ilumina ese entero y ninguno más', () => {
		expect(parteDeActivos({ tipo: 'activo', clave: 'EMER' }, CARTERA)).toEqual({
			MUNDO: 0,
			EMER: 1,
			SP: 0,
			AAPL: 0
		});
	});

	// Si no sumaran lo mismo, las barras y el mapa se contradirían en la misma pantalla.
	it.each(['regions', 'sectors'] as const)('lo iluminado suma lo que pinta el mapa · %s', (tipo) => {
		for (const franja of calculateLookThrough(CARTERA)[tipo]) {
			const partes = parteDeActivos({ tipo, clave: franja.key }, CARTERA)!;
			const suma = CARTERA.reduce((s, p) => s + partes[p.asset.ticker] * p.totalValue, 0);
			expect(suma, franja.key).toBeCloseTo(franja.value, 6);
		}
	});

	it('un fondo que ya no está no deja la cartera a oscuras', () => {
		expect(parteDeActivos({ tipo: 'activo', clave: 'VENDIDO' }, CARTERA)).toBeNull();
		expect(parteDeActivos(null, CARTERA)).toBeNull();
	});
});

describe('valorPorFranja', () => {
	it('entre todos los activos ponen cada región entera', () => {
		for (const franja of calculateLookThrough(CARTERA).regions) {
			const suma = CARTERA.reduce(
				(s, p) =>
					s +
					(valorPorFranja({ tipo: 'activo', clave: p.asset.ticker }, CARTERA, 'regions')![
						franja.key
					] ?? 0),
				0
			);
			expect(suma, franja.key).toBeCloseTo(franja.value, 6);
		}
	});

	it('una acción suelta deja el mapa entero a oscuras, que no es lo mismo que no señalar nada', () => {
		expect(valorPorFranja({ tipo: 'activo', clave: 'AAPL' }, CARTERA, 'regions')).toEqual({});
		expect(valorPorFranja(null, CARTERA, 'regions')).toBeNull();
		expect(valorPorFranja({ tipo: 'activo', clave: 'VENDIDO' }, CARTERA, 'regions')).toBeNull();
	});

	it('una región se ilumina en su mapa y no dice nada del de sectores', () => {
		const senal = { tipo: 'regions', clave: 'us' } as const;
		const us = calculateLookThrough(CARTERA).regions.find((f) => f.key === 'us')!;
		expect(valorPorFranja(senal, CARTERA, 'regions')).toEqual({ us: us.value });
		expect(valorPorFranja(senal, CARTERA, 'sectors')).toBeNull();
		expect(valorPorFranja({ tipo: 'regions', clave: 'marte' }, CARTERA, 'regions')).toBeNull();
	});
});

describe('leerSenal', () => {
	it('de un fondo dice dónde tiene más', () => {
		const lectura = leerSenal({ tipo: 'activo', clave: 'EMER' }, CARTERA);
		const mayor = calculateLookThrough([EMERGENTES]).regions[0];
		expect(lectura).toEqual({
			tipo: 'activo',
			nombre: 'iShares Core MSCI EM IMI',
			franja: 'emerging_asia',
			parte: mayor.weight
		});
	});

	it('de una región dice qué fondo pone más, no el más grande de la cartera', () => {
		const asia = leerSenal({ tipo: 'regions', clave: 'emerging_asia' }, CARTERA);
		expect(asia).toMatchObject({ tipo: 'franja', nombre: 'iShares Core MSCI EM IMI' });

		const us = leerSenal({ tipo: 'regions', clave: 'us' }, CARTERA);
		const valor = (p: PortfolioPosition) =>
			calculateLookThrough([p]).regions.find((f) => f.key === 'us')?.value ?? 0;
		expect(us).toMatchObject({ tipo: 'franja', nombre: 'iShares Core MSCI World' });
		expect((us as { parte: number }).parte).toBeCloseTo(
			valor(MUNDO) / (valor(MUNDO) + valor(EMERGENTES) + valor(EEUU)),
			10
		);
	});

	it('de lo que no conoce por dentro lo dice, y de lo que no existe no dice nada', () => {
		expect(leerSenal({ tipo: 'activo', clave: 'AAPL' }, CARTERA)).toEqual({
			tipo: 'sin-interior',
			nombre: 'Apple'
		});
		expect(leerSenal({ tipo: 'activo', clave: 'VENDIDO' }, CARTERA)).toBeNull();
		expect(leerSenal({ tipo: 'regions', clave: 'marte' }, CARTERA)).toBeNull();
		expect(leerSenal(null, CARTERA)).toBeNull();
	});
});

it('mismaSenal distingue un sector de una región con la misma clave', () => {
	expect(mismaSenal({ tipo: 'regions', clave: 'x' }, { tipo: 'regions', clave: 'x' })).toBe(true);
	expect(mismaSenal({ tipo: 'regions', clave: 'x' }, { tipo: 'sectors', clave: 'x' })).toBe(false);
	expect(mismaSenal({ tipo: 'regions', clave: 'x' }, { tipo: 'regions', clave: 'y' })).toBe(false);
	expect(mismaSenal(null, { tipo: 'regions', clave: 'x' })).toBe(false);
});
