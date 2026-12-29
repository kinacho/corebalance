import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Transaction } from '$lib/types';

/**
 * Qué hace `FirebaseStorage` cuando Firestore dice que no.
 *
 * ⚠️ **La distinción que se fija aquí es «no hay» frente a «no lo sé».** El store
 * sube la copia de este navegador a una cuenta vacía y vacía su libro si el de la
 * nube lo está, así que un fallo de lectura disfrazado de vacío acaba escribiendo
 * encima de lo bueno. El fallo original —las reglas
 * sin cubrir `user_transactions/{uid}/items`— duró meses precisamente porque no se
 * parecía a un error en ningún sitio.
 *
 * Se mockea `firebase/firestore` en lugar de hablar con un emulador: lo que se
 * prueba es la decisión del `catch`, no Firestore.
 */

const stub = vi.hoisted(() => {
	/**
	 * ⚠️ **El `set` de mentira valida como el de verdad.** Firestore recorre el
	 * documento entero antes de mandarlo y lanza `Unsupported field value: undefined`
	 * por una sola clave sin valor, en cualquier nivel: no se guarda «casi todo», no se
	 * guarda **nada**. Un doble que aceptase cualquier cosa dejaría pasar el defecto que
	 * estos tests fijan, que es precisamente el que estuvo vivo en producción.
	 */
	const tieneIndefinido = (v: unknown): boolean => {
		if (v === undefined) return true;
		if (Array.isArray(v)) return v.some(tieneIndefinido);
		if (v !== null && typeof v === 'object') return Object.values(v).some(tieneIndefinido);
		return false;
	};
	return {
		getDocs: vi.fn(),
		getDoc: vi.fn(),
		txGet: vi.fn(),
		txDelete: vi.fn(),
		onSnapshot: vi.fn(),
		batchSet: vi.fn(),
		reauth: vi.fn(),
		setDoc: vi.fn(async () => {}),
		orden: [] as string[],
		txSet: vi.fn((ref: { path: string }, datos: unknown, _opciones?: unknown) => {
			if (tieneIndefinido(datos)) {
				throw new Error(
					`Function Transaction.set() called with invalid data. Unsupported field value: undefined (found in document ${ref.path})`
				);
			}
		})
	};
});

vi.mock('$lib/firebase', () => ({
	auth: { currentUser: { uid: 'u1' } },
	db: {},
	googleProvider: null
}));

vi.mock('firebase/auth', () => ({
	onAuthStateChanged: vi.fn(),
	signInWithPopup: vi.fn(),
	signOut: vi.fn(),
	reauthenticateWithPopup: stub.reauth,
	deleteUser: vi.fn(async () => {
		stub.orden.push('borrar cuenta');
	})
}));

vi.mock('firebase/firestore', () => ({
	doc: (...segmentos: unknown[]) => ({ path: segmentos.slice(1).join('/') }),
	collection: (...segmentos: unknown[]) => ({ path: segmentos.slice(1).join('/') }),
	query: (ref: unknown) => ref,
	orderBy: () => ({}),
	getDocsFromServer: stub.getDocs,
	getDocFromServer: stub.getDoc,
	setDoc: stub.setDoc,
	updateDoc: vi.fn(async () => {}),
	deleteDoc: vi.fn(async (ref: { path: string }) => {
		stub.orden.push(`borrar ${ref.path}`);
	}),
	deleteField: () => ({}),
	writeBatch: () => ({ set: stub.batchSet, delete: vi.fn(), commit: vi.fn(async () => {}) }),
	/*
	 * ⚠️ El doble de la transacción **ejecuta el cuerpo de verdad** en vez de saltárselo.
	 * Lo que se prueba es la decisión de dentro —comparar la revisión y rechazar—, así
	 * que un doble que devolviera un valor fijo no probaría absolutamente nada.
	 */
	runTransaction: async (_db: unknown, cuerpo: (tx: unknown) => Promise<unknown>) =>
		cuerpo({ get: stub.txGet, set: stub.txSet, delete: stub.txDelete }),
	onSnapshot: stub.onSnapshot
}));

import { FirebaseStorage, sinIndefinidos } from './FirebaseStorage';
import { ConflictoDeSincronizacion } from './types';

/** Lo que lanza Firestore cuando la regla no cubre la ruta. */
function denegado(): Error {
	return Object.assign(new Error('Missing or insufficient permissions.'), {
		code: 'permission-denied'
	});
}

/** Una operación con un opcional sin valor, como las que manda el store. */
const op = (id: string) =>
	({ id, ticker: 'ASTS', type: 'buy', date: 1, shares: 1, price: 2, currency: 'EUR', fees: 0, fxRate: 1, notes: undefined }) as Transaction;

/** Un `QuerySnapshot` vacío, que es el «de verdad no hay nada». */
const vacio = { empty: true, forEach: () => {} };

describe('FirebaseStorage · lectura del libro de movimientos', () => {
	const storage = new FirebaseStorage();

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	it('devuelve null cuando Firestore deniega el permiso', async () => {
		stub.getDocs.mockRejectedValue(denegado());

		expect(await storage.loadTransactions('u1')).toBeNull();
	});

	it('devuelve [] cuando la lectura funciona y no hay movimientos', async () => {
		// El otro caso, y el que hace que `null` signifique algo: un usuario nuevo
		// tiene el libro vacío de verdad, y eso no es un fallo del que avisar.
		stub.getDocs.mockResolvedValue(vacio);
		stub.getDoc.mockResolvedValue({ exists: () => false });

		expect(await storage.loadTransactions('u1')).toEqual([]);
	});
});

describe('FirebaseStorage · una lectura que falla no es una cuenta vacía', () => {
	const storage = new FirebaseStorage();

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	const lecturas = ['loadUserData', 'loadHistory', 'loadHoldingEdits'] as const;

	it.each(lecturas)('%s lanza en vez de contestar que no hay nada', async (metodo) => {
		stub.getDoc.mockRejectedValue(denegado());
		await expect(storage[metodo]('u1')).rejects.toThrow(/permissions/);
	});

	it.each(lecturas)('%s sin documento contesta vacío: es el otro caso', async (metodo) => {
		stub.getDoc.mockResolvedValue({ exists: () => false });
		expect(await storage[metodo]('u1')).toEqual(metodo === 'loadUserData' ? null : []);
	});

	it('los ajustes no se guardan encima de unos que no se han podido leer', async () => {
		stub.getDoc.mockRejectedValue(denegado());
		await expect(storage.saveHoldingEdits('u1', [])).rejects.toThrow(/permissions/);
		expect(stub.setDoc).not.toHaveBeenCalled();
	});
});

/** Se borraban los datos y **después** se descubría que la sesión no era reciente. */
describe('FirebaseStorage · borrar la cuenta', () => {
	const storage = new FirebaseStorage();

	beforeEach(() => {
		vi.clearAllMocks();
		stub.orden.length = 0;
		stub.getDocs.mockResolvedValue(vacio);
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	it('si no se vuelve a identificar, no se borra nada', async () => {
		stub.reauth.mockRejectedValue(new Error('auth/popup-closed-by-user'));
		await expect(storage.deleteAccount()).rejects.toThrow();
		expect(stub.orden).toEqual([]);
	});

	it('la cuenta se borra lo último, cuando ya no quedan datos', async () => {
		stub.reauth.mockResolvedValue({});
		await storage.deleteAccount();
		expect(stub.orden).toEqual([
			'borrar user_data/u1',
			'borrar user_history/u1',
			'borrar user_holding_edits/u1',
			'borrar user_transactions/u1',
			'borrar cuenta'
		]);
	});
});

/**
 * El defecto que dejó la sincronización muerta sin que nada se pusiera rojo
 * (19-ago-2026).
 *
 * Medido en la cartera real del autor: tres activos sin `indexKey` —dos acciones
 * sueltas y un fondo que `resolveIndexKey()` no reconoce— hacían que
 * `normalizeAssets()` escribiera la clave con valor `undefined`, y Firestore rechazaba
 * **el documento entero**. Consecuencia: `user_data` dejó de recibir escrituras, el
 * escritorio seguía guardando en `localStorage` tan contento, y el móvil enseñaba una
 * cartera de hace semanas. En consola quedaba un `Firestore save error` que se tragaba
 * el `catch`; en pantalla, nada.
 */
describe('FirebaseStorage · un opcional sin valor no puede tumbar el guardado', () => {
	const storage = new FirebaseStorage();

	beforeEach(() => {
		vi.clearAllMocks();
		stub.txGet.mockResolvedValue({ exists: () => false });
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	it('el doble rechaza un undefined, como el de verdad', () => {
		// Control: sin esto, los dos tests siguientes pasarían con el defecto puesto.
		expect(() =>
			stub.txSet({ path: 'user_data/u1' }, { coreAssets: [{ ticker: 'ASTS', indexKey: undefined }] })
		).toThrow(/Unsupported field value: undefined/);
	});

	it('guarda la cartera aunque un activo no tenga índice, quitando la clave', async () => {
		await expect(
			storage.saveUserData('u1', {
				contribution: 500,
				coreAssets: [
					{ ticker: 'ASTS', name: 'AST', isin: '', targetWeight: 1, color: '#fff', icon: '📈', ter: 0, category: 'stocks', indexKey: undefined }
				]
			} as never)
		).resolves.toBe(1);

		const [, enviado] = stub.txSet.mock.calls[0];
		expect(Object.keys((enviado as any).coreAssets[0])).not.toContain('indexKey');
		// Y lo que sí tiene valor viaja intacto: limpiar no es adelgazar el documento.
		expect((enviado as any).contribution).toBe(500);
	});

	it('el libro de movimientos también se limpia antes de subir', async () => {
		await storage.saveUserData('u1', { contribution: 1 }, { libro: { guardar: [op('t1')], borrar: [] } });

		const [, enviado] = stub.txSet.mock.calls[1];
		expect(Object.keys(enviado as object)).not.toContain('notes');
	});

	it('relanza el fallo en vez de tragárselo, que es lo que lo mantuvo invisible', async () => {
		// El store tiene el `catch` que avisa y reintenta; sin la excepción nunca se
		// enteraba de que la escritura no había ocurrido.
		stub.txGet.mockRejectedValueOnce(denegado());

		await expect(storage.saveUserData('u1', { contribution: 1 })).rejects.toThrow(/permissions/);
	});

	it('no reconstruye lo que no es un objeto plano', async () => {
		// Un Timestamp, un Date o un centinela como deleteField() dejarían de serlo si
		// se copiaran clave a clave.
		const fecha = new Date('2026-08-19T00:00:00.000Z');
		expect(sinIndefinidos({ fecha }).fecha).toBe(fecha);
	});
});

/**
 * La guarda que impide que un dispositivo con el estado de hace horas pise lo que otro
 * acaba de guardar.
 *
 * ⚠️ **Esto es la mitad del arreglo de un defecto real y reportado**: dos sesiones
 * abiertas con la misma cuenta, cambio en el PC, y el móvil —que nunca releía la nube—
 * subía su estado viejo encima. La otra mitad es `subscribeUserData`, abajo. La guarda
 * sola convierte la pérdida en un aviso; la escucha sola no impide la carrera.
 */
describe('FirebaseStorage · escritura condicional por revisión', () => {
	const storage = new FirebaseStorage();

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	/** Un documento en la nube con la revisión dada. */
	const enLaNube = (rev: number | undefined) =>
		stub.txGet.mockResolvedValue({ exists: () => true, data: () => ({ rev }) });

	it('escribe y sube la revisión cuando coincide con la esperada', async () => {
		enLaNube(7);

		const nueva = await storage.saveUserData('u1', { contribution: 100 }, { revEsperada: 7 });

		expect(nueva).toBe(8);
		expect(stub.txSet).toHaveBeenCalledTimes(1);
		expect(stub.txSet.mock.calls[0][1]).toMatchObject({ contribution: 100, rev: 8 });
	});

	/**
	 * ⚠️ **El caso que perdía los datos.** El móvil cree ir por la revisión 7, pero el PC
	 * ya escribió y la nube va por la 8. Lo que NO puede pasar es que se escriba: si se
	 * escribe, el cambio del PC desaparece.
	 */
	it('rechaza la escritura si la nube avanzó, y no escribe nada', async () => {
		enLaNube(8);

		await expect(
			storage.saveUserData('u1', { contribution: 100 }, { revEsperada: 7 })
		).rejects.toBeInstanceOf(ConflictoDeSincronizacion);

		expect(stub.txSet).not.toHaveBeenCalled();
	});

	it('el conflicto dice por qué revisión va la nube, para poder recargarla', async () => {
		enLaNube(8);

		const error = await storage
			.saveUserData('u1', { contribution: 100 }, { revEsperada: 7 })
			.catch((e) => e);

		expect(error).toBeInstanceOf(ConflictoDeSincronizacion);
		expect((error as ConflictoDeSincronizacion).revActual).toBe(8);
	});

	/**
	 * ⚠️ Un documento **sin `rev`** es de antes de que existiera el contador. Rechazarlo
	 * dejaría a cada usuario ya registrado sin poder guardar nunca más, que es un defecto
	 * peor que el que se estaba arreglando.
	 */
	it('un documento anterior al contador no se rechaza: lo estrena', async () => {
		enLaNube(undefined);

		const nueva = await storage.saveUserData('u1', { contribution: 100 }, { revEsperada: null });

		expect(nueva).toBe(1);
		expect(stub.txSet).toHaveBeenCalledTimes(1);
	});

	it('sin documento en la nube, la primera escritura estrena la revisión 1', async () => {
		stub.txGet.mockResolvedValue({ exists: () => false, data: () => ({}) });

		expect(await storage.saveUserData('u1', { contribution: 100 }, { revEsperada: null })).toBe(1);
	});

	it('las operaciones del libro van en la misma escritura, y sólo las que se nombran', async () => {
		enLaNube(7);
		await storage.saveUserData(
			'u1',
			{ contribution: 1 },
			{ revEsperada: 7, libro: { guardar: [op('nueva')], borrar: ['fuera'] } }
		);

		expect(stub.txSet.mock.calls.map(([ref]) => ref.path)).toEqual([
			'user_data/u1',
			'user_transactions/u1/items/nueva'
		]);
		expect(stub.txDelete.mock.calls.map(([ref]) => ref.path)).toEqual(['user_transactions/u1/items/fuera']);
	});

	it('si la nube avanzó, el libro tampoco se toca', async () => {
		enLaNube(8);
		await storage
			.saveUserData('u1', {}, { revEsperada: 7, libro: { guardar: [op('nueva')], borrar: ['fuera'] } })
			.catch(() => {});

		expect(stub.txSet).not.toHaveBeenCalled();
		expect(stub.txDelete).not.toHaveBeenCalled();
	});

	/** Una importación grande no cabe en una transacción: el sobrante va por delante, en lotes. */
	it('con más operaciones de las que caben, no se queda ninguna fuera', async () => {
		enLaNube(undefined);
		const guardar = Array.from({ length: 1000 }, (_, i) => op(`t${i}`));
		await storage.saveUserData('u1', { contribution: 1 }, { libro: { guardar, borrar: [] } });

		const enTransaccion = stub.txSet.mock.calls.length - 1;
		expect(enTransaccion).toBeLessThanOrEqual(400);
		expect(stub.batchSet.mock.calls.length + enTransaccion).toBe(1000);
	});

	/** ⚠️ Con `merge: true` Firestore mezcla los mapas por dentro: lo borrado volvía al recargar. */
	it('cada campo sustituye al que hubiera, para que una posición borrada se borre', async () => {
		enLaNube(1);
		await storage.saveUserData('u1', { holdings: {}, contribution: 1 }, { revEsperada: 1 });
		expect(stub.txSet.mock.calls[0][2]).toEqual({ mergeFields: ['holdings', 'contribution', 'rev'] });
	});
});

describe('FirebaseStorage · escucha de cambios de otro dispositivo', () => {
	const storage = new FirebaseStorage();

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	/** Dispara la escucha con una instantánea y devuelve lo que llegó al callback. */
	function emitir(meta: { hasPendingWrites: boolean; fromCache: boolean }, datos: unknown) {
		const recibido: unknown[] = [];
		stub.onSnapshot.mockImplementation(
			(_ref: unknown, _opts: unknown, alRecibir: (i: unknown) => void) => {
				alRecibir({ exists: () => true, metadata: meta, data: () => datos });
				return () => {};
			}
		);
		storage.subscribeUserData('u1', (d) => recibido.push(d));
		return recibido;
	}

	it('avisa de un cambio confirmado que viene del servidor', () => {
		expect(emitir({ hasPendingWrites: false, fromCache: false }, { rev: 9 })).toEqual([{ rev: 9 }]);
	});

	/**
	 * ⚠️ **El eco de las escrituras propias no se notifica.** Firestore avisa también de
	 * lo que acabas de escribir tú, primero desde la caché local. Sin filtrarlo, cada
	 * guardado se reaplicaría a sí mismo encima de lo que el usuario esté escribiendo en
	 * ese instante.
	 */
	it('ignora el eco de la escritura propia', () => {
		expect(emitir({ hasPendingWrites: true, fromCache: false }, { rev: 9 })).toEqual([]);
	});

	it('ignora una instantánea que solo viene de caché', () => {
		expect(emitir({ hasPendingWrites: false, fromCache: true }, { rev: 9 })).toEqual([]);
	});

	it('devuelve una baja que corta la escucha', () => {
		const cortar = vi.fn();
		stub.onSnapshot.mockReturnValue(cortar);

		storage.subscribeUserData('u1', () => {})();

		expect(cortar).toHaveBeenCalledTimes(1);
	});
});
