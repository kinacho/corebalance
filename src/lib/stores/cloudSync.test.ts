import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Asset, Transaction } from '$lib/types';
import type { OpcionesDeGuardado, UserData } from '$lib/db/types';
import { ConflictoDeSincronizacion } from '$lib/db/types';

/**
 * La resolución de conflictos entre el navegador y la nube.
 *
 * ⚠️ **Es el sitio del repo donde un error borra datos del usuario.** La regla de quién gana
 * está en `sync-merge.ts` y se prueba allí; aquí se prueba que el store la aplica en los tres
 * caminos —el arranque, una escritura rechazada y el aviso de otro dispositivo— y que lo que
 * llega a la nube es lo que tiene que llegar.
 *
 * Se prueba a través del store, disparando el callback de autenticación como lo haría
 * Firebase, porque el camino real incluye el orden de las cargas y los efectos sobre
 * `localStorage`.
 */

const almacen = vi.hoisted(() => ({
	callback: null as ((user: unknown) => void) | null,
	userData: null as UserData | null,
	/** `null` es «la lectura falló», no «no hay movimientos». Ver el bloque de tests. */
	transactions: [] as Transaction[] | null,
	guardados: [] as { userId: string; data: Record<string, unknown> }[],
	historial: [] as { date: string; value: number }[],
	historialesGuardados: [] as unknown[],
	/** Qué lectura falla: `null` del proveedor es «no hay», y un fallo es una excepción. */
	falla: null as 'cartera' | 'historial' | null,
	/** La revisión que tiene la nube ahora mismo. Ver `rev` en `db/types.ts`. */
	revNube: null as number | null,
	/** Lo que cada guardado dijo creer tener, para poder afirmar sobre la guarda. */
	revsEsperadas: [] as (number | null | undefined)[],
	/** Lo que ocurre entre que la nube acepta una escritura y éste se entera. */
	antesDeConfirmar: null as (() => void) | null,
	/** El callback de la escucha en tiempo real, para simular el otro dispositivo. */
	alCambiar: null as ((data: UserData) => void) | null,
	bajas: 0
}));

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

/*
 * ⚠️ Estas dos son imprescindibles y no son adorno: **esta es la única suite del
 * repo que entra en la rama de nube**. Las otras tres que construyen un
 * `PortfolioStore` declaran `isLocal: true` y un `onAuthStateChanged` de pega,
 * así que nunca disparan el callback; aquí sí, y eso destapa dos importaciones
 * dinámicas que el mock del barril `$lib/db` no cubre porque apuntan a otro sitio.
 *
 * - `$lib/firebase` lo importa `initAuth()` cuando el proveedor no es local, y
 *   arrastra el SDK entero (`firebase/app`, `auth`, `firestore`) por el pipeline
 *   de vite, además de llamar a `initializeApp` con las variables de entorno que
 *   haya en la máquina. Medido: el primer test pasa de **244 ms a 60 ms** al
 *   mockearlo, y los otros nueve estaban ya en 2–4 ms.
 * - `$lib/db/LocalDBStorage` lo importa `loadHistory()` como respaldo cuando la
 *   nube no trae historial —que es el caso de todos estos tests—, y va a Dexie de
 *   verdad. En jsdom no hay IndexedDB, así que **cada test escupía un
 *   `DatabaseClosedError`** por stderr que nadie leía. `localDB` a `null` es
 *   además el estado que el propio código ya contempla y guarda.
 *
 * Mismo patrón que el `vi.mock('$lib/server/redis')` de los tests de rate limit:
 * una suite unitaria que habla con una dependencia real no prueba lo que dice
 * probar, y falla por motivos que no controla.
 */
vi.mock('$lib/firebase', () => ({ auth: null, db: null, googleProvider: null }));
vi.mock('$lib/db/LocalDBStorage', () => ({ localDB: null }));
vi.mock('$lib/db', () => ({
	storageProvider: {
		isLocal: false,
		onAuthStateChanged: (cb: (user: unknown) => void) => {
			almacen.callback = cb;
			return () => {};
		},
		loadUserData: async () => {
			if (almacen.falla === 'cartera') throw new Error('sin red');
			return almacen.userData;
		},
		loadTransactions: async () => almacen.transactions,
		loadHistory: async () => {
			if (almacen.falla === 'historial') throw new Error('sin red');
			return almacen.historial;
		},
		loadHoldingEdits: async () => [],
		/*
		 * ⚠️ Este doble **aplica la guarda de revisión de verdad**, porque es justo lo que
		 * estos tests deciden. Un doble que siempre acepta dejaría pasar exactamente el
		 * defecto que se está arreglando.
		 */
		saveUserData: async (
			userId: string,
			data: Record<string, unknown>,
			opciones?: OpcionesDeGuardado
		) => {
			almacen.revsEsperadas.push(opciones?.revEsperada);
			if (almacen.revNube !== null && almacen.revNube !== opciones?.revEsperada) {
				throw new ConflictoDeSincronizacion(almacen.revNube);
			}
			almacen.revNube = (almacen.revNube ?? 0) + 1;
			almacen.guardados.push({ userId, data });
			almacen.userData = { ...(data as unknown as UserData), rev: almacen.revNube };
			const { guardar = [], borrar = [] } = opciones?.libro ?? {};
			const fuera = new Set([...borrar, ...guardar.map((t) => t.id)]);
			almacen.transactions = [...(almacen.transactions ?? []).filter((t) => !fuera.has(t.id)), ...guardar];
			if (almacen.antesDeConfirmar) {
				almacen.antesDeConfirmar();
				almacen.antesDeConfirmar = null;
				await new Promise((r) => setTimeout(r, 20));
			}
			return almacen.revNube;
		},
		subscribeUserData: (_userId: string, alCambiar: (data: UserData) => void) => {
			almacen.alCambiar = alCambiar;
			return () => {
				almacen.bajas++;
				almacen.alCambiar = null;
			};
		},
		saveHistory: async (_userId: string, puntos: unknown) => {
			almacen.historialesGuardados.push(puntos);
		},
		saveHoldingEdits: async () => {},
		logout: async () => {}
	}
}));

import { PortfolioStore } from './portfolio.svelte';
import { ui } from './ui.svelte';

const TICKER = 'VWCE';

/**
 * Datos de nube completos a partir de lo que interesa a cada caso.
 *
 * `UserData` exige seis campos, y escribirlos en cada test convierte la aserción en ruido.
 * Lo que **no** vale es un `as UserData` sobre un objeto incompleto: `svelte-check` lo
 * rechaza con razón, porque entonces el test estaría probando contra una forma que la nube
 * nunca envía.
 */
function nube(parcial: Partial<UserData>): UserData {
	return {
		holdings: {},
		contribution: 0,
		isPrivate: false,
		coreAssets: [],
		satelliteAssets: [],
		stockAssets: [],
		...parcial
	};
}

function activo(ticker: string): Asset {
	return { ticker, name: ticker, isin: '', targetWeight: 1, color: '#000', icon: '📈', ter: 0, category: 'core' };
}

function tx(id: string, date: number): Transaction {
	return {
		id,
		ticker: TICKER,
		type: 'buy',
		shares: 1,
		price: 100,
		date,
		currency: 'EUR',
		fees: 0,
		fxRate: 1
	};
}

/**
 * Deja correr el debounce de 300 ms de `scheduleCloudSave` y las promesas que encadena.
 * Sin esto, el guardado que estos tests miden todavía no ha ocurrido.
 */
async function esperarGuardado() {
	// Reloj real y no `vi.useFakeTimers()`: esta suite no los usa, y activarlos aquí
	// congelaría también el sondeo de precios que el store arranca en el constructor.
	await new Promise((r) => setTimeout(r, 400));
	for (let i = 0; i < 20; i++) await Promise.resolve();
}

let pestana: PortfolioStore | null = null;

/** ⚠️ Un store vivo sigue subiendo y escribiendo en `localStorage`, también en el test siguiente. */
function cerrarPestana() {
	(pestana as unknown as { cleanupPolling(): void } | null)?.cleanupPolling();
	pestana = null;
}

/** Abre la app, que todavía no sabe si hay sesión. */
async function abrir(): Promise<PortfolioStore> {
	cerrarPestana();
	almacen.callback = null;
	pestana = new PortfolioStore();
	// El constructor arranca `initAuth`, que registra el callback de forma asíncrona.
	for (let i = 0; i < 50 && !almacen.callback; i++) await Promise.resolve();
	return pestana;
}

/** Abre la app y simula que Firebase reconoce al usuario. */
async function iniciarSesion(uid = 'u1'): Promise<PortfolioStore> {
	const store = await abrir();
	await almacen.callback!({ uid, email: 'x@y.z' });
	return store;
}

/** Lo que hace el otro dispositivo: escribe en la nube, y la nube avisa a éste. */
async function desdeOtroDispositivo(parcial: Partial<UserData>, libro?: Transaction[]) {
	almacen.userData = nube(parcial);
	almacen.revNube = parcial.rev ?? null;
	if (libro) almacen.transactions = libro;
	almacen.alCambiar?.(almacen.userData);
	await esperarGuardado();
}

const idsEnLaNube = () => almacen.transactions!.map((t) => t.id).sort();

/** Cierra la pestaña y la vuelve a abrir: lo único que sobrevive es `localStorage`. */
const reabrir = iniciarSesion;

describe('sincronización con la nube · qué copia gana', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		almacen.callback = null;
		almacen.userData = null;
		almacen.transactions = [];
		almacen.guardados = [];
		almacen.historial = [];
		almacen.historialesGuardados = [];
		almacen.falla = null;
		almacen.antesDeConfirmar = null;
		almacen.revNube = null;
		almacen.revsEsperadas = [];
		almacen.alCambiar = null;
		almacen.bajas = 0;
		// El store de UI es un singleton de módulo: sin vaciarlo, el aviso de un test
		// se cuenta como el del siguiente.
		ui.toasts = [];
		localStorage.clear();
		// `fetchPrices` sale a la red al final de la carga; sin esto ensucia la consola.
		vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ prices: {} }) })));
	});

	afterEach(() => {
		cerrarPestana();
		vi.unstubAllGlobals();
	});

	describe('un navegador que viene de una versión sin marca: decide la hora, una sola vez', () => {
		it('la nube gana cuando es más reciente que la copia local', async () => {
			localStorage.setItem('corebalance_updatedAt', '2026-01-01T00:00:00.000Z');
			localStorage.setItem('corebalance_holdings_v2', JSON.stringify({ [TICKER]: { shares: 1, avgCost: 10 } }));
			almacen.userData = nube({
				updatedAt: '2026-06-01T00:00:00.000Z',
				holdings: { [TICKER]: { shares: 99, avgCost: 200 } },
				contribution: 500
			});

			const store = await iniciarSesion();

			expect(store.holdings[TICKER].shares).toBe(99);
			expect(store.contribution).toBe(500);
			// Y la copia local queda sincronizada con lo que ha ganado.
			expect(JSON.parse(localStorage.getItem('corebalance_holdings_v2')!)[TICKER].shares).toBe(99);
		});

		it('la copia local gana cuando es más reciente, y se sube en vez de perderse', async () => {
			// El caso que esta rama existe para cubrir: un guardado que no llegó a
			// completarse antes de cerrar la pestaña. Sin esto, entrar desde otro sitio
			// borraría lo último que hizo el usuario.
			localStorage.setItem('corebalance_updatedAt', '2026-06-01T00:00:00.000Z');
			localStorage.setItem('corebalance_holdings_v2', JSON.stringify({ [TICKER]: { shares: 7, avgCost: 10 } }));
			almacen.userData = nube({
				updatedAt: '2026-01-01T00:00:00.000Z',
				holdings: { [TICKER]: { shares: 99, avgCost: 200 } }
			});

			const store = await iniciarSesion();
			await esperarGuardado();

			expect(store.holdings[TICKER].shares).toBe(7);
			const subido = almacen.guardados.at(-1)!.data.holdings as Record<string, { shares: number }>;
			expect(subido[TICKER].shares).toBe(7);
			// La hora puede equivocarse, así que lo que había en la nube no se tira.
			expect(store.copiasApartadas[0].respaldo.holdings[TICKER].shares).toBe(99);
		});

		it('⚠️ sin marca de tiempo local, la nube gana: es la asimetría peligrosa', async () => {
			// `localIsNewer` solo es verdad si **existen las dos** marcas. Si la local falta
			// —storage limpiado, primera sesión en ese navegador, o un guardado que nunca
			// escribió la marca— la nube sobreescribe sin comparar nada. Queda fijado porque
			// es el escenario en el que se pierde trabajo, y porque cambiarlo debe ser una
			// decisión consciente.
			localStorage.setItem('corebalance_holdings_v2', JSON.stringify({ [TICKER]: { shares: 7, avgCost: 10 } }));
			almacen.userData = nube({
				updatedAt: '2026-01-01T00:00:00.000Z',
				holdings: { [TICKER]: { shares: 99, avgCost: 200 } }
			});

			const store = await iniciarSesion();

			expect(store.holdings[TICKER].shares).toBe(99);
		});

		it('sin datos en la nube, los locales se suben y no se tocan', async () => {
			localStorage.setItem('corebalance_holdings_v2', JSON.stringify({ [TICKER]: { shares: 3, avgCost: 10 } }));
			almacen.userData = null;

			const store = await iniciarSesion();
			await esperarGuardado();

			expect(store.holdings[TICKER].shares).toBe(3);
			expect(almacen.guardados.length).toBeGreaterThan(0);
		});
	});

	describe('el libro de un navegador sin marca', () => {
		it('la nube gana si trae al menos tantas transacciones como haya en local', async () => {
			localStorage.setItem('corebalance_transactions', JSON.stringify([tx('local-1', 1)]));
			almacen.userData = nube({ updatedAt: '2026-06-01T00:00:00.000Z' });
			almacen.transactions = [tx('nube-1', 1), tx('nube-2', 2)];

			const store = await iniciarSesion();

			expect(store.transactions.map((t) => t.id)).toEqual(['nube-1', 'nube-2']);
			// Y la copia local se alinea con la nube.
			const enLocal = JSON.parse(localStorage.getItem('corebalance_transactions')!) as Transaction[];
			expect(enLocal.map((t) => t.id)).toEqual(['nube-1', 'nube-2']);
		});

		it('empatadas a número, gana la nube: unirlas resucitaría lo borrado en otro sitio', async () => {
			localStorage.setItem('corebalance_transactions', JSON.stringify([tx('local-1', 1)]));
			almacen.userData = nube({ updatedAt: '2026-06-01T00:00:00.000Z' });
			almacen.transactions = [tx('nube-1', 1)];

			const store = await iniciarSesion();

			expect(store.transactions.map((t) => t.id)).toEqual(['nube-1']);
		});

		it('con menos transacciones en la nube, alguna no llegó a subir: se unen', async () => {
			localStorage.setItem(
				'corebalance_transactions',
				JSON.stringify([tx('local-1', 1), tx('local-2', 2), tx('local-3', 3)])
			);
			almacen.userData = nube({ updatedAt: '2026-06-01T00:00:00.000Z' });
			almacen.transactions = [tx('nube-1', 1)];

			const store = await iniciarSesion();

			const todas = ['local-1', 'local-2', 'local-3', 'nube-1'];
			expect(store.transactions.map((t) => t.id).sort()).toEqual(todas);
			await esperarGuardado();
			expect(idsEnLaNube()).toEqual(todas);
		});

		it('sin transacciones locales, cualquier cosa que traiga la nube entra', async () => {
			almacen.userData = nube({ updatedAt: '2026-06-01T00:00:00.000Z' });
			almacen.transactions = [tx('nube-1', 1)];

			const store = await iniciarSesion();

			expect(store.transactions.map((t) => t.id)).toEqual(['nube-1']);
		});
	});

	/**
	 * ⚠️ **El caso que estuvo roto en producción durante meses**: las reglas de
	 * Firestore no cubrían `user_transactions/{uid}/items`, así que cada lectura del
	 * libro respondía `Missing or insufficient permissions` y `FirebaseStorage` lo
	 * convertía en `[]`. En un navegador nuevo —donde tampoco hay copia local— eso
	 * dejaba la sesión con el libro a cero y **sin decirlo**: la cartera se veía
	 * correcta y el coste medio, el TWR y el panel fiscal salían de un libro vacío.
	 *
	 * Desde que el libro se fusiona por operación, además **borraría**: sin cambios
	 * pendientes aquí, un libro vacío en la nube deja vacío el de este navegador.
	 */
	describe('una lectura fallida del libro no es un libro vacío', () => {
		it('avisa al usuario, porque el fallo le cambia cifras que va a leer como suyas', async () => {
			localStorage.setItem('corebalance_transactions', JSON.stringify([tx('local-1', 1)]));
			almacen.userData = nube({ updatedAt: '2026-06-01T00:00:00.000Z' });
			almacen.transactions = null;

			const store = await iniciarSesion();

			expect(ui.toasts.some((t) => t.type === 'error')).toBe(true);
			expect(store.transactions.map((t) => t.id)).toEqual(['local-1']);
		});

		it('sin libro aquí ni en la nube, el respaldo falla en vez de decir «no había nada»', async () => {
			almacen.userData = nube({ contribution: 5 });
			almacen.transactions = null;
			const store = await iniciarSesion();

			expect(() => store.respaldo()).toThrow();

			almacen.transactions = [];
			expect((await reabrir()).respaldo().transactions).toEqual([]);
		});

		/** Una cuenta que parece vacía es la señal para subir lo de aquí: no vale confundirla. */
		it('si no se puede leer la cartera, no se escribe nada y el cambio queda pendiente', async () => {
			localStorage.setItem('corebalance_contribution', '50');
			almacen.falla = 'cartera';
			almacen.revNube = 4;
			const store = await iniciarSesion();
			store.updateContribution(60);
			await esperarGuardado();

			expect(almacen.guardados).toEqual([]);
			expect(store.contribution).toBe(60);
			expect(ui.toasts.some((t) => t.type === 'error')).toBe(true);
		});

		it('si no se puede leer el historial, el punto de hoy no sustituye a los demás', async () => {
			vi.stubGlobal(
				'fetch',
				vi.fn(async () => ({
					ok: true,
					json: async () => ({ prices: { [TICKER]: { name: 'x', price: 10, currency: 'EUR', change: 0 } } })
				}))
			);
			almacen.userData = nube({
				holdings: { [TICKER]: { shares: 2, avgCost: 1 } },
				coreAssets: [activo(TICKER)],
				rev: 1
			});
			almacen.historial = [{ date: '2026-01-01', value: 5 }];
			almacen.falla = 'historial';
			const store = await iniciarSesion();
			expect(store.globalCapital).toBe(20);
			expect(almacen.historialesGuardados).toEqual([]);

			// Control: con el historial leído, el punto de hoy se añade detrás.
			almacen.falla = null;
			await store.fetchPrices();
			expect(almacen.historialesGuardados.at(-1)).toHaveLength(2);
		});

		it('una nube vacía de verdad sigue vaciando el libro: es el otro caso', async () => {
			// Control: con `[]` el comportamiento anterior se mantiene intacto. Si este
			// test se pusiera verde con `null` también, el arreglo no distinguiría nada.
			localStorage.setItem('corebalance_transactions', JSON.stringify([]));
			almacen.userData = nube({ updatedAt: '2026-06-01T00:00:00.000Z' });
			almacen.transactions = [];

			const store = await iniciarSesion();

			expect(store.transactions).toEqual([]);
		});
	});

	describe('lo que la carga desde la nube no debe olvidar', () => {
		it('normaliza los activos que llegan de la nube', async () => {
			// ⚠️ Los activos guardados antes de que existieran `instrumentType` e `indexKey`
			// no los traen, y una cartera que llega de la nube **no pasa por la ruta local**.
			// Si aquí no se normaliza, el panel fiscal se queda mudo justo para los usuarios
			// con sesión, que son los que sincronizan.
			almacen.userData = nube({
				updatedAt: '2026-06-01T00:00:00.000Z',
				holdings: {},
				coreAssets: [
					{
						ticker: '0P0001ABCD',
						name: 'Vanguard Global Stock Index Fund',
						isin: '',
						targetWeight: 1,
						color: '#000',
						icon: '📈',
						ter: 0,
						category: 'core'
					}
				]
			});

			const store = await iniciarSesion();

			expect(store.coreAssets[0].instrumentType).toBe('fund');
		});

		it('sanea las posiciones que llegan de la nube', async () => {
			// Es la misma limpieza que se aplica a lo que viene de `localStorage`. ⚠️ Quita el
			// ruido de coma flotante y nada más: con tres decimales, 0,0512 bitcoin volvían
			// convertidos en 0,051.
			almacen.userData = nube({
				updatedAt: '2026-06-01T00:00:00.000Z',
				holdings: { [TICKER]: { shares: 0.1 + 0.2, avgCost: 0.05123456 } }
			});

			const store = await iniciarSesion();

			expect(store.holdings[TICKER].shares).toBe(0.3);
			expect(store.holdings[TICKER].avgCost).toBe(0.05123456);
			expect(store.holdings[TICKER].useLedger).toBe(false);
		});
	});

	/**
	 * ⚠️ **El defecto reportado el 28-ago-2026, y es pérdida de datos silenciosa.**
	 *
	 * Tal y como lo contó el usuario: dos sesiones abiertas con la misma cuenta de Google,
	 * un cambio hecho en el PC, y al ir al móvil «salía el dato antiguo — pero no solo eso,
	 * sino que ese dato antiguo ha machacado al nuevo, y luego en el pc me salía el dato
	 * que tenía en el móvil».
	 *
	 * La causa eran dos agujeros que se sumaban. `loadFromCloud()` se llamaba **desde un
	 * único sitio**, el callback de la sesión, así que una pestaña ya abierta no volvía a
	 * leer la nube nunca; y cualquier guardado suyo subía el documento **entero** desde un
	 * estado de hace horas, sin comprobar si entretanto había cambiado.
	 */
	describe('dos dispositivos a la vez', () => {
		it('una sesión con el estado viejo NO puede pisar lo que escribió la otra', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			const store = await iniciarSesion();
			expect(store.contribution).toBe(100);

			// El PC escribe mientras este móvil sigue abierto: la nube avanza sola.
			almacen.revNube = 9;
			almacen.userData = nube({ contribution: 777, rev: 9 });
			const guardadosAntes = almacen.guardados.length;

			store.updateContribution(555);
			await esperarGuardado();

			// Lo que NO puede pasar: que el 555 de esta sesión llegue a la nube.
			expect(almacen.guardados.length).toBe(guardadosAntes);
			expect(almacen.revNube).toBe(9);
		});

		it('y en vez de callarse, recarga y lo dice', async () => {
			const avisos = vi.spyOn(ui, 'addToast');
			almacen.userData = nube({ contribution: 100, rev: 4 });
			const store = await iniciarSesion();

			// El otro dispositivo dejó la nube en la revisión 9 con otra aportación.
			almacen.revNube = 9;
			almacen.userData = nube({ contribution: 777, rev: 9, updatedAt: '2026-06-01T00:00:00.000Z' });

			store.updateContribution(555);
			await esperarGuardado();

			expect(store.contribution).toBe(777);
			/*
			 * Se comprueba el tipo del aviso y no su texto: en esta suite i18n no está
			 * arrancado y `LL` devuelve cadena vacía, así que afirmar sobre el texto sería
			 * una aserción que no puede fallar por el motivo que dice. Que el aviso exista
			 * es lo que decide si el usuario se entera, y eso sí se puede medir aquí.
			 */
			expect(avisos).toHaveBeenCalledWith(expect.anything(), 'info');
			// Y el 555 no se ha tirado.
			expect(store.copiasApartadas[0].respaldo.contribution).toBe(555);
		});

		/** Lo que se perdía de verdad: la recarga no aplicaba nada y **este** cambio pisaba al otro. */
		it('el cambio siguiente a un conflicto sale de lo que dejó el otro dispositivo', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			almacen.revNube = 4;
			const store = await iniciarSesion();

			almacen.revNube = 9;
			almacen.userData = nube({
				holdings: { [TICKER]: { shares: 5, avgCost: 1 } },
				rev: 9,
				updatedAt: '2026-06-01T00:00:00.000Z'
			});
			store.updateContribution(555);
			await esperarGuardado();
			store.updateContribution(600);
			await esperarGuardado();

			expect(almacen.userData.contribution).toBe(600);
			expect(almacen.userData.holdings[TICKER].shares).toBe(5);
		});

		/**
		 * La otra mitad: sin esto la guarda solo convierte la pérdida en un aviso, y el
		 * usuario seguiría mirando datos viejos hasta recargar a mano.
		 */
		it('un cambio del otro dispositivo llega solo, sin recargar la página', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			const store = await iniciarSesion();

			expect(almacen.alCambiar).not.toBeNull();
			await desdeOtroDispositivo({ contribution: 777, rev: 5 }, [tx('suya', 1)]);

			expect(store.contribution).toBe(777);
			expect(store.transactions.map((t) => t.id)).toEqual(['suya']);
		});

		/**
		 * ⚠️ El aviso traía la cartera y no el libro, y guardar mandaba la lista entera borrando
		 * lo que no estuviera: la compra apuntada en el móvil duraba hasta que el PC tocaba algo.
		 */
		it('guardar aquí no borra la operación que apuntó el otro', async () => {
			almacen.userData = nube({ rev: 4 });
			almacen.revNube = 4;
			almacen.transactions = [tx('a', 1), tx('b', 2)];
			const store = await iniciarSesion();
			await desdeOtroDispositivo({ rev: 5 }, [tx('a', 1), tx('b', 2), tx('suya', 3)]);

			store.transactions = [...store.transactions.filter((t) => t.id !== 'b'), tx('mia', 4)];
			store.updateContribution(10);
			await esperarGuardado();

			expect(idsEnLaNube()).toEqual(['a', 'mia', 'suya']);
		});

		it('si los dos apuntan a la vez, quedan las dos operaciones', async () => {
			almacen.userData = nube({ rev: 4 });
			almacen.revNube = 4;
			almacen.transactions = [tx('a', 1)];
			const store = await iniciarSesion();

			// El otro escribe y el aviso no ha llegado todavía.
			almacen.userData = nube({ rev: 5 });
			almacen.revNube = 5;
			almacen.transactions = [tx('a', 1), tx('suya', 2)];
			store.transactions = [...store.transactions, tx('mia', 3)];
			store.updateContribution(0);
			await esperarGuardado();
			await esperarGuardado();

			expect(idsEnLaNube()).toEqual(['a', 'mia', 'suya']);
			expect(store.transactions.map((t) => t.id)).toEqual(['a', 'suya', 'mia']);
		});

		it('lo que se estaba tecleando cuando llega el aviso se aparta, no desaparece', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			almacen.revNube = 4;
			const store = await iniciarSesion();

			store.updateContribution(555);
			await desdeOtroDispositivo({ contribution: 777, rev: 5 });

			expect(store.contribution).toBe(777);
			expect(store.copiasApartadas[0].respaldo.contribution).toBe(555);
		});

		/**
		 * ⚠️ Firestore reenvía instantáneas, y reaplicar una que no trae nada nuevo pisaría
		 * lo que el usuario esté escribiendo en ese instante con un estado idéntico pero
		 * llegado tarde.
		 */
		it('una instantánea que no avanza la revisión se ignora', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			const store = await iniciarSesion();

			await desdeOtroDispositivo({ contribution: 777, rev: 4 });

			expect(store.contribution).toBe(100);
		});

		/** El aviso de una escritura propia puede llegar antes que su respuesta. */
		it('lo que se toca mientras se guarda no se toma por un conflicto con uno mismo', async () => {
			almacen.userData = nube({ rev: 4 });
			almacen.revNube = 4;
			const store = await iniciarSesion();
			almacen.antesDeConfirmar = () => {
				almacen.alCambiar!(almacen.userData!);
				store.updateContribution(2);
			};

			store.updateContribution(1);
			await esperarGuardado();
			await esperarGuardado();

			expect(store.contribution).toBe(2);
			expect(store.copiasApartadas).toEqual([]);
			expect(almacen.userData.contribution).toBe(2);
		});

		it('la escritura declara la revisión que se leyó al entrar', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			almacen.revNube = 4;
			const store = await iniciarSesion();

			store.updateContribution(555);
			await esperarGuardado();

			expect(almacen.revsEsperadas).toContain(4);
			expect(almacen.revNube).toBe(5);
		});
	});

	describe('de quién es lo que hay en este navegador', () => {
		/** Probar la app en un ordenador nuevo y entrar después sustituía la cartera de verdad. */
		it('lo hecho sin sesión no pisa la cuenta: se aparta', async () => {
			const store = await abrir();
			await almacen.callback!(null);
			store.updateContribution(1);
			store.transactions = [tx('prueba', 1)];
			store.updateContribution(2);

			almacen.userData = nube({ contribution: 500, rev: 3, updatedAt: '2026-01-01T00:00:00.000Z' });
			almacen.revNube = 3;
			almacen.transactions = [tx('buena', 1)];
			await almacen.callback!({ uid: 'u1' });
			await esperarGuardado();

			expect(store.contribution).toBe(500);
			expect(almacen.guardados).toEqual([]);
			expect(idsEnLaNube()).toEqual(['buena']);
			expect(store.copiasApartadas[0].respaldo.transactions?.[0].id).toBe('prueba');
		});

		it('y si la cuenta está vacía, la estrena', async () => {
			const store = await abrir();
			await almacen.callback!(null);
			store.transactions = [tx('primera', 1)];
			store.updateContribution(2);
			await almacen.callback!({ uid: 'u1' });
			await esperarGuardado();

			expect(almacen.userData?.contribution).toBe(2);
			expect(idsEnLaNube()).toEqual(['primera']);
		});

		it('los datos de otra cuenta ni se suben ni se enseñan', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			almacen.revNube = 4;
			almacen.transactions = [tx('de-u1', 1)];
			const primera = await iniciarSesion('u1');
			almacen.falla = 'cartera';
			primera.updateContribution(101);

			almacen.falla = null;
			almacen.userData = null;
			almacen.revNube = null;
			almacen.transactions = [];
			const store = await reabrir('u2');
			await esperarGuardado();

			expect(store.contribution).toBe(0);
			expect(store.transactions).toEqual([]);
			expect(almacen.guardados.filter((g) => g.userId === 'u2')).toEqual([]);
			// Se guardó, pero sólo la ve quien es su dueño.
			expect(store.copiasApartadas).toEqual([]);
			expect(localStorage.getItem('corebalance_copias')).toContain('"u1"');
		});
	});

	/** El TER lo completa la app con los precios. Contado como cambio, abrirla era «lo último». */
	it('abrir la app no cuenta como haber tocado la cartera', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({
				ok: true,
				json: async () => ({ prices: { [TICKER]: { name: 'x', price: 10, currency: 'EUR', change: 0, ter: 0.002 } } })
			}))
		);
		almacen.userData = nube({ coreAssets: [activo(TICKER)], rev: 4 });
		almacen.revNube = 4;
		const store = await iniciarSesion();
		await esperarGuardado();

		expect(store.coreAssets[0].ter).toBe(0.002);
		expect(almacen.guardados).toEqual([]);
	});

	describe('lo que no llegó a subir sobrevive a cerrar la pestaña', () => {
		it('una operación añadida y otra borrada se suben al volver', async () => {
			almacen.userData = nube({ rev: 4 });
			almacen.revNube = 4;
			almacen.transactions = [tx('a', 1), tx('b', 2)];
			const store = await iniciarSesion();
			store.transactions = [tx('a', 1), tx('nueva', 3)];
			store.updateContribution(9);

			// Se cierra antes de los 300 ms: nada ha subido.
			expect(almacen.guardados).toEqual([]);
			const otra = await reabrir();
			await esperarGuardado();

			expect(otra.contribution).toBe(9);
			expect(idsEnLaNube()).toEqual(['a', 'nueva']);
		});
	});

	describe('cerrar sesión', () => {
		beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

		it('sube lo pendiente y no deja nada de la persona, pero sí sus preferencias', async () => {
			almacen.userData = nube({ rev: 4 });
			almacen.revNube = 4;
			const store = await iniciarSesion();
			localStorage.setItem('corebalance_holding_edits', '[]');
			localStorage.setItem('csv_mapping_abc', '{}');
			localStorage.setItem('corebalance_theme', 'light');
			store.updateContribution(9);

			expect(await store.logout()).toBe(true);
			await esperarGuardado();

			expect(almacen.userData.contribution).toBe(9);
			expect(Object.keys(localStorage)).toEqual(['corebalance_theme']);
		});

		it('si no han podido subir, no cierra hasta que se le insiste', async () => {
			almacen.userData = nube({ rev: 4 });
			almacen.revNube = 4;
			almacen.falla = 'cartera';
			const store = await iniciarSesion();
			store.updateContribution(9);
			// Sin marca todavía: la primera lectura falló y no se sabe de quién es la copia.
			localStorage.setItem('corebalance_sync', JSON.stringify({ uid: 'u1', rev: 4, pendiente: true, libro: null }));
			const otra = await reabrir();

			expect(await otra.logout()).toBe(false);
			expect(localStorage.getItem('corebalance_contribution')).toBe('9');
			expect(await otra.logout(true)).toBe(true);
			expect(Object.keys(localStorage)).toEqual([]);
		});
	});

	describe('la demo no toca la cuenta', () => {
		it('entrar en la demo con un cambio en camino no sube la cartera de ejemplo', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			almacen.revNube = 4;
			const store = await iniciarSesion();
			store.updateContribution(9);
			store.loadDemoData();
			await esperarGuardado();
			expect(almacen.guardados).toEqual([]);

			// Al salir, lo que estaba en camino sigue su curso.
			store.exitDemo();
			await esperarGuardado();
			expect(almacen.userData.contribution).toBe(9);
			expect(almacen.historialesGuardados).toEqual([]);
		});
	});

	describe('restaurar un respaldo', () => {
		/** Guardaba con la fecha y la revisión del fichero, y la carga siguiente lo deshacía. */
		it('se queda después de recargar, y las operaciones que no trae desaparecen', async () => {
			almacen.userData = nube({ contribution: 100, rev: 4 });
			almacen.revNube = 4;
			almacen.transactions = [tx('posterior', 9)];
			const store = await iniciarSesion();

			store.restaurar({
				v: 1,
				assets: { coreAssets: [activo(TICKER)], satelliteAssets: [], stockAssets: [] },
				holdings: { [TICKER]: { shares: 3, avgCost: 1 } },
				contribution: 42,
				transactions: [tx('antigua', 1)]
			});
			await esperarGuardado();
			const otra = await reabrir();

			expect(otra.contribution).toBe(42);
			expect(otra.holdings[TICKER].shares).toBe(3);
			expect(idsEnLaNube()).toEqual(['antigua']);
			// Y lo que había antes de restaurar se puede recuperar.
			expect(otra.copiasApartadas[0].respaldo.contribution).toBe(100);
		});
	});
});
