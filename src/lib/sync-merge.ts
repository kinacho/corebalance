import type { Transaction } from '$lib/types';
import type { UserData } from '$lib/db/types';

/**
 * Quién manda cuando el navegador y la nube no dicen lo mismo.
 *
 * Son funciones puras y viven fuera del store por la razón de siempre en este repo: **deciden
 * algo**, y lo que deciden es si se borran datos del usuario. Dentro de `loadFromCloud()` cada
 * camino —el arranque, un conflicto, el aviso de otro dispositivo— tenía su propio criterio, y
 * en tres de los cuatro se perdía trabajo.
 */

/**
 * Lo que este navegador recuerda de su relación con la nube. Vive en `localStorage`.
 *
 * ⚠️ **Existe porque comparar fechas no responde a la pregunta.** `updatedAt` dice cuándo se
 * tocó algo según el reloj de ese aparato; lo que hace falta saber es de quién son estos datos,
 * qué revisión tenían debajo y si se llegaron a subir.
 */
export interface MetaSync {
	/** La cuenta a la que pertenece la copia local. `null`: se hizo sin sesión. */
	uid: string | null;
	/** Última revisión de la nube que esta copia tenía debajo. */
	rev: number | null;
	/** Hay cambios que no consta que hayan subido. */
	pendiente: boolean;
	/** Qué cambió en el libro. `null`: no se sabe, y entonces no se borra nada. */
	libro: CambiosDelLibro | null;
}

/** Los cambios del libro **por operación**, no por estado. */
export interface CambiosDelLibro {
	/** Ids de las operaciones añadidas o editadas. */
	guardar: string[];
	/** Ids de las borradas aquí a propósito. */
	borrar: string[];
}

export const SIN_CAMBIOS: CambiosDelLibro = { guardar: [], borrar: [] };

/** Lee la marca guardada. Cualquier cosa que no sea una marca es «no hay marca». */
export function leerMeta(texto: string | null): MetaSync | null {
	if (!texto) return null;
	try {
		const m = JSON.parse(texto);
		if (!m || typeof m !== 'object' || !('uid' in m)) return null;
		const ids = (v: unknown) =>
			Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
		return {
			uid: typeof m.uid === 'string' ? m.uid : null,
			rev: typeof m.rev === 'number' ? m.rev : null,
			pendiente: m.pendiente === true,
			libro: m.libro ? { guardar: ids(m.libro.guardar), borrar: ids(m.libro.borrar) } : null
		};
	} catch {
		return null;
	}
}

/**
 * Qué hacer con la copia local al abrir sesión.
 *
 * - `nube`: adoptar la nube; la local no tenía nada que no hubiera subido.
 * - `nube-con-copia`: adoptar la nube y **guardar antes la local**, que sí tenía algo.
 * - `subir`: la local es la continuación de lo que hay en la nube.
 * - `vaciar`: la local es de otra cuenta y ésta no tiene nada: ni se enseña ni se sube.
 */
export type Decision = 'nube' | 'nube-con-copia' | 'subir' | 'vaciar';

export function decidirCarga(datos: {
	meta: MetaSync | null;
	uid: string;
	/** `null`: la cuenta no tiene ningún documento. Una lectura **fallida** no puede llegar aquí. */
	nube: { rev: number | null } | null;
	hayLocal: boolean;
	/** ¿Dicen lo mismo las dos copias? Evita guardar una copia, y avisar, por nada. */
	iguales: boolean;
	/** Sólo decide si no hay marca. Ver abajo. */
	localMasReciente: boolean;
}): Decision {
	const { meta, uid, nube, hayLocal, iguales, localMasReciente } = datos;
	const deOtraCuenta = meta !== null && meta.uid !== null && meta.uid !== uid;

	if (!nube) {
		if (deOtraCuenta) return 'vaciar';
		return hayLocal ? 'subir' : 'nube';
	}

	/*
	 * Sin marca: un navegador que viene de una versión anterior a la 1.24. Es la única vez que
	 * se compara la hora, y vale porque la nube se escribe **después** que el navegador: si la
	 * local es más reciente, es que su guardado no llegó. Al terminar ya habrá marca.
	 */
	if (!meta) return localMasReciente ? 'subir' : 'nube';

	if (deOtraCuenta) return 'nube';

	// ⚠️ Una cartera hecha sin sesión **nunca pisa la de la cuenta**, por reciente que sea.
	// Antes ganaba siempre, porque se había tocado hacía un momento: bastaba con probar la app
	// en un ordenador nuevo e iniciar sesión después para sustituir la cartera de verdad.
	if (meta.uid === null) return hayLocal && !iguales ? 'nube-con-copia' : 'nube';

	if (!meta.pendiente) return 'nube';
	if (meta.rev === nube.rev) return 'subir';
	return iguales ? 'nube' : 'nube-con-copia';
}

/**
 * Qué cambios del libro local van encima del de la nube. `null`: no se sabe, y se unen los dos.
 *
 * Lo que es de otra cuenta, o se hizo sin sesión y no estrena la cuenta, no entra: mezclaría las
 * operaciones de dos carteras.
 */
export function cambiosQueAplicar(d: {
	meta: MetaSync | null;
	uid: string;
	decision: Decision;
	/** ¿Tiene la cuenta algún documento? */
	hayNube: boolean;
	pendientes: CambiosDelLibro | null;
	enLocal: number;
	enNube: number;
}): CambiosDelLibro | null {
	if (!d.hayNube) return d.decision === 'subir' ? null : SIN_CAMBIOS;
	if (d.meta?.uid === d.uid) return d.meta.pendiente ? d.pendientes : SIN_CAMBIOS;
	if (d.decision === 'subir') return null;
	// Sin marca y con la nube más reciente: si aquí hay más operaciones es que alguna no subió.
	// Si no, unir resucitaría las que se borraron desde otro dispositivo.
	return !d.meta && d.enLocal > d.enNube ? null : SIN_CAMBIOS;
}

/** Representación comparable de una operación, sin depender del orden de sus claves. */
function huella(t: Transaction): string {
	return JSON.stringify(t, Object.keys(t).sort());
}

/** Lo que el libro tenía la última vez que coincidió con la nube: id → contenido. */
export type BaseDelLibro = Map<string, string>;

export function baseDe(libro: Transaction[]): BaseDelLibro {
	return new Map(libro.map((t) => [t.id, huella(t)]));
}

/**
 * Reconstruye la base a partir de la copia local y de los cambios que quedaron sin subir.
 *
 * Las operaciones pendientes entran con una huella imposible: así `cambiosDelLibro` las sigue
 * viendo como cambios, y una borrada sigue constando como borrada.
 */
export function baseConPendientes(libro: Transaction[], cambios: CambiosDelLibro): BaseDelLibro {
	const base = baseDe(libro);
	for (const id of [...cambios.guardar, ...cambios.borrar]) base.set(id, '');
	return base;
}

/** Qué ha cambiado en el libro desde la base. */
export function cambiosDelLibro(base: BaseDelLibro, actual: Transaction[]): CambiosDelLibro {
	const ids = new Set(actual.map((t) => t.id));
	return {
		guardar: actual.filter((t) => base.get(t.id) !== huella(t)).map((t) => t.id),
		borrar: [...base.keys()].filter((id) => !ids.has(id))
	};
}

export function hayCambios(c: CambiosDelLibro): boolean {
	return c.guardar.length > 0 || c.borrar.length > 0;
}

/**
 * El libro resultante: el de la nube con los cambios de aquí encima.
 *
 * ⚠️ **Se fusionan operaciones y no estados**, y esa es toda la diferencia. Antes el
 * dispositivo mandaba su lista entera y se borraba de la nube lo que no estuviera en ella: una
 * compra apuntada en el móvil desaparecía en cuanto el PC, que no se había enterado, guardaba
 * cualquier cosa. Que falte una operación aquí no significa que se haya borrado aquí.
 *
 * Con `cambios` a `null` —no se sabe qué se tocó— el resultado es la unión: puede resucitar
 * algo borrado en otro sitio, que se ve y se vuelve a borrar. Lo contrario no tiene arreglo.
 */
export function fusionarLibro(
	nube: Transaction[],
	local: Transaction[],
	cambios: CambiosDelLibro | null
): Transaction[] {
	const guardar = cambios && new Set(cambios.guardar);
	const borrar = new Set(cambios?.borrar);
	const resultado = new Map<string, Transaction>();
	for (const t of nube) if (!borrar.has(t.id)) resultado.set(t.id, t);
	for (const t of local) if (!guardar || guardar.has(t.id)) resultado.set(t.id, t);
	// El mismo orden que devuelve Firestore, para que cargar y fusionar no se distingan.
	return [...resultado.values()].sort((a, b) => a.date - b.date);
}

type Contenido = Pick<
	UserData,
	'holdings' | 'contribution' | 'coreAssets' | 'satelliteAssets' | 'stockAssets'
>;

/** JSON con las claves ordenadas a cualquier profundidad y sin los `undefined`. */
function canonico(valor: unknown): string {
	return JSON.stringify(valor, (_clave, v) =>
		v && typeof v === 'object' && !Array.isArray(v)
			? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
			: v
	);
}

/** ¿Son la misma cartera? La privacidad no cuenta: es una preferencia, no un dato. */
export function mismaCartera(a: Contenido, b: Contenido): boolean {
	const de = (c: Contenido) =>
		canonico([c.holdings, c.contribution, c.coreAssets, c.satelliteAssets, c.stockAssets]);
	return de(a) === de(b);
}
