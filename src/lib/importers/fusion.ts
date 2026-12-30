import { esEntradaDeTraspaso, esSalidaDeTraspaso, type Transaction } from '$lib/types';
import { DAY_MS, diaDeOperacion } from '$lib/history/dias';

/**
 * Junta las operaciones de un fichero con las que ya hay en el libro, sin contar ninguna dos veces.
 *
 * ⚠️ **Existe porque importar el mismo CSV dos veces doblaba la cartera.** Las operaciones se
 * añadían a las que hubiera, y descargarse el extracto cada mes y volver a subirlo —que es lo que
 * hace cualquiera que lleve su cartera así— convertía veinte participaciones en cuarenta, sin un
 * aviso y con la pantalla diciendo «Actualizar».
 *
 * No sustituye el libro entero por el fichero, que sería lo fácil: el fichero puede traer solo los
 * últimos meses, y ahí el resto está únicamente en el libro. Tampoco borra lo apuntado a mano ni
 * las comisiones que alguien haya añadido a una operación importada.
 *
 * No toca el store ni lee el reloj: decide cuántas participaciones tienes.
 */

export interface Fusion {
	/** El libro del activo tal y como queda, en orden. */
	operaciones: Transaction[];
	/** Del fichero, las que no estaban. */
	nuevas: number;
	/** Copias que sobraban y se han quitado: lo que dejó una importación repetida. */
	repetidas: number;
	/** Estaban con la dirección cambiada —una salida apuntada como compra— y se han corregido. */
	corregidas: number;
	/** Las del libro que el fichero no trae y se quedan. */
	soloEnElLibro: number;
	/** Identificador que el fichero da a un traspaso → el que ya tenía en el libro. */
	traspasosPrevios: Map<string, string>;
}

/** Días que puede bailar la misma operación entre dos exports: la orden y su liquidación. */
const HOLGURA_DIAS = 7;
/** Y su precio: el importe estimado de la orden contra el que se cobró. */
const HOLGURA_PRECIO = 0.03;

const casi = (a: number, b: number, tolerancia: number) =>
	Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b)) * tolerancia + 1e-9;

const sale = (t: Transaction) => t.type === 'sell' || esSalidaDeTraspaso(t.type);
const mueveTitulos = (t: Transaction) => t.type === 'buy' || sale(t) || esEntradaDeTraspaso(t.type);
const mismasParticipaciones = (a: Transaction, b: Transaction) => casi(a.shares, b.shares, 2e-4);
const mismoSentido = (a: Transaction, b: Transaction) => sale(a) === sale(b);

/** La misma línea del extracto: mismo día, mismas participaciones y mismo precio. */
export const mismaLinea = (a: Transaction, b: Transaction) =>
	diaDeOperacion(a.date) === diaDeOperacion(b.date) &&
	mismasParticipaciones(a, b) &&
	casi(a.price, b.price, 1e-3);

/**
 * La misma operación contada por otro export, o retocada a mano: mismas participaciones en días
 * cercanos y a un precio parecido.
 *
 * Con el sentido cambiado solo se acepta si las participaciones llevan decimales. Comprar diez
 * acciones el lunes y venderlas el jueves es normal; que salgan 58,5437 el jueves después de haber
 * entrado 58,5437 el lunes es la misma orden leída al revés.
 */
const mismaOperacion = (a: Transaction, b: Transaction) =>
	Math.abs(diaDeOperacion(a.date) - diaDeOperacion(b.date)) <= HOLGURA_DIAS * DAY_MS &&
	mismasParticipaciones(a, b) &&
	casi(a.price, b.price, HOLGURA_PRECIO) &&
	(mismoSentido(a, b) || !Number.isInteger(a.shares));

const esTraspaso = (t: Transaction) => esEntradaDeTraspaso(t.type) || esSalidaDeTraspaso(t.type);

/**
 * Lo que dice el fichero, sobre la fila que ya había.
 *
 * Conserva el identificador, las comisiones, el cambio y las notas, que el fichero no trae. Y si el
 * fichero sabe menos —una «compra» donde el libro ya decía traspaso—, se queda el libro entero. El
 * coste heredado se renueva solo si llega: con un extracto parcial vendría vacío y borraría el que
 * se calculó con el completo.
 *
 * ⚠️ Ningún campo a `undefined`: Firestore rechaza el documento entero.
 */
function actualizar(previa: Transaction, nueva: Transaction): Transaction {
	const igualSentido = mismoSentido(previa, nueva);
	if (igualSentido && !nueva.transferId && (esTraspaso(previa) || !esTraspaso(nueva))) return previa;

	const { transferId: _, carriedCostBase, carriedLotDate, ...resto } = previa;
	const coste = nueva.carriedCostBase ?? (igualSentido ? carriedCostBase : undefined);
	const fecha = nueva.carriedLotDate ?? (igualSentido ? carriedLotDate : undefined);
	return {
		...resto,
		type: nueva.type,
		...(nueva.transferId ? { transferId: nueva.transferId } : {}),
		...(coste !== undefined ? { carriedCostBase: coste } : {}),
		...(fecha !== undefined ? { carriedLotDate: fecha } : {})
	};
}

/** `previas` y `delFichero` son las operaciones de **un mismo activo**. */
export function fusionarConLibro(previas: Transaction[], delFichero: Transaction[]): Fusion {
	const pendientes = new Set(previas.filter(mueveTitulos));
	const pareja = new Map<Transaction, Transaction>();

	// De lo más seguro a lo menos: cada pasada solo ve lo que dejó libre la anterior.
	const pasadas = [
		(a: Transaction, b: Transaction) => mismaLinea(a, b) && a.type === b.type,
		(a: Transaction, b: Transaction) => mismaLinea(a, b) && mismoSentido(a, b),
		mismaLinea,
		(a: Transaction, b: Transaction) => mismaOperacion(a, b) && mismoSentido(a, b),
		mismaOperacion
	];
	for (const casan of pasadas) {
		for (const nueva of delFichero) {
			if (pareja.has(nueva)) continue;
			for (const previa of pendientes) {
				if (!casan(previa, nueva)) continue;
				pareja.set(nueva, previa);
				pendientes.delete(previa);
				break;
			}
		}
	}

	/*
	 * Lo que sigue suelto y es calcado a una línea del fichero sobra: el fichero dice cuántas hubo
	 * ese día, y ya están todas emparejadas. Es lo que deja haber importado dos veces, así que
	 * volver a subir el extracto también cura una cartera que ya estaba doblada.
	 */
	const repetidas = [...pendientes].filter((previa) => delFichero.some((n) => mismaLinea(previa, n)));
	for (const r of repetidas) pendientes.delete(r);

	const saldos = previas.filter((t) => t.type === 'initial_balance');
	const { quitarSaldo, tapadas } = encajarSaldoInicial(saldos, delFichero, pareja);

	const traspasosPrevios = new Map<string, string>();
	let nuevas = 0;
	let corregidas = 0;
	const resueltas = delFichero.flatMap((nueva) => {
		const previa = pareja.get(nueva);
		if (!previa) {
			if (tapadas.has(nueva)) return [];
			nuevas++;
			return [nueva];
		}
		if (!mismoSentido(previa, nueva)) corregidas++;
		else if (nueva.transferId && previa.transferId) traspasosPrevios.set(nueva.transferId, previa.transferId);
		return [actualizar(previa, nueva)];
	});

	const intactas = previas.filter(
		(t) => pendientes.has(t) || (!mueveTitulos(t) && !(quitarSaldo && t.type === 'initial_balance'))
	);

	return {
		// Estable: a igualdad de instante el libro lo apuntado antes y luego el orden del fichero.
		operaciones: [...intactas, ...resueltas].sort((a, b) => a.date - b.date),
		nuevas,
		repetidas: repetidas.length,
		corregidas,
		soloEnElLibro: pendientes.size,
		traspasosPrevios
	};
}

/**
 * Qué hacer con un saldo inicial cuando llega la historia que resumía.
 *
 * El saldo inicial es «tenía 500 y no sé de cuándo». Si el fichero trae compras anteriores y
 * suman al menos eso, ya se sabe de cuándo y el saldo sobra: dejarlo contaría dos veces lo mismo.
 * Si suman menos, el fichero no llega tan atrás y quien manda es el saldo: lo que sobra es el
 * trozo de historia que ya estaba dentro de él.
 */
function encajarSaldoInicial(
	saldos: Transaction[],
	delFichero: Transaction[],
	pareja: Map<Transaction, Transaction>
): { quitarSaldo: boolean; tapadas: Set<Transaction> } {
	const tapadas = new Set<Transaction>();
	if (saldos.length === 0) return { quitarSaldo: false, tapadas };

	const corte = Math.max(...saldos.map((t) => diaDeOperacion(t.date)));
	const antes = delFichero.filter((t) => diaDeOperacion(t.date) <= corte && !pareja.has(t));
	if (antes.length === 0) return { quitarSaldo: false, tapadas };

	const declarado = saldos.reduce((suma, t) => suma + t.shares, 0);
	const explicado = antes.reduce((suma, t) => suma + (sale(t) ? -t.shares : t.shares), 0);
	if (explicado >= declarado * (1 - 1e-3)) return { quitarSaldo: true, tapadas };
	return { quitarSaldo: false, tapadas: new Set(antes) };
}
