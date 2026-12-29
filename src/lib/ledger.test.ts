import { describe, it, expect } from 'vitest';
import { participacionesQueFaltan } from './ledger';
import type { Transaction, TransactionType } from './types';

/** La contabilidad del libro se prueba a través del store, en `stores/ledgerHoldings.test.ts`. */
const op = (type: TransactionType, shares: number, dia: number): Transaction => ({
	id: `${type}-${dia}-${shares}`,
	ticker: 'FONDO',
	type,
	date: Date.UTC(2026, 0, dia),
	shares,
	price: 10,
	currency: 'EUR',
	fees: 0,
	fxRate: 1
});

describe('participacionesQueFaltan', () => {
	it.each<[string, Transaction[], number]>([
		['un libro vacío', [], 0],
		['vender lo que hay', [op('buy', 10, 1), op('sell', 10, 2)], 0],
		['vender de más', [op('buy', 10, 1), op('sell', 12.5, 2)], 2.5],
		['vender antes de comprar, aunque al final cuadre', [op('buy', 10, 5), op('sell', 4, 2)], 4],
		['un saldo inicial cuenta como entrada', [op('initial_balance', 5, 1), op('sell', 5, 2)], 0],
		['las dos patas de un traspaso', [op('transfer_in', 5, 1), op('transfer_out', 8, 2)], 3],
		['el alias antiguo es una entrada', [op('transfer', 5, 1), op('sell', 5, 2)], 0],
		['un dividendo no mueve participaciones', [op('buy', 5, 1), op('dividend', 5, 2), op('sell', 6, 3)], 1],
		['dos ventas en descubierto se suman', [op('sell', 3, 1), op('buy', 1, 2), op('sell', 3, 3)], 5],
		['el ruido de coma flotante no es una falta', [op('buy', 0.3, 1), op('sell', 0.1 + 0.2, 2)], 0]
	])('%s', (_, operaciones, faltan) => {
		expect(participacionesQueFaltan(operaciones)).toBe(faltan);
	});
});
