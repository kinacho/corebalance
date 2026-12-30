import { describe, it, expect } from 'vitest';
import { aportadoEnElMes, filaAMedias, filaCompleta, operacionesDeAportacion, precioSospechoso } from './aportacion-libro';
import type { Transaction, TransactionType } from './types';

const fila = (importe: number, participaciones: number, ticker = 'A') => ({ ticker, importe, participaciones });

describe('qué filas se apuntan', () => {
	it.each([
		[100, 10, true, false],
		[0, 0, false, false],
		[100, 0, false, true],
		[0, 10, false, true],
		[-5, 10, false, true],
		[NaN, NaN, false, false]
	])('%s € y %s participaciones', (importe, participaciones, completa, aMedias) => {
		expect(filaCompleta(fila(importe, participaciones))).toBe(completa);
		expect(filaAMedias(fila(importe, participaciones))).toBe(aMedias);
	});
});

describe('el precio que sale de la fila', () => {
	it('⚠️ una coma mal puesta se nota: diez veces más participaciones', () => {
		expect(precioSospechoso(fila(500, 50), 10)).toBeNull();
		expect(precioSospechoso(fila(500, 500), 10)).toBe(1);
		expect(precioSospechoso(fila(5000, 50), 10)).toBe(100);
	});

	it('lo que baila el valor liquidativo en unos días no es sospechoso', () => {
		expect(precioSospechoso(fila(114, 10), 10)).toBeNull();
		expect(precioSospechoso(fila(116, 10), 10)).toBe(11.6);
	});

	it('sin precio de hoy o sin fila no hay con qué comparar', () => {
		expect(precioSospechoso(fila(500, 500), 0)).toBeNull();
		expect(precioSospechoso(fila(500, 0), 10)).toBeNull();
	});
});

describe('las operaciones', () => {
	const FECHA = new Date(2026, 11, 5).getTime();
	let n = 0;
	const contexto = {
		fecha: FECHA,
		divisaDe: (t: string) => (t === 'USA' ? { currency: 'USD', fxRate: 0.8 } : { currency: 'EUR', fxRate: 1 }),
		nuevoId: () => `id-${++n}`
	};

	it('cada compra cuesta exactamente lo que se ha puesto, en euros y en su divisa', () => {
		const [a, usa, ...resto] = operacionesDeAportacion([fila(333.33, 7.123), fila(400, 5, 'USA'), fila(0, 0, 'C')], contexto);
		expect(resto).toEqual([]);
		expect(a).toMatchObject({ ticker: 'A', type: 'buy', date: FECHA, shares: 7.123, currency: 'EUR', fees: 0 });
		expect(a.shares * a.price * a.fxRate).toBeCloseTo(333.33, 8);
		expect(usa).toMatchObject({ price: 100, currency: 'USD', fxRate: 0.8 });
		expect(a.id).not.toBe(usa.id);
	});

	it('⚠️ no lleva campos sin valor: uno solo tumbaba la subida entera a la nube', () => {
		const [a] = operacionesDeAportacion([fila(100, 10)], contexto);
		expect(Object.values(a)).not.toContain(undefined);
	});
});

describe('lo aportado este mes', () => {
	const op = (type: TransactionType, date: Date, ticker = 'A', extra: Partial<Transaction> = {}): Transaction => ({
		id: 'x', ticker, type, date: date.getTime(), shares: 10, price: 10, currency: 'EUR', fees: 0, fxRate: 1, ...extra
	});
	const AHORA = new Date(2026, 11, 30, 12).getTime();
	const suma = (...ops: Transaction[]) => aportadoEnElMes(ops, ['A'], AHORA);

	it('cuenta del día uno al último, y ni un día más', () => {
		expect(suma(op('buy', new Date(2026, 11, 1)))).toBe(100);
		expect(suma(op('buy', new Date(2026, 11, 31, 23, 59)))).toBe(100);
		expect(suma(op('buy', new Date(2026, 10, 30, 23, 59)))).toBe(0);
		expect(suma(op('buy', new Date(2027, 0, 1)))).toBe(0);
		expect(suma(op('buy', new Date(2025, 11, 15)))).toBe(0);
	});

	it('⚠️ un traspaso, un saldo inicial o un dividendo no son dinero nuevo', () => {
		const dia = new Date(2026, 11, 10);
		expect(suma(op('transfer_in', dia), op('initial_balance', dia), op('dividend', dia), op('sell', dia))).toBe(0);
	});

	it('solo lo que recibe la aportación, en euros y con su comisión', () => {
		const dia = new Date(2026, 11, 10);
		expect(suma(op('buy', dia, 'OTRO'))).toBe(0);
		expect(suma(op('buy', dia, 'A', { fxRate: 0.8, fees: 5 }))).toBe(84);
		expect(suma(op('buy', dia, 'A', { fxRate: 0 }))).toBe(100);
	});
});
