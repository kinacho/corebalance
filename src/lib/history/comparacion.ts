import type { DailyPoint } from './types';

/**
 * Lo que tendrías hoy si ese mismo dinero hubiera estado en un índice.
 *
 * Con las **mismas entradas y salidas, los mismos días**: comparar el patrimonio con el índice a
 * secas sólo diría quién ha aportado más. Parte del primer día que se ve, con lo que había ese día.
 *
 * Quien retira más de lo que el índice habría dado se queda en cero, no en negativo.
 *
 * `null` si no hay precio del índice desde el primer día: una línea que empieza más tarde compararía
 * dos periodos distintos.
 */
export function mismoDineroEn(
	points: Pick<DailyPoint, 'total' | 'netFlow'>[],
	precios: number[]
): number[] | null {
	if (points.length === 0 || !(precios[0] > 0)) return null;
	let unidades = points[0].total / precios[0];
	return points.map(({ netFlow }, i) => {
		// Lo que entró el primer día ya está dentro de su total.
		if (i > 0) unidades = Math.max(0, unidades + netFlow / precios[i]);
		return unidades * precios[i];
	});
}

/** Cuánto ha variado, en tanto por ciento, desde el primer día que se ve. */
export function variacionDesdeElInicio(precios: number[]): number[] | null {
	if (!(precios[0] > 0)) return null;
	return precios.map((p) => (p / precios[0] - 1) * 100);
}
