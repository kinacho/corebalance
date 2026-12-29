import { describe, it, expect } from 'vitest';
import type { Transaction } from '$lib/types';
import {
	SIN_CAMBIOS,
	baseConPendientes,
	baseDe,
	cambiosDelLibro,
	cambiosQueAplicar,
	decidirCarga,
	fusionarLibro,
	hayCambios,
	leerMeta,
	mismaCartera,
	type MetaSync
} from './sync-merge';

const tx = (id: string, date = 1, extra: Partial<Transaction> = {}): Transaction => ({
	id,
	ticker: 'VWCE',
	type: 'buy',
	date,
	shares: 1,
	price: 100,
	currency: 'EUR',
	fees: 0,
	fxRate: 1,
	...extra
});
const ids = (libro: Transaction[]) => libro.map((t) => t.id);

describe('decidirCarga', () => {
	const marca = (parcial: Partial<MetaSync>): MetaSync => ({
		uid: 'u1',
		rev: 5,
		pendiente: false,
		libro: SIN_CAMBIOS,
		...parcial
	});
	const caso = (parcial: Partial<Parameters<typeof decidirCarga>[0]>) =>
		decidirCarga({
			meta: marca({}),
			uid: 'u1',
			nube: { rev: 5 },
			hayLocal: true,
			iguales: false,
			localMasReciente: false,
			...parcial
		});

	it.each([
		['todo estaba subido: manda la nube', {}, 'nube'],
		['cambios sin subir y la nube no se ha movido: se suben', { meta: marca({ pendiente: true }) }, 'subir'],
		[
			'cambios sin subir y otro dispositivo escribió: la nube, guardando copia',
			{ meta: marca({ pendiente: true }), nube: { rev: 6 } },
			'nube-con-copia'
		],
		[
			'… salvo que las dos digan lo mismo, que no hay nada que guardar',
			{ meta: marca({ pendiente: true }), nube: { rev: 6 }, iguales: true },
			'nube'
		]
	])('misma cuenta · %s', (_n, parcial, esperado) => {
		expect(caso(parcial)).toBe(esperado);
	});

	/** La cartera de prueba de un ordenador nuevo sustituía a la de verdad al iniciar sesión. */
	it('lo hecho sin sesión no pisa la cuenta aunque sea lo más reciente', () => {
		const meta = marca({ uid: null, rev: null });
		expect(caso({ meta, localMasReciente: true })).toBe('nube-con-copia');
		expect(caso({ meta, hayLocal: false })).toBe('nube');
		expect(caso({ meta, iguales: true })).toBe('nube');
	});

	it('lo hecho sin sesión sí estrena una cuenta vacía', () => {
		expect(caso({ meta: marca({ uid: null }), nube: null })).toBe('subir');
		expect(caso({ meta: marca({ uid: null }), nube: null, hayLocal: false })).toBe('nube');
	});

	it('los datos de otra cuenta no se suben nunca, ni siquiera a una cuenta vacía', () => {
		const meta = marca({ uid: 'otra', pendiente: true });
		expect(caso({ meta, localMasReciente: true })).toBe('nube');
		expect(caso({ meta, nube: null })).toBe('vaciar');
	});

	it('sin marca, que es quien viene de una versión anterior, decide la fecha', () => {
		expect(caso({ meta: null, localMasReciente: true })).toBe('subir');
		expect(caso({ meta: null, localMasReciente: false })).toBe('nube');
		expect(caso({ meta: null, nube: null })).toBe('subir');
	});
});

describe('el libro se fusiona por operación', () => {
	it('sin cambios aquí, el libro es exactamente el de la nube', () => {
		expect(ids(fusionarLibro([tx('a')], [tx('a'), tx('vieja')], SIN_CAMBIOS))).toEqual(['a']);
	});

	/** El defecto: el PC guardaba su lista entera y borraba la compra apuntada en el móvil. */
	it('lo que añadió el otro dispositivo sobrevive a un cambio de aquí', () => {
		const base = baseDe([tx('a', 1)]);
		const local = [tx('a', 1), tx('mia', 2)];
		const cambios = cambiosDelLibro(base, local);

		expect(cambios).toEqual({ guardar: ['mia'], borrar: [] });
		expect(ids(fusionarLibro([tx('a', 1), tx('suya', 3)], local, cambios))).toEqual(['a', 'mia', 'suya']);
	});

	it('un borrado de aquí se propaga y no arrastra lo ajeno', () => {
		const base = baseDe([tx('a'), tx('b')]);
		const cambios = cambiosDelLibro(base, [tx('a')]);

		expect(cambios).toEqual({ guardar: [], borrar: ['b'] });
		expect(ids(fusionarLibro([tx('a'), tx('b'), tx('c')], [tx('a')], cambios))).toEqual(['a', 'c']);
	});

	it('una edición de aquí gana a la versión de la nube', () => {
		const editada = tx('a', 1, { shares: 7 });
		const cambios = cambiosDelLibro(baseDe([tx('a')]), [editada]);
		expect(fusionarLibro([tx('a')], [editada], cambios)[0].shares).toBe(7);
	});

	it('sin saber qué se tocó, une y no borra nada', () => {
		expect(ids(fusionarLibro([tx('n', 2)], [tx('l', 1)], null))).toEqual(['l', 'n']);
	});

	it('el orden de las claves no cuenta como cambio', () => {
		const alReves = Object.fromEntries(Object.entries(tx('a')).reverse()) as unknown as Transaction;
		expect(hayCambios(cambiosDelLibro(baseDe([tx('a')]), [alReves]))).toBe(false);
	});

	it('los pendientes de una sesión anterior siguen constando tras recargar', () => {
		const pendientes = { guardar: ['nueva'], borrar: ['fuera'] };
		const libro = [tx('a'), tx('nueva')];
		expect(cambiosDelLibro(baseConPendientes(libro, pendientes), libro)).toEqual(pendientes);
	});
});

describe('cambiosQueAplicar', () => {
	const pendientes = { guardar: ['x'], borrar: [] };
	const marca = (uid: string | null, pendiente = true): MetaSync => ({ uid, rev: 1, pendiente, libro: null });
	const caso = (parcial: Partial<Parameters<typeof cambiosQueAplicar>[0]>) =>
		cambiosQueAplicar({
			meta: marca('u1'),
			uid: 'u1',
			decision: 'nube',
			hayNube: true,
			pendientes,
			enLocal: 1,
			enNube: 1,
			...parcial
		});

	it('misma cuenta: lo que faltaba por subir, y nada si no faltaba nada', () => {
		expect(caso({})).toBe(pendientes);
		expect(caso({ meta: marca('u1', false) })).toEqual(SIN_CAMBIOS);
	});

	it('lo que no es de esta cuenta no se mezcla con su libro', () => {
		expect(caso({ meta: marca(null), decision: 'nube-con-copia' })).toEqual(SIN_CAMBIOS);
		expect(caso({ meta: marca('otra') })).toEqual(SIN_CAMBIOS);
		expect(caso({ meta: marca('otra'), decision: 'vaciar', hayNube: false })).toEqual(SIN_CAMBIOS);
	});

	it('lo que estrena la cuenta entra entero, aunque conste como subido', () => {
		expect(caso({ meta: marca('u1', false), decision: 'subir', hayNube: false })).toBeNull();
	});

	it('sin marca, une sólo si aquí hay operaciones de más', () => {
		expect(caso({ meta: null, enLocal: 2 })).toBeNull();
		expect(caso({ meta: null })).toEqual(SIN_CAMBIOS);
		expect(caso({ meta: null, decision: 'subir' })).toBeNull();
	});
});

describe('leerMeta', () => {
	it('ida y vuelta', () => {
		const m: MetaSync = { uid: 'u1', rev: 3, pendiente: true, libro: { guardar: ['a'], borrar: [] } };
		expect(leerMeta(JSON.stringify(m))).toEqual(m);
	});

	it.each([null, '', 'no es json', '5', 'null', '{}'])('%s no es una marca', (texto) => {
		expect(leerMeta(texto)).toBeNull();
	});

	it('un campo corrupto cae al lado que no borra ni pisa', () => {
		expect(leerMeta('{"uid":5,"rev":"x","pendiente":1,"libro":{"borrar":[1,"a"]}}')).toEqual({
			uid: null,
			rev: null,
			pendiente: false,
			libro: { guardar: [], borrar: ['a'] }
		});
	});
});

describe('mismaCartera', () => {
	const cartera = (contribution: number) => ({
		holdings: { A: { shares: 1, avgCost: 2, useLedger: false } },
		contribution,
		coreAssets: [],
		satelliteAssets: [],
		stockAssets: []
	});

	it('compara contenido, no orden de claves ni huecos sin valor', () => {
		const otra = { ...cartera(1), holdings: { A: { useLedger: false, avgCost: 2, shares: 1, totalCostBase: undefined } } };
		expect(mismaCartera(cartera(1), otra)).toBe(true);
		expect(mismaCartera(cartera(1), cartera(2))).toBe(false);
	});
});
