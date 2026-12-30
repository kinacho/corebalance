import { esEntradaDeTraspaso, esSalidaDeTraspaso, type Transaction } from './types';

/**
 * Por qué el libro y el banco no dicen lo mismo.
 *
 * La cifra buena es siempre la del banco. Aquí solo se busca qué operación explica la diferencia, y
 * no se corrige nada: quien sabe si esa orden existió es quien tiene el extracto delante.
 */
export type Descuadre =
	| { tipo: 'cuadra' }
	/** Una entrada apuntada como salida, o al revés: la diferencia es justo el doble de la operación. */
	| { tipo: 'al-reves'; diferencia: number; operacion: Transaction }
	| { tipo: 'repetida'; diferencia: number; operacion: Transaction }
	/** La diferencia es justo una operación que está en el libro. */
	| { tipo: 'de-mas'; diferencia: number; operacion: Transaction }
	/** La app tiene más y ninguna operación lo explica: falta una salida. */
	| { tipo: 'falta-salida'; diferencia: number }
	/** El banco tiene más: falta una entrada. */
	| { tipo: 'falta-entrada'; diferencia: number };

const MS_POR_DIA = 86_400_000;
/** La misma orden puede venir con la fecha de orden y con la de liquidación. */
const DIAS_DE_LA_MISMA = 10;

function signo(t: Transaction): 1 | -1 | 0 {
	if (t.type === 'buy' || t.type === 'initial_balance' || esEntradaDeTraspaso(t.type)) return 1;
	if (t.type === 'sell' || esSalidaDeTraspaso(t.type)) return -1;
	return 0;
}

/**
 * @param tecleado tal cual se escribe: sus decimales dicen hasta dónde afina el banco. Con «41,51»
 *   se perdona la última cifra, porque unos redondean y otros cortan; con «10» no se perdona nada.
 * @returns `null` si lo tecleado no es una cantidad.
 */
export function explicarDescuadre(
	operaciones: Transaction[],
	enElLibro: number,
	tecleado: string
): Descuadre | null {
	const limpio = tecleado.trim().replace(',', '.');
	const enElBanco = Number(limpio);
	if (limpio === '' || !Number.isFinite(enElBanco) || enElBanco < 0) return null;

	const decimales = limpio.split('.')[1]?.length ?? 0;
	const holgura = decimales > 0 ? 10 ** -decimales : 1e-6;
	const iguales = (a: number, b: number) => Math.abs(a - b) <= holgura;

	const resta = enElLibro - enElBanco;
	if (iguales(resta, 0)) return { tipo: 'cuadra' };

	const diferencia = Math.abs(resta);
	// Sobra en la app lo que entró sin deber, y falta lo que salió sin deber.
	const lado = resta > 0 ? 1 : -1;
	const candidatas = operaciones.filter((t) => signo(t) === lado).sort((a, b) => b.date - a.date);

	const exacta = candidatas.find((t) => iguales(t.shares, diferencia));
	if (exacta) {
		const gemela = candidatas.some(
			(t) =>
				t.id !== exacta.id &&
				iguales(t.shares, exacta.shares) &&
				Math.abs(t.date - exacta.date) <= DIAS_DE_LA_MISMA * MS_POR_DIA
		);
		return { tipo: gemela ? 'repetida' : 'de-mas', diferencia, operacion: exacta };
	}

	// Un saldo inicial no puede ser una salida.
	const alReves = candidatas.find((t) => t.type !== 'initial_balance' && iguales(t.shares * 2, diferencia));
	if (alReves) return { tipo: 'al-reves', diferencia, operacion: alReves };

	return { tipo: resta > 0 ? 'falta-salida' : 'falta-entrada', diferencia };
}
