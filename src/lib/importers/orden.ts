import type { Transaction as OperacionCSV } from './types';

/**
 * Los predicados que comparten todas las piezas del importador: qué operación resta, de qué
 * activo es, en qué orden ocurrieron y cuánto puede bailar una cantidad.
 *
 * ⚠️ Escritos una vez y aquí porque el orden y la tolerancia vivían copiados en el agregador, en
 * el plan del libro y en el cálculo del coste heredado, y las tres copias tienen que contestar lo
 * mismo: si una cree que una venta va antes que su compra y otra no, el activo entra sin libro y
 * nadie sabe por qué.
 */

type Identificable = Pick<OperacionCSV, 'isin' | 'ticker' | 'name'>;

/**
 * Cómo se agrupan las operaciones de un mismo activo.
 *
 * ⚠️ Dos criterios de agrupación que se separen no dan un error: dan dos posiciones donde había
 * una.
 */
export function claveDeGrupo(op: Identificable): string {
	return (op.isin || op.ticker || op.name).toUpperCase();
}

/** Una salida de traspaso resta participaciones igual que una venta. */
export const esSalida = (op: Pick<OperacionCSV, 'type'>) =>
	op.type === 'SELL' || op.type === 'TRANSFER_OUT';

/** Lo que mueve una operación, en la divisa del fichero. */
export const importeDe = (op: Pick<OperacionCSV, 'shares' | 'price'>) => op.shares * op.price;

/**
 * Cuántas participaciones pueden faltar o sobrar sin que signifique nada.
 *
 * ⚠️ **Relativa a la cantidad, con un techo.** Era 0,005 a secas, que en un fondo es el redondeo
 * del bróker y en bitcoin son cuatrocientos euros: una venta sin su compra pasaba por buena.
 */
export function toleranciaDe(participaciones: number): number {
	return Math.min(0.005, Math.max(1e-8, Math.abs(participaciones) * 1e-4));
}

/**
 * Las operaciones de más antigua a más reciente, también cuando comparten día.
 *
 * Ordenar por fecha no basta: la mayoría de los exports traen el día y no la hora, así que una
 * compra y su venta del mismo día empatan y manda el orden del fichero. Y los brókeres suelen
 * escribirlos **del más nuevo al más antiguo**, con lo que la venta quedaba delante de la compra:
 * «no consta ninguna compra previa», y el activo sin libro.
 *
 * Se arregla en dos pasos, y el segundo solo actúa si hace falta: un fichero descendente se lee al
 * revés, y una salida que se lleva más de lo que hay espera a las entradas de su mismo instante.
 */
export function ordenarOperaciones<T extends OperacionCSV>(ops: T[]): T[] {
	const cuando = (op: T) => op.date.getTime();
	const descendente = ops.length > 1 && cuando(ops[0]) > cuando(ops[ops.length - 1]);
	const base = (descendente ? [...ops].reverse() : [...ops]).sort((a, b) => cuando(a) - cuando(b));

	const saldos = new Map<string, number>();
	const resultado: T[] = [];
	const aplicar = (op: T) => {
		const clave = claveDeGrupo(op);
		saldos.set(clave, (saldos.get(clave) ?? 0) + (esSalida(op) ? -op.shares : op.shares));
		resultado.push(op);
	};

	for (let i = 0; i < base.length; ) {
		let j = i;
		const esperan: T[] = [];
		for (; j < base.length && cuando(base[j]) === cuando(base[i]); j++) {
			const op = base[j];
			const hay = saldos.get(claveDeGrupo(op)) ?? 0;
			if (esSalida(op) && op.shares > hay + toleranciaDe(op.shares)) esperan.push(op);
			else aplicar(op);
		}
		esperan.forEach(aplicar);
		i = j;
	}

	return resultado;
}
