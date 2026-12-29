import type { StorageProvider, UserData, HistoryPoint, OpcionesDeGuardado } from './types';
import { ConflictoDeSincronizacion } from './types';
import type { Transaction } from '$lib/types';
import type { HoldingEdit } from '$lib/history/types';
import { mergeHoldingEdits } from '$lib/history/merge';
import { auth, db, googleProvider } from '$lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDocFromServer, setDoc, collection, getDocsFromServer, writeBatch, query, orderBy, deleteDoc, updateDoc, deleteField, runTransaction, onSnapshot } from 'firebase/firestore';

/** Operaciones del libro que caben en una sola transacción, con margen sobre el límite de 500. */
const MAX_OPS = 400;

/**
 * Quita del payload las claves cuyo valor es `undefined`, en profundidad.
 *
 * ⚠️ **Un solo `undefined` en cualquier rincón tumba la escritura entera.** Firestore
 * valida el documento completo antes de mandarlo y lanza `Unsupported field value:
 * undefined`, así que un campo opcional sin resolver no se guarda «a medias»: no se
 * guarda **nada**. Medido en producción el 19-ago-2026 con la cartera real del autor —
 * tres activos sin `indexKey` (dos acciones sueltas y un fondo que `resolveIndexKey()`
 * no reconoce) hacían que `normalizeAssets()` escribiera `indexKey: undefined`, y con
 * eso **`user_data` llevaba semanas sin recibir una sola escritura**: el móvil seguía
 * viendo la cartera vieja mientras el escritorio guardaba en `localStorage` tan
 * ricamente. El error salía por consola y se lo tragaba el `catch`.
 *
 * La limpieza vive **aquí y no en quien llama** por la misma razón que la guarda de
 * `importAllData`: el daño se hace en esta línea, y cualquier camino que traiga un
 * opcional sin rellenar —un `Transaction.notes`, un `HoldingEdit.priceBase`— repetiría
 * el fallo exacto. Que `normalizeAssets()` ya no genere la clave es la segunda defensa,
 * no la primera.
 *
 * Solo se descienden objetos planos y arrays: un `Timestamp`, un `Date` o un centinela
 * como `deleteField()` se copian tal cual, porque reconstruirlos clave a clave los
 * convertiría en un objeto cualquiera.
 */
export function sinIndefinidos<T>(valor: T): T {
	if (Array.isArray(valor)) {
		return valor.filter((v) => v !== undefined).map((v) => sinIndefinidos(v)) as unknown as T;
	}
	if (valor !== null && typeof valor === 'object') {
		const proto = Object.getPrototypeOf(valor);
		if (proto !== Object.prototype && proto !== null) return valor;
		const limpio: Record<string, unknown> = {};
		for (const [clave, v] of Object.entries(valor as Record<string, unknown>)) {
			if (v === undefined) continue;
			limpio[clave] = sinIndefinidos(v);
		}
		return limpio as unknown as T;
	}
	return valor;
}

/** Una operación del libro que escribir o, sin `datos`, que borrar. */
interface OpDelLibro {
	id: string;
	datos?: Transaction;
}

export class FirebaseStorage implements StorageProvider {
	isLocal = false;

	/**
	 * ⚠️ **Relanza el error en lugar de tragárselo.** Que un guardado fallido no se
	 * distinga de uno correcto es lo que dejó este defecto vivo: el store tiene el
	 * `catch` que enseña el aviso y reintenta, y sin la excepción nunca se enteraba.
	 * Estando fuera de línea el SDK no rechaza la promesa —encola la escritura—, así
	 * que un rechazo aquí es siempre un fallo de verdad, no una red mala.
	 */
	async saveUserData(
		userId: string,
		data: Partial<UserData>,
		opciones: OpcionesDeGuardado = {}
	): Promise<number | null> {
		if (!db) return null;
		const referencia = doc(db, 'user_data', userId);
		const limpio = sinIndefinidos(data);

		const { revEsperada = null, libro } = opciones;
		const ops: OpDelLibro[] = [
			...(libro?.borrar ?? []).map((id) => ({ id })),
			...sinIndefinidos(libro?.guardar ?? []).map((t) => ({ id: t.id, datos: t }))
		];

		/*
		 * ⚠️ **La escritura condicional va en una transacción, y no vale leer antes y
		 * escribir después.** Entre una cosa y otra cabe la escritura de otro
		 * dispositivo, que es exactamente la carrera que este código existe para cerrar;
		 * la transacción de Firestore reintenta sola si el documento cambia mientras
		 * tanto, así que la comparación y la escritura son atómicas de verdad.
		 *
		 * ⚠️ Un documento **sin `rev`** es uno guardado antes de la 1.23.2. Ahí no hay
		 * nada que comparar y se estrena el contador en lugar de rechazar: si no, la
		 * primera escritura de cada usuario existente fallaría para siempre.
		 *
		 * ⚠️ **El libro va en la misma transacción que la cartera, y no detrás.** Iba en una
		 * segunda escritura sin guarda, que mandaba la lista entera y borraba de la nube lo que
		 * no estuviera en ella: la compra apuntada en el otro dispositivo. Y el aviso de cambio
		 * salía con la primera, así que quien lo recibía leía un libro a medio escribir.
		 */
		try {
			// Lo que no cabe va por delante: son operaciones sueltas, y repetirlas no hace daño.
			await this.escribirLibro(userId, ops.splice(0, Math.max(0, ops.length - MAX_OPS)));
			return await runTransaction(db, async (tx) => {
				const actual = await tx.get(referencia);
				const revNube: number | null = actual.exists()
					? ((actual.data() as UserData).rev ?? null)
					: null;

				if (revNube !== null && revNube !== revEsperada) {
					throw new ConflictoDeSincronizacion(revNube);
				}

				const nuevaRev = (revNube ?? 0) + 1;
				/*
				 * ⚠️ `mergeFields` y no `merge: true`: con `merge`, Firestore mezcla los mapas por
				 * dentro, así que una posición borrada aquí **seguía en la nube para siempre** y
				 * volvía al recargar. Así cada campo que se manda sustituye al que hubiera.
				 */
				tx.set(referencia, { ...limpio, rev: nuevaRev }, { mergeFields: [...Object.keys(limpio), 'rev'] });
				for (const op of ops) {
					const ref = doc(db!, 'user_transactions', userId, 'items', op.id);
					if (op.datos) tx.set(ref, op.datos);
					else tx.delete(ref);
				}
				return nuevaRev;
			});
		} catch (e) {
			if (e instanceof ConflictoDeSincronizacion) throw e;
			console.error('Firestore save error:', e);
			throw e;
		}
	}

	/**
	 * ⚠️ **`metadata.hasPendingWrites` es lo que distingue el eco de un cambio ajeno.**
	 * Firestore notifica también las escrituras propias, primero desde la caché local
	 * con esa marca a `true`. Sin filtrarlas, cada guardado se reaplicaría a sí mismo —
	 * y peor, reaplicaría un estado a medio confirmar encima de lo que el usuario esté
	 * escribiendo en ese momento.
	 *
	 * Tampoco se notifica la primera instantánea si viene de caché: el arranque ya lo
	 * cubre `loadUserData`, y avisar ahí sería pisar la carga inicial con algo más viejo.
	 */
	subscribeUserData(userId: string, alCambiar: (data: UserData) => void): () => void {
		if (!db) return () => {};
		return onSnapshot(
			doc(db, 'user_data', userId),
			{ includeMetadataChanges: false },
			(instantanea) => {
				if (!instantanea.exists()) return;
				if (instantanea.metadata.hasPendingWrites) return;
				if (instantanea.metadata.fromCache) return;
				alCambiar(instantanea.data() as UserData);
			},
			(e) => console.error('Firestore subscribe error:', e)
		);
	}

	/**
	 * ⚠️ `null` es «esta cuenta no tiene cartera», y nada más: **si la lectura falla, lanza**.
	 * Devolvía `null` en los dos casos, y una cuenta que parece vacía es justo la señal para
	 * subir la copia de este navegador.
	 *
	 * Se lee **del servidor** y no con `getDoc`: aquí se pregunta qué hay ahora en la nube, y
	 * una respuesta de caché no lo sabe.
	 */
	async loadUserData(userId: string): Promise<UserData | null> {
		if (!db) return null;
		const docSnap = await getDocFromServer(doc(db, 'user_data', userId));
		return docSnap.exists() ? (docSnap.data() as UserData) : null;
	}

	/** Escribe o borra operaciones sueltas del libro, por lotes. Sin `datos`, borra. */
	private async escribirLibro(userId: string, ops: OpDelLibro[]): Promise<void> {
		if (!db) return;
		for (let i = 0; i < ops.length; i += MAX_OPS) {
			const batch = writeBatch(db);
			for (const op of ops.slice(i, i + MAX_OPS)) {
				const ref = doc(db, 'user_transactions', userId, 'items', op.id);
				if (op.datos) batch.set(ref, op.datos);
				else batch.delete(ref);
			}
			await batch.commit();
		}
	}

	/**
	 * ⚠️ Devuelve `null` cuando la lectura falla, nunca `[]`. Ver el contrato en
	 * `StorageProvider.loadTransactions`: aquí es donde una denegación de reglas se
	 * convertía en «no tienes movimientos». `db` ausente sí es `[]`: no hay nube
	 * configurada, así que no hay nada que perder ni ninguna copia que proteger.
	 *
	 * ⚠️ `getDocsFromServer` y no `getDocs`: sin conexión, `getDocs` **no falla**, contesta con
	 * lo que haya en caché —nada—, y eso es otra vez un libro vacío que no lo está.
	 */
	async loadTransactions(userId: string): Promise<Transaction[] | null> {
		if (!db) return [];
		try {
			const subcollRef = collection(db, 'user_transactions', userId, 'items');
			const q = query(subcollRef, orderBy('date', 'asc'));
			const snap = await getDocsFromServer(q);

			if (!snap.empty) {
				const items: Transaction[] = [];
				snap.forEach(d => {
					items.push(d.data() as Transaction);
				});
				return items;
			}

			// Si la subcolección está vacía, comprobar si hay datos en el documento padre (migración)
			const parentSnap = await getDocFromServer(doc(db, 'user_transactions', userId));
			if (parentSnap.exists()) {
				const parentData = parentSnap.data();
				const oldItems = parentData.items || [];
				if (oldItems.length > 0) {
					await this.escribirLibro(userId, sinIndefinidos(oldItems as Transaction[]).map((t) => ({ id: t.id, datos: t })));
					await updateDoc(doc(db, 'user_transactions', userId), { items: deleteField() });
					return oldItems;
				}
			}
			return [];
		} catch (e) {
			console.error('Firestore transactions load error:', e);
			return null;
		}
	}

	async saveHistory(userId: string, points: HistoryPoint[]): Promise<void> {
		if (!db) return;
		try {
			await setDoc(doc(db, 'user_history', userId), { points: sinIndefinidos(points) }, { merge: true });
		} catch (e) {
			console.error('Firestore history save error:', e);
			throw e;
		}
	}

	/** Lanza si no se puede leer: quien lo tomara por vacío escribiría un punto encima de un año. */
	async loadHistory(userId: string): Promise<HistoryPoint[]> {
		if (!db) return [];
		const snap = await getDocFromServer(doc(db, 'user_history', userId));
		return snap.exists() ? (snap.data().points ?? []) : [];
	}

	/**
	 * Guarda el log de ediciones uniéndolo con lo que haya en la nube.
	 *
	 * A diferencia del resto de la sincronización, aquí no vale last-write-wins:
	 * perder la edición de otro dispositivo (o quedarse con una versión sin
	 * clasificar) se traduce directamente en un escalón falso en el gráfico.
	 */
	async saveHoldingEdits(userId: string, items: HoldingEdit[]): Promise<void> {
		if (!db) return;
		try {
			const remote = await this.loadHoldingEdits(userId);
			const merged = mergeHoldingEdits(items, remote);
			await setDoc(
				doc(db, 'user_holding_edits', userId),
				{ items: sinIndefinidos(merged) },
				{ merge: true }
			);
		} catch (e) {
			console.error('Firestore holding edits save error:', e);
			throw e;
		}
	}

	/** Lanza si no se puede leer: `saveHoldingEdits` une con esto, y unir con nada es pisar. */
	async loadHoldingEdits(userId: string): Promise<HoldingEdit[]> {
		if (!db) return [];
		const snap = await getDocFromServer(doc(db, 'user_holding_edits', userId));
		return snap.exists() ? (snap.data().items ?? []) : [];
	}

	async login(): Promise<void> {
		if (!auth || !googleProvider) return;
		try {
			// Intentar con Popup primero (mejor UX)
			await signInWithPopup(auth, googleProvider);
		} catch (e: any) {
			console.error('Login error:', e);
			
			// Si el navegador bloqueó el popup o hubo un error similar, intentar con Redirect
			if (e.code === 'auth/popup-blocked' || e.code === 'auth/cancelled-popup-request') {
				const { signInWithRedirect } = await import('firebase/auth');
				await signInWithRedirect(auth, googleProvider);
			} else {
				// FIX 5: Reemplazar alert() por throw Error
				throw new Error(e.message);
			}
		}
	}

	async logout(): Promise<void> {
		if (!auth) return;
		try {
			await signOut(auth);
		} catch (e) {
			console.error('Logout error:', e);
		}
	}

	onAuthStateChanged(callback: (user: User | null) => void): (() => void) | void {
		if (!auth) {
			callback(null);
			return () => {};
		}
		return onAuthStateChanged(auth, callback);
	}

	async deleteAccount(): Promise<void> {
		if (!auth?.currentUser || !db) return;
		const user = auth.currentUser;
		const userId = user.uid;

		try {
			/*
			 * ⚠️ **Primero demostrar que se puede borrar la cuenta, y después borrar los datos.**
			 * Firebase exige una sesión reciente para `deleteUser`, y se comprobaba al final: con
			 * la sesión de ayer, los datos ya se habían borrado y la cuenta seguía existiendo.
			 */
			const { deleteUser, reauthenticateWithPopup } = await import('firebase/auth');
			await reauthenticateWithPopup(user, googleProvider!);

			await deleteDoc(doc(db, 'user_data', userId));
			await deleteDoc(doc(db, 'user_history', userId));
			await deleteDoc(doc(db, 'user_holding_edits', userId));

			// Borrar todos los documentos de la subcolección de transacciones
			const subcollRef = collection(db, 'user_transactions', userId, 'items');
			const subcollSnap = await getDocsFromServer(subcollRef);
			const deletePromises: Promise<void>[] = [];
			subcollSnap.forEach(d => {
				deletePromises.push(deleteDoc(d.ref));
			});
			await Promise.all(deletePromises);
			
			await deleteDoc(doc(db, 'user_transactions', userId));
			
			await deleteUser(user);
		} catch (e) {
			console.error('Error al eliminar cuenta:', e);
			throw e;
		}
	}
}
