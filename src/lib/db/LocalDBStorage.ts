import Dexie, { type Table } from 'dexie';
import type { StorageProvider, UserData, HistoryPoint, OpcionesDeGuardado } from './types';
import { fusionarLibro } from '$lib/sync-merge';
import type { Transaction } from '$lib/types';
import type { HoldingEdit } from '$lib/history/types';
import { browser } from '$app/environment';

export class CoreBalanceDB extends Dexie {
	userData!: Table<UserData & { id: string }>;
	history!: Table<{ id: string; points: HistoryPoint[] }>;
	transactions!: Table<{ userId: string; items: Transaction[] }>;
	holdingEdits!: Table<{ userId: string; items: HoldingEdit[] }>;

	constructor() {
		super('CoreBalanceDB');
		this.version(1).stores({
			userData: 'id',
			history: 'id'
		});
		this.version(2).stores({
			transactions: 'userId'
		});
		// El log de ediciones sigue el mismo patrón que `transactions`: un
		// documento por usuario con el array completo. Es append-only y se mezcla
		// por id en código, no por número de elementos.
		this.version(3).stores({
			holdingEdits: 'userId'
		});
	}
}

export const localDB = browser ? new CoreBalanceDB() : null;

export class LocalDBStorage implements StorageProvider {
	isLocal = true;

	/**
	 * ⚠️ Ignora `revEsperada` **a propósito**: IndexedDB es de un solo dispositivo, así
	 * que aquí no hay dos escritores y no hay conflicto que detectar. Devuelve `null`
	 * para decir «no llevo contador», que es lo que el store lee como «no hay guarda
	 * que aplicar».
	 */
	async saveUserData(
		userId: string,
		data: Partial<UserData>,
		{ libro }: OpcionesDeGuardado = {}
	): Promise<number | null> {
		if (!localDB) return null;
		const existing = await localDB.userData.get(userId);

		/**
		 * El orden de este merge es el contrato de la clase: `defaults → existing → data`.
		 * El store autoguarda **parcialmente** (manda sólo lo que ha cambiado), así que con
		 * `...data` antes de `...existing` cada guardado revertiría los campos que no
		 * menciona —la aportación a 0, la cartera a `{}`— sin error en ninguna parte. Los
		 * defaults van delante porque el store itera esas tres listas sin comprobarlas.
		 * El merge es **superficial** a propósito: `holdings` llega entero en cada guardado.
		 */
		const merged = {
			id: userId,
			holdings: {},
			contribution: 0,
			isPrivate: false,
			coreAssets: [],
			satelliteAssets: [],
			stockAssets: [],
			...existing,
			...data
		};

		await localDB.userData.put(merged as UserData & { id: string });
		if (libro) {
			const items = fusionarLibro(await this.loadTransactions(userId), libro.guardar, {
				guardar: libro.guardar.map((t) => t.id),
				borrar: libro.borrar
			});
			await localDB.transactions.put({ userId, items });
		}
		return null;
	}

	async loadUserData(userId: string): Promise<UserData | null> {
		if (!localDB) return null;
		const data = await localDB.userData.get(userId);
		return data || null;
	}

	async loadTransactions(userId: string): Promise<Transaction[]> {
		if (!localDB) return [];
		const data = await localDB.transactions.get(userId);
		return data?.items || [];
	}

	async saveHoldingEdits(userId: string, items: HoldingEdit[]): Promise<void> {
		if (!localDB) return;
		await localDB.holdingEdits.put({ userId, items });
	}

	async loadHoldingEdits(userId: string): Promise<HoldingEdit[]> {
		if (!localDB) return [];
		const data = await localDB.holdingEdits.get(userId);
		return data?.items || [];
	}

	async saveHistory(userId: string, points: HistoryPoint[]): Promise<void> {
		if (!localDB) return;
		await localDB.history.put({ id: userId, points });
	}

	async loadHistory(userId: string): Promise<HistoryPoint[]> {
		if (!localDB) return [];
		const data = await localDB.history.get(userId);
		return data?.points || [];
	}

	// For local mode, we don't need real auth. We can simulate a logged-in "local" user.
	async login(): Promise<void> {
		// No-op for local DB
	}

	async logout(): Promise<void> {
		// No-op for local DB
	}

	onAuthStateChanged(callback: (user: any | null) => void): void {
		// Simulate immediate login with a dummy user if in local mode
		if (browser) {
			setTimeout(() => {
				callback({ uid: 'local_user', displayName: 'Local User' });
			}, 0);
		}
	}

	async deleteAccount(): Promise<void> {
		if (!localDB) return;
		await localDB.transaction('rw', localDB.userData, localDB.history, localDB.transactions, localDB.holdingEdits, async () => {
			await localDB.userData.clear();
			await localDB.history.clear();
			await localDB.transactions.clear();
			await localDB.holdingEdits.clear();
		});
		localStorage.clear();
	}
}
