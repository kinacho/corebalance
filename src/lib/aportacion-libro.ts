import type { Transaction } from './types';

/**
 * **Apuntar la aportación del mes en el libro.**
 *
 * El panel decía qué comprar y ahí se acababa: para que la app se enterase había que abrir el libro
 * de cada fondo y teclearlo. Esto convierte el reparto en operaciones, con lo que el usuario haya
 * corregido por el camino, porque el valor liquidativo de una orden no se conoce hasta días después.
 */
export interface FilaDeAportacion {
	ticker: string;
	/** En euros, que es la divisa del libro. */
	importe: number;
	participaciones: number;
}

/** Una fila a medias no se apunta: o se sabe cuánto y cuántas, o no se sabe el precio. */
export function filaCompleta(fila: FilaDeAportacion): boolean {
	return fila.importe > 0 && fila.participaciones > 0;
}

/** Ni vacía ni completa: falta uno de los dos datos, y callarlo perdería la compra. */
export function filaAMedias(fila: FilaDeAportacion): boolean {
	return !filaCompleta(fila) && (fila.importe > 0 || fila.participaciones > 0);
}

/** A partir de aquí el precio que sale de la fila parece un dedazo y no el mercado. */
const DESFASE_SOSPECHOSO = 0.15;

/**
 * El precio que sale de dividir, si no se parece al de hoy. `null` si cuadra o no hay con qué
 * comparar. Es lo que caza una coma mal puesta antes de que se convierta en el coste medio.
 */
export function precioSospechoso(fila: FilaDeAportacion, precioHoy: number): number | null {
	if (!filaCompleta(fila) || !(precioHoy > 0)) return null;
	const pagado = fila.importe / fila.participaciones;
	return Math.abs(pagado / precioHoy - 1) > DESFASE_SOSPECHOSO ? pagado : null;
}

export function operacionesDeAportacion(
	filas: FilaDeAportacion[],
	contexto: {
		fecha: number;
		/** La divisa del activo y cuántos euros es una unidad de ella. */
		divisaDe: (ticker: string) => { currency: string; fxRate: number };
		nuevoId: () => string;
	}
): Transaction[] {
	return filas.filter(filaCompleta).map((fila) => {
		const { currency, fxRate } = contexto.divisaDe(fila.ticker);
		return {
			id: contexto.nuevoId(),
			ticker: fila.ticker,
			type: 'buy' as const,
			date: contexto.fecha,
			shares: fila.participaciones,
			price: fila.importe / fila.participaciones / fxRate,
			currency,
			fees: 0,
			fxRate
		};
	});
}

/** Euros comprados de estos activos en el mes natural de `ahora`. */
export function aportadoEnElMes(transacciones: Transaction[], tickers: string[], ahora: number): number {
	const hoy = new Date(ahora);
	const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1).getTime();
	const hasta = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1).getTime();
	return transacciones
		.filter((t) => t.type === 'buy' && t.date >= desde && t.date < hasta && tickers.includes(t.ticker))
		.reduce((suma, t) => suma + (t.shares * t.price + (t.fees || 0)) * (t.fxRate || 1), 0);
}
