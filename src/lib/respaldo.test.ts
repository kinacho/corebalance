import { describe, it, expect } from 'vitest';
import { leerRespaldo } from './respaldo';

const activo = { ticker: 'VWCE', name: 'Vanguard', isin: '', targetWeight: 1, color: '#fff', icon: '📈', ter: 0, category: 'core' };
const compra = { id: 't1', ticker: 'VWCE', type: 'buy', date: 1, shares: 2, price: 100, currency: 'EUR', fees: 0, fxRate: 1 };
const ajuste = { id: 'e1', ticker: 'VWCE', date: 1, sharesBefore: 0, sharesAfter: 2, reason: 'purchase', createdAt: 1 };
const usuario = {
	holdings: { VWCE: { shares: 2, avgCost: 100, useLedger: true } },
	contribution: 300,
	coreAssets: [activo],
	satelliteAssets: [],
	stockAssets: []
};

const FORMATOS: [string, Record<string, unknown>][] = [
	['el actual', { v: 1, assets: { coreAssets: [activo], satelliteAssets: [], stockAssets: [] }, holdings: usuario.holdings, contribution: 300, transactions: [compra], holdingEdits: [ajuste], history: [{ date: '2026-08-01', value: 200 }] }],
	['el que escribía «Exportar JSON» en el menú', { ...usuario, transactions: [compra], isPrivate: false, exportedAt: '2026-08-01T00:00:00.000Z' }],
	['el que escribía «Sincronización»', { userData: [{ id: 'u1', ...usuario }], transactions: [{ userId: 'u1', items: [compra] }], holdingEdits: [{ userId: 'u1', items: [ajuste] }], history: [{ id: 'u1', points: [{ date: '2026-08-01', value: 200 }] }] }]
];

describe('leerRespaldo', () => {
	it.each(FORMATOS)('lee %s', (_nombre, datos) => {
		const r = leerRespaldo(datos)!;
		expect(r.assets.coreAssets[0].ticker).toBe('VWCE');
		expect(r.holdings.VWCE.shares).toBe(2);
		expect(r.contribution).toBe(300);
		expect(r.transactions).toEqual([compra]);
	});

	it('el historial y los ajustes viajan en los formatos que los llevan', () => {
		for (const i of [0, 2]) {
			const r = leerRespaldo(FORMATOS[i][1])!;
			expect(r.history).toEqual([{ date: '2026-08-01', value: 200 }]);
			expect(r.holdingEdits).toEqual([ajuste]);
		}
		expect(leerRespaldo(FORMATOS[1][1])!.history).toBeUndefined();
	});

	it('una cuenta sin operaciones es un respaldo válido', () => {
		expect(leerRespaldo({ userData: [{ id: 'u1', ...usuario }], transactions: [], history: [] })?.transactions).toEqual([]);
	});

	it.each([
		['nada', null],
		['texto', 'hola'],
		['un objeto vacío', {}],
		['sólo historial, que no trae cartera', { history: [{ id: 'u1', points: [] }] }],
		['una operación sin fecha', { ...usuario, transactions: [{ ...compra, date: undefined }] }],
		['una versión futura', { ...FORMATOS[0][1], v: 99 }]
	])('rechaza %s', (_nombre, datos) => {
		expect(leerRespaldo(datos)).toBeNull();
	});
});
