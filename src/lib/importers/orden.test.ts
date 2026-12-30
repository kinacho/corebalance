import { describe, it, expect } from 'vitest';
import { claveDeGrupo, ordenarOperaciones, toleranciaDe } from './orden';
import type { Transaction, TransactionType } from './types';

const op = (fecha: string, type: TransactionType, shares: number, isin = 'IE00TEST0001'): Transaction => ({
	date: new Date(fecha),
	type,
	isin,
	name: isin,
	shares,
	price: 10,
	currency: 'EUR'
});
const tipos = (ops: Transaction[]) => ordenarOperaciones(ops).map((o) => `${o.type}:${o.shares}`);

describe('ordenarOperaciones', () => {
	it('pone la compra antes que su venta cuando comparten día y el fichero va del más nuevo al más antiguo', () => {
		expect(tipos([op('2025-03-10', 'SELL', 5), op('2025-03-10', 'BUY', 5), op('2025-01-02', 'BUY', 1)])).toEqual([
			'BUY:1',
			'BUY:5',
			'SELL:5'
		]);
	});

	it('un fichero del más nuevo al más antiguo se lee al revés también dentro del mismo día', () => {
		// El coste medio depende: vender antes o después de la segunda compra no da el mismo.
		expect(
			tipos([op('2025-03-10', 'SELL', 5), op('2025-03-10', 'BUY', 7), op('2025-01-02', 'BUY', 9)])
		).toEqual(['BUY:9', 'BUY:7', 'SELL:5']);
	});

	it('una salida que no puede pagar lo que hay espera a las entradas de su mismo instante', () => {
		// Un solo día: no hay forma de saber si el fichero es ascendente o descendente.
		expect(tipos([op('2025-03-10', 'SELL', 5), op('2025-03-10', 'BUY', 5)])).toEqual(['BUY:5', 'SELL:5']);
	});

	it('no adelanta una compra posterior para tapar una venta sin respaldo', () => {
		expect(tipos([op('2025-03-10', 'SELL', 5), op('2025-03-11', 'BUY', 5)])).toEqual(['SELL:5', 'BUY:5']);
	});

	it('si la salida ya tiene de dónde salir, respeta el orden del fichero', () => {
		expect(
			tipos([op('2025-01-02', 'BUY', 9), op('2025-03-10', 'SELL', 5), op('2025-03-10', 'BUY', 7)])
		).toEqual(['BUY:9', 'SELL:5', 'BUY:7']);
	});

	it('las participaciones de otro activo no respaldan una venta', () => {
		const ops = [op('2025-03-10', 'BUY', 5, 'OTRO'), op('2025-03-10', 'SELL', 5), op('2025-03-10', 'BUY', 5)];
		expect(ordenarOperaciones(ops).map((o) => `${o.isin}:${o.type}`)).toEqual([
			'OTRO:BUY',
			'IE00TEST0001:BUY',
			'IE00TEST0001:SELL'
		]);
	});

	it('no toca la lista que recibe', () => {
		const ops = [op('2025-03-10', 'SELL', 5), op('2025-01-10', 'BUY', 5)];
		ordenarOperaciones(ops);
		expect(ops[0].type).toBe('SELL');
	});
});

describe('toleranciaDe', () => {
	it('perdona el redondeo de un fondo y no cuatrocientos euros de bitcoin', () => {
		expect(toleranciaDe(1024.15)).toBe(0.005);
		expect(toleranciaDe(0.01)).toBeCloseTo(1e-6, 12);
		expect(toleranciaDe(0)).toBe(1e-8);
	});
});

describe('claveDeGrupo', () => {
	it('no distingue mayúsculas: el mismo ISIN escrito de dos formas es un activo', () => {
		expect(claveDeGrupo({ isin: 'ie00test0001', name: 'x' })).toBe(claveDeGrupo({ isin: 'IE00TEST0001', name: 'y' }));
	});
});
