import { describe, it, expect } from 'vitest';
import { explicarDescuadre } from './cuadrar';
import type { Transaction, TransactionType } from './types';

let n = 0;
const op = (type: TransactionType, shares: number, dia: number, mes = 0): Transaction => ({
	id: `t${n++}`, ticker: 'X', type, date: Date.UTC(2026, mes, dia), shares, price: 10, currency: 'EUR', fees: 0, fxRate: 1
});

describe('cuadrar con el banco', () => {
	it('⚠️ el caso real: una salida apuntada como compra deja justo el doble de más', () => {
		const libro = [op('buy', 1082.69, 3), op('buy', 58.54, 19, 7), op('buy', 20, 2, 3)];
		expect(explicarDescuadre(libro, 1161.23, '1044,15')).toEqual({
			tipo: 'al-reves', diferencia: expect.closeTo(117.08, 6), operacion: libro[1]
		});
	});

	it('y al contrario: una compra apuntada como venta deja el doble de menos', () => {
		const libro = [op('buy', 100, 3), op('sell', 7.5, 5)];
		expect(explicarDescuadre(libro, 92.5, '107,5')).toMatchObject({ tipo: 'al-reves', operacion: libro[1] });
	});

	it('la misma compra dos veces', () => {
		const libro = [op('buy', 30, 1), op('buy', 12.345, 10), op('buy', 12.345, 14)];
		expect(explicarDescuadre(libro, 54.69, '42,345')).toMatchObject({ tipo: 'repetida', operacion: libro[2] });
	});

	it('dos aportaciones iguales en meses distintos no son la misma', () => {
		const libro = [op('buy', 30, 1), op('buy', 12.345, 10, 1), op('buy', 12.345, 10, 2)];
		expect(explicarDescuadre(libro, 54.69, '42,345')).toMatchObject({ tipo: 'de-mas', operacion: libro[2] });
	});

	it('una venta que el banco no tiene', () => {
		const libro = [op('buy', 50, 1), op('sell', 8, 9)];
		expect(explicarDescuadre(libro, 42, '50')).toMatchObject({ tipo: 'de-mas', operacion: libro[1] });
	});

	it('si nada lo explica, dice hacia dónde falta', () => {
		const libro = [op('buy', 50, 1)];
		expect(explicarDescuadre(libro, 50, '53,2')).toEqual({ tipo: 'falta-entrada', diferencia: expect.closeTo(3.2, 9) });
		expect(explicarDescuadre(libro, 50, '46,8')).toEqual({ tipo: 'falta-salida', diferencia: expect.closeTo(3.2, 9) });
	});

	it('un saldo inicial no puede estar del revés', () => {
		expect(explicarDescuadre([op('initial_balance', 10, 1), op('buy', 30, 2)], 40, '20')).toMatchObject({ tipo: 'falta-salida' });
	});

	it('los dividendos no cuentan: no mueven participaciones', () => {
		expect(explicarDescuadre([op('buy', 50, 1), op('dividend', 3, 2)], 50, '47')).toMatchObject({ tipo: 'falta-salida' });
	});

	it('las entradas y salidas por traspaso sí', () => {
		expect(explicarDescuadre([op('buy', 50, 1), op('transfer_in', 4, 2)], 54, '50')).toMatchObject({ tipo: 'de-mas' });
		expect(explicarDescuadre([op('buy', 50, 1), op('transfer_out', 4, 2)], 46, '50')).toMatchObject({ tipo: 'de-mas' });
	});
});

describe('cuándo cuadra', () => {
	it('perdona la última cifra que enseña el banco, redondee o corte', () => {
		for (const tecleado of ['41,51', '41,52', '41.515', ' 41,5149 ']) {
			expect(explicarDescuadre([], 41.5149, tecleado), tecleado).toEqual({ tipo: 'cuadra' });
		}
	});

	it('⚠️ y nada más: una acción de diferencia es una acción', () => {
		expect(explicarDescuadre([], 11, '10')).toMatchObject({ tipo: 'falta-salida', diferencia: 1 });
		expect(explicarDescuadre([], 41.5149, '41,48')).toMatchObject({ tipo: 'falta-salida' });
	});

	it('sin nada tecleado no hay veredicto', () => {
		for (const t of ['', '  ', 'abc', '-3']) expect(explicarDescuadre([], 5, t), t).toBeNull();
	});
});
