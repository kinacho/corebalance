import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { opcionesKit } from './kit.config.js';

// SvelteKit sólo deja importar `$lib/server` desde una prueba con esto puesto. Lo pone la CLI de
// Vitest, pero Stryker arranca Vitest por dentro y no: su ronda moría antes de mutar nada con
// «An impossible situation occurred» en cuanto una prueba de la API tocaba un módulo mutado.
process.env.TEST ??= 'true';

export default defineConfig({
	plugins: [sveltekit(opcionesKit())],
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
		globals: true,
		environment: 'jsdom',
		setupFiles: ['./src/setupTest.ts'],
		env: {
			SSR: ''
		},
		resolveSnapshotPath: (testPath, snapExtension) => testPath + snapExtension,

		/**
		 * Cobertura **solo de los módulos donde equivocarse cuesta dinero al usuario**, y
		 * con umbrales de trinquete.
		 *
		 * No hay un porcentaje global a propósito: un 80 % de escaparate sobre 147 ficheros
		 * mezcla el motor fiscal con los componentes de la landing y no dice nada de
		 * ninguno. Estos seis son puros, sin E/S, y son los que calculan lo que el usuario
		 * va a declarar a Hacienda o a comprar.
		 *
		 * Los umbrales son **la medida de hoy redondeada hacia abajo**, no una aspiración:
		 * así el trinquete solo puede subir —un cambio que deje código nuevo sin probar
		 * rompe— y no hay que negociar con un número inventado. Medido el 6-ago-2026:
		 * fiscal 96,29/95,12 · rebalance 97,19/86,25 · traspaso 96,40/83,54 ·
		 * lookthrough 96,55/84,05 · treemap 92,06/91,17 · instrument-type 90,00/92,10
		 * (sentencias/ramas).
		 *
		 * ⚠️ La cobertura dice qué líneas se ejecutan, **no si alguien comprobó el
		 * resultado**. Un test sin aserciones da 100 %. Para eso están la guardia de
		 * `scripts/test-quality.mjs` y el mutation testing; los tres miden cosas distintas
		 * y ninguno sustituye a los otros.
		 */
		coverage: {
			provider: 'v8',
			include: [
				'src/lib/fiscal.ts',
				'src/lib/traspaso.ts',
				'src/lib/rebalance.ts',
				'src/lib/ledger.ts',
				'src/lib/lookthrough.ts',
				'src/lib/concentracion.ts',
				'src/lib/treemap.ts',
				'src/lib/instrument-type.ts',
				// La frase de arriba del dashboard y lo que escribe en el libro.
				'src/lib/respuesta-del-mes.ts',
				'src/lib/aportacion-libro.ts',
				'src/lib/cuadrar.ts',
				'src/lib/calendario.ts',
				'src/lib/senal.ts',
				'src/lib/movil.ts',
				// Sacado de `ManageAssets.svelte` el 7-ago-2026: decide los `targetWeight`,
				// que son la entrada de `calculateRebalance()`.
				'src/lib/weights.ts',
				// Añadido el 19-ago-2026 al reescribirlo: decide el icono de cada activo, y su
				// versión anterior no tenía un solo test — cuatro de cinco activos de una cartera
				// real llevaban el icono equivocado, dos de ellos un escudo de «defensivo» sobre
				// un indexado global.
				'src/lib/asset-icon.ts',
				// Añadidos el 7-ago-2026. No son «módulos de dinero» puros como los de
				// arriba, pero fallan igual de caro y más callado: un precio malo no da
				// error en ninguna parte, se convierte en una desviación mal calculada y
				// acaba siendo un consejo de rebalanceo equivocado.
				'src/routes/api/prices/priceHelpers.ts',
				'src/routes/api/prices/+server.ts',
				'src/routes/api/prices/cacheFt.ts',
				// Añadidos el 9-ago-2026, tras la revisión del subsistema de importación (15
				// defectos, casi todos «el mismo predicado escrito varias veces y arreglado en
				// una sola copia»). Es la ruta de alta de la mayoría de carteras reales y su
				// salida se convierte en transacciones → `ledger.ts` → `fiscal.ts`: una
				// cantidad, una fecha o un signo mal parseados no dan error en ninguna parte,
				// se convierten en una plusvalía inventada. Era invisible a las cuatro
				// guardias mecánicas del repo.
				'src/lib/importers/parsers.ts',
				'src/lib/importers/csv-utils.ts',
				'src/lib/importers/aggregator.ts',
				// Añadidos el 28-ago-2026 con el paso de dirección. Los dos deciden dinero:
				// `direccion.ts` calcula por FIFO el valor de adquisición que viaja en un
				// traspaso, y `ledger-import.ts` es quien lo escribe en el libro. Un coste
				// heredado equivocado no da error en ninguna parte — se convierte en la
				// plusvalía que el usuario declarará dentro de unos años.
				'src/lib/importers/direccion.ts',
				'src/lib/importers/ledger-import.ts',
				// Añadido el 10-ago-2026. No calcula nada, pero es **dónde escribe cada usuario
				// en cada cambio**, y sus dos operaciones destructivas no tenían red: hasta hoy
				// `importAllData({history: []})` vaciaba las cuatro tablas sin restaurar nada.
				// `db/index.test.ts` no lo cubría porque lo mockea: prueba el selector de
				// backend, no el almacenamiento.
				'src/lib/db/LocalDBStorage.ts',
				// Añadidos el 10-ago-2026. Son las dos rentabilidades que el usuario lee como
				// suyas —«tus activos rindieron X»— y el rango del que se afirman. Estaban fuera
				// de todo trinquete, y así fue como `twrPeriod` acabó incluyendo días estimados
				// (13,33 % contra un 2,00 % real) y como los rangos `YTD` y `Todo` dejaron de
				// avisar de que enseñan un mes.
				'src/lib/history/performance.ts',
				'src/lib/history/range.ts',
				// Añadidos el 30-dic-2026: colocan cada precio en su día y deciden qué se suma, qué se
				// repite y qué se conserva al volver a importar. Un error ahí no falla, se dibuja.
				'src/lib/history/dias.ts',
				'src/lib/history/serie.ts',
				'src/lib/history/timeline.ts',
				'src/lib/history/comparacion.ts',
				'src/lib/crisis.ts',
				'src/lib/importers/orden.ts',
				'src/lib/importers/fusion.ts',
				'src/lib/importers/fichero.ts',
				// Añadidos el 10-ago-2026. Los dos deciden algo y los dos nacieron de un
				// defecto: `asset-label.ts` decide qué se lee en cada celda del mapa —y su
				// trabajo es justo que dos fondos de la misma gestora no acaben con el mismo
				// rótulo—, y `modal-lock.ts` decide si la página se queda usable al cerrar un
				// modal, que era el defecto de escribirlo cinco veces a mano.
				'src/lib/asset-label.ts',
				'src/lib/modal-lock.ts',
				// Añadido el 10-ago-2026. Es el códec del traspaso entre dispositivos y
				// **decide qué se escribe encima de la cartera del usuario** a partir de una
				// URL que cualquiera puede haber tocado: si `decodeSyncPayload` deja pasar
				// basura, se importa basura. Su emisor no tenía receptor y por tanto tampoco
				// tenía test.
				'src/lib/sync-payload.ts',
				// Añadidos el 29-dic-2026: deciden qué versión de la cartera sobrevive cuando dos
				// no coinciden, y qué se acepta al restaurar un fichero.
				'src/lib/sync-merge.ts',
				'src/lib/respaldo.ts'
			],
			reporter: ['text', 'json-summary'],
			thresholds: {
				// Medidos al nacer, 10-ago-2026. Las dos ramas que le faltan a `modal-lock`
				// son los `typeof document !== 'undefined'` en su lado falso: no hay forma de
				// no tener `document` en jsdom, y la guarda existe por el SSR.
				'src/lib/asset-label.ts': { statements: 93, branches: 92, functions: 100 },
				'src/lib/modal-lock.ts': { statements: 100, branches: 75, functions: 100 },
				/**
				 * Medido al nacer, 10-ago-2026: 100 en las cuatro. Nota para quien lea el
				 * informe de texto y no lo encuentre: el reporter de v8 **omite de la tabla
				 * los ficheros que están al 100 %**, así que «no aparece» no significa «no
				 * está instrumentado». Se comprueba en `coverage/coverage-summary.json`.
				 */
				'src/lib/sync-payload.ts': { statements: 100, branches: 100, functions: 100 },
				// Medidos al nacer, 29-dic-2026.
				'src/lib/sync-merge.ts': { statements: 100, branches: 98, functions: 100 },
				'src/lib/respaldo.ts': { statements: 100, branches: 100, functions: 100 },
				// Subido el 6-ago-2026 al matar mutantes del motor fiscal: 96,29/95,12 → 98,75/97,56.
				'src/lib/fiscal.ts': { statements: 98, branches: 97, functions: 100 },
				// Extraído del store el 6-ago-2026; medido al nacer.
				'src/lib/ledger.ts': { statements: 100, branches: 88, functions: 100 },
				/**
				 * Subido el 6-ago-2026 al matar mutantes del motor fiscal: 96,40/83,54 →
				 * 98,20/89,87.
				 *
				 * ⚠️ **Bajado a 88 el 27-ago-2026, y es la única vez que este fichero baja un
				 * suelo, así que aquí está el motivo.** No se ha dejado de probar nada:
				 * `classifyMove` **salió de este fichero** a `instrument-type.ts`, donde tiene
				 * su segundo consumidor (`traspaso-libro.ts`), y sus ramas se fueron con ella.
				 * Eso cambia el denominador —de 89,87 a 88,73 medido— sin que ninguna línea
				 * quede sin cubrir.
				 *
				 * El rigor total **sube**, que es lo que hay que comprobar antes de aceptar una
				 * bajada: las ramas aterrizan en `instrument-type.ts`, cuyo suelo es
				 * 100/100/100, o sea más estricto que el 89 de aquí. Comprobado en
				 * `coverage/coverage-summary.json`, que es donde se ven los ficheros al 100 %
				 * porque el reporter de texto los omite de la tabla.
				 */
				'src/lib/traspaso.ts': { statements: 98, branches: 88, functions: 100 },
				// Subido el 6-ago-2026 al matar los mutantes del reparto: 97,19/86,25 → 100/97,22.
				'src/lib/rebalance.ts': { statements: 100, branches: 97, functions: 100 },
				'src/lib/lookthrough.ts': { statements: 96, branches: 84, functions: 100 },
				/**
				 * Medido al nacer, 18-ago-2026: 96,47/88,46/100. Las ramas que faltan son
				 * cuatro guardas contra un dataset mal formado —un peso a cero, una clave de
				 * empresa que no existe, un índice sin nombre— y no son inalcanzables sino
				 * **redundantes**: los tests de integridad de `concentracion.test.ts` prohíben
				 * ese estado, así que se pondrían rojos antes de que este código llegara a
				 * correr. Se quedan porque el dataset se edita a mano.
				 */
				'src/lib/concentracion.ts': { statements: 96, branches: 88, functions: 100 },
				'src/lib/treemap.ts': { statements: 92, branches: 91, functions: 88 },
				// Subido el 6-ago-2026 con la tabla por señal: 90,00/92,10 → 100/100.
				'src/lib/instrument-type.ts': { statements: 100, branches: 100, functions: 100 },
				// Medido al nacer la suite, 19-ago-2026: 100 en las cuatro.
				'src/lib/asset-icon.ts': { statements: 100, branches: 100, functions: 100 },
				// Medido al nacer, 7-ago-2026.
				'src/lib/weights.ts': { statements: 100, branches: 93, functions: 100 },
				// Subido el 29-dic-2026 al sustituir el `setTimeout` que abortaba a mano por
				// `AbortSignal.timeout`: era el único código que ningún test ejecutaba.
				'src/routes/api/prices/priceHelpers.ts': { statements: 100, branches: 97, functions: 100 },
				'src/routes/api/prices/cacheFt.ts': { statements: 100, branches: 100, functions: 100 },
				// El endpoint es el más bajo de la lista y es honesto que lo sea: le quedan
				// sin cubrir el troceado en lotes, el fallback de YTD para ETPs de cripto y
				// la rama de Redis, que necesitan otro arnés.
				'src/routes/api/prices/+server.ts': { statements: 85, branches: 69, functions: 93 },
				/**
				 * Medidos al añadirlos, 9-ago-2026, y **con `training/` apartado**: los dos tests
				 * de integración con CSV reales se omiten en CI y en cualquier clon limpio, así
				 * que medir en la máquina del autor daba `parsers.ts` once puntos más alto y el
				 * trinquete habría roto en el primer push. El suelo es lo que mide CI.
				 *
				 * `parsers.ts` es con diferencia el más bajo de la lista y es honesto que lo sea:
				 * son seis parsers de bróker y sólo cuatro tienen fixture sintético. Sube cuando
				 * alguien añada casos, que es justo para lo que sirve un trinquete.
				 */
				'src/lib/importers/parsers.ts': { statements: 62, branches: 54, functions: 76 },
				'src/lib/importers/csv-utils.ts': { statements: 96, branches: 93, functions: 100 },
				'src/lib/importers/aggregator.ts': { statements: 91, branches: 70, functions: 100 },
				/*
				 * Medidos al nacer, 28-ago-2026, redondeados hacia abajo como el resto: el
				 * trinquete solo puede apretarse. Lo único que `direccion.ts` no ejerce es su
				 * `crypto.randomUUID` por defecto —los tests inyectan ids para poder afirmar
				 * sobre ellos— y en `ledger-import.ts` quedan cuatro ramas de guardas.
				 */
				'src/lib/importers/direccion.ts': { statements: 95, branches: 87, functions: 94 },
				'src/lib/importers/ledger-import.ts': { statements: 98, branches: 91, functions: 90 },
				/**
				 * Medido al nacer la suite, 10-ago-2026. Las ramas se quedan en 67 y es honesto
				 * que se queden: la mitad son los `if (!localDB) return` de cada método, que sólo
				 * se toman durante el SSR, y la suite fuerza `browser: true` porque sin eso
				 * `localDB` es `null` y no hay almacenamiento que probar. Esa rama ya la ejercita
				 * `db/index.test.ts` con su backend pelado, que es donde tiene sentido.
				 */
				'src/lib/db/LocalDBStorage.ts': { statements: 83, branches: 67, functions: 100 },
				// Medidos al añadirlos, 10-ago-2026.
				'src/lib/history/performance.ts': { statements: 94, branches: 90, functions: 100 },
				'src/lib/history/range.ts': { statements: 100, branches: 95, functions: 100 },
				// Medidos al nacer, 30-dic-2026, con `training/` apartado como en CI.
				'src/lib/history/dias.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/history/serie.ts': { statements: 99, branches: 95, functions: 95 },
				'src/lib/history/timeline.ts': { statements: 95, branches: 93, functions: 100 },
				'src/lib/history/comparacion.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/crisis.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/respuesta-del-mes.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/senal.ts': { statements: 100, branches: 95, functions: 100 },
				'src/lib/movil.ts': { statements: 98, branches: 94, functions: 100 },
				'src/lib/calendario.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/cuadrar.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/aportacion-libro.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/importers/orden.ts': { statements: 100, branches: 100, functions: 100 },
				'src/lib/importers/fusion.ts': { statements: 100, branches: 97, functions: 100 },
				'src/lib/importers/fichero.ts': { statements: 96, branches: 85, functions: 95 }
			}
		}
	},
	resolve: {
		conditions: ['mode=browser', 'browser']
	}
});
