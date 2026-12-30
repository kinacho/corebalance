/**
 * El calendario del histórico: todo se cuenta en días, y un día es su medianoche UTC.
 *
 * Aparte de `reconstruct.ts` porque lo necesitan también el importador y la línea temporal.
 */

export const DAY_MS = 86400000;

/** Medianoche UTC del día que contiene `date`. */
export function startOfUTCDay(date: Date): number {
	return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * El día de calendario de una operación, como medianoche UTC.
 *
 * ⚠️ **Una fecha del libro es la medianoche de quien la apuntó, no la de Londres.** El importador
 * lee «18/09/2026» como las cero horas en Madrid, que en UTC son las diez de la noche del 17: toda
 * compra importada caía en el gráfico un día antes y se valoraba con el cierre equivocado. Las del
 * formulario sí vienen en medianoche UTC, y esas ya dicen su día.
 */
export function diaDeOperacion(ms: number): number {
	if (ms % DAY_MS === 0) return ms;
	const d = new Date(ms);
	return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Hoy en el calendario de quien mira. */
export function hoyDeCalendario(ahora: Date = new Date()): number {
	return Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}
