import { describe, it, expect } from 'vitest';
import { fusionarConLibro } from './fusion';
import type { Transaction, TransactionType } from '$lib/types';

/**
 * Juntar el extracto con lo que ya hay. Lo que está en juego es cuántas participaciones tienes: una
 * operación contada dos veces no da error en ninguna parte, dobla la cartera.
 */

let n = 0;
const tx = (fecha: string, type: TransactionType, shares: number, price = 10, extra: Partial<Transaction> = {}): Transaction => ({
	id: `t${++n}`,
	ticker: 'ACME.F',
	type,
	date: new Date(fecha).getTime(),
	shares,
	price,
	currency: 'EUR',
	fees: 0,
	fxRate: 1,
	...extra
});
/** Lo mismo que otra, recién salida del fichero: otro identificador. */
const copia = (t: Transaction, extra: Partial<Transaction> = {}) => ({ ...t, id: `t${++n}`, ...extra });
const neto = (ops: Transaction[]) =>
	ops.reduce((s, t) => s + (t.type === 'sell' || t.type === 'transfer_out' ? -t.shares : t.shares), 0);

describe('fusionarConLibro', () => {
	it('subir dos veces el mismo extracto deja el libro como estaba', () => {
		const libro = [tx('2025-01-10', 'buy', 10), tx('2025-02-10', 'buy', 10)];
		const f = fusionarConLibro(libro, libro.map((t) => copia(t)));

		expect(f.operaciones).toEqual(libro);
		expect(f).toMatchObject({ nuevas: 0, repetidas: 0, corregidas: 0, soloEnElLibro: 0 });
	});

	it('añade solo lo nuevo, y conserva lo que el fichero no trae', () => {
		const vieja = tx('2023-01-10', 'buy', 3);
		const comun = tx('2025-01-10', 'buy', 10);
		const f = fusionarConLibro([vieja, comun], [copia(comun), tx('2025-02-10', 'buy', 7)]);

		expect(neto(f.operaciones)).toBe(20);
		expect(f).toMatchObject({ nuevas: 1, soloEnElLibro: 1 });
	});

	it('cura un libro que ya estaba doblado', () => {
		const a = tx('2025-01-10', 'buy', 10);
		const f = fusionarConLibro([a, copia(a)], [copia(a)]);

		expect(neto(f.operaciones)).toBe(10);
		expect(f.repetidas).toBe(1);
	});

	it('dos compras idénticas el mismo día son dos si el fichero trae dos', () => {
		const a = tx('2025-01-10', 'buy', 10);
		const f = fusionarConLibro([a], [copia(a), copia(a)]);

		expect(neto(f.operaciones)).toBe(20);
		expect(f).toMatchObject({ nuevas: 1, repetidas: 0 });
	});

	it('no pierde las comisiones ni las notas añadidas a mano', () => {
		const a = tx('2025-01-10', 'buy', 10, 10, { fees: 2.5, notes: 'la primera' });
		expect(fusionarConLibro([a], [copia(a, { fees: 0, notes: undefined })]).operaciones).toEqual([a]);
	});

	it('reconoce la misma orden contada por otro export, con la fecha de liquidación y el precio final', () => {
		const orden = tx('2025-01-10', 'buy', 58.5437, 10.95);
		const f = fusionarConLibro([orden], [tx('2025-01-14', 'buy', 58.5437, 11.02)]);

		expect(f.operaciones).toHaveLength(1);
		expect(f.nuevas).toBe(0);
	});

	it('pero dos aportaciones periódicas del mismo importe y distinto mes son dos', () => {
		const f = fusionarConLibro([tx('2025-01-10', 'buy', 10, 100)], [tx('2025-02-10', 'buy', 10, 100)]);
		expect(f.nuevas).toBe(1);
	});

	it('corrige una salida que se apuntó como compra', () => {
		const mal = tx('2025-08-19', 'buy', 58.5437, 10.95);
		const f = fusionarConLibro([tx('2025-01-10', 'buy', 100), mal], [copia(mal, { type: 'sell' })]);

		expect(neto(f.operaciones)).toBeCloseTo(41.4563, 6);
		expect(f.corregidas).toBe(1);
	});

	it('comprar y vender diez acciones la misma semana no es una corrección', () => {
		const f = fusionarConLibro([tx('2025-03-03', 'buy', 10, 50)], [tx('2025-03-06', 'sell', 10, 50.5)]);

		expect(neto(f.operaciones)).toBe(0);
		expect(f).toMatchObject({ nuevas: 1, corregidas: 0 });
	});

	it('lo que el libro ya sabe que es un traspaso no lo degrada un fichero que no lo dice', () => {
		const entrada = tx('2025-08-24', 'transfer_in', 55, 12.9, { transferId: 'par', carriedCostBase: 600 });
		const f = fusionarConLibro([entrada], [copia(entrada, { type: 'buy', transferId: undefined, carriedCostBase: undefined })]);

		expect(f.operaciones).toEqual([entrada]);
	});

	it('y al revés, convierte en traspaso lo que se había apuntado como compra', () => {
		const compra = tx('2025-08-24', 'buy', 55, 12.9, { fees: 1 });
		const f = fusionarConLibro(
			[compra],
			[copia(compra, { type: 'transfer_in', transferId: 'par', carriedCostBase: 600, fees: 0 })]
		);

		expect(f.operaciones).toEqual([{ ...compra, type: 'transfer_in', transferId: 'par', carriedCostBase: 600 }]);
	});

	it('un traspaso ya apuntado conserva su identificador y su coste, y dice cuál es el previo', () => {
		const entrada = tx('2025-08-24', 'transfer_in', 55, 12.9, { transferId: 'viejo', carriedCostBase: 600 });
		const f = fusionarConLibro([entrada], [copia(entrada, { transferId: 'nuevo', carriedCostBase: undefined })]);

		expect(f.operaciones[0].carriedCostBase).toBe(600);
		expect(f.traspasosPrevios.get('nuevo')).toBe('viejo');
	});

	it('nunca escribe un campo a undefined: Firestore rechazaría la cartera entera', () => {
		const compra = tx('2025-08-24', 'buy', 55, 12.9);
		const f = fusionarConLibro([compra], [copia(compra, { type: 'transfer_in', transferId: 'par' })]);
		for (const t of f.operaciones) expect(Object.values(t)).not.toContain(undefined);
	});

	it('los dividendos y los saldos no se confunden con operaciones del fichero', () => {
		const dividendo = tx('2025-01-10', 'dividend', 10, 10);
		const f = fusionarConLibro([dividendo], [tx('2025-01-10', 'buy', 10, 10)]);

		expect(f.operaciones).toHaveLength(2);
		expect(f.nuevas).toBe(1);
	});

	describe('con un saldo inicial', () => {
		it('lo quita cuando el fichero trae la historia que resumía', () => {
			const f = fusionarConLibro(
				[tx('2025-06-01', 'initial_balance', 20)],
				[tx('2025-01-10', 'buy', 12), tx('2025-02-10', 'buy', 8), tx('2025-07-10', 'buy', 5)]
			);
			expect(neto(f.operaciones)).toBe(25);
			expect(f.operaciones.some((t) => t.type === 'initial_balance')).toBe(false);
		});

		it('lo conserva cuando el fichero no llega tan atrás, sin contar dos veces lo de dentro', () => {
			const f = fusionarConLibro(
				[tx('2025-06-01', 'initial_balance', 20)],
				[tx('2025-05-10', 'buy', 3), tx('2025-07-10', 'buy', 5)]
			);
			expect(neto(f.operaciones)).toBe(25);
			expect(f.nuevas).toBe(1);
		});

		it('no lo toca si el fichero solo trae lo posterior', () => {
			const f = fusionarConLibro([tx('2025-06-01', 'initial_balance', 20)], [tx('2025-07-10', 'buy', 5)]);
			expect(neto(f.operaciones)).toBe(25);
		});
	});
});
