/**
 * Cuánto tarda una cartera en volver a donde estaba después de una caída.
 *
 * Lo usan el panel del dashboard y la herramienta pública. Cada uno llevaba su propio bucle con
 * su propio tope —30 y 50 años—, así que con aportaciones pequeñas uno decía «-1 meses · Nunca»
 * de una cartera que sí volvía. Aquí no hay bucle ni tope: se despeja.
 */

/** Interés compuesto mensual que equivale a una rentabilidad anual en tanto por ciento. */
export const factorMensual = (rentabilidadAnual: number) => Math.pow(1 + rentabilidadAnual / 100, 1 / 12);

export interface Supuesto {
	/** Lo que había antes de caer, que es a donde se quiere volver. */
	capital: number;
	/** Caída en tanto por ciento. */
	caida: number;
	/** Lo que se aporta al final de cada mes. */
	aportacion: number;
	/** Rentabilidad anual esperada, en tanto por ciento. */
	rentabilidad: number;
}

/** Valor de la cartera `meses` después de la caída. */
export function valorTrasCaida({ capital, caida, aportacion, rentabilidad }: Supuesto, meses: number): number {
	const f = factorMensual(rentabilidad);
	const crecido = capital * (1 - caida / 100) * Math.pow(f, meses);
	return crecido + (f === 1 ? aportacion * meses : (aportacion * (Math.pow(f, meses) - 1)) / (f - 1));
}

/** Meses enteros hasta recuperar el capital, o `null` si no se recupera nunca. */
export function mesesHastaRecuperar(s: Supuesto): number | null {
	const tras = valorTrasCaida(s, 0);
	if (tras >= s.capital) return 0;
	const f = factorMensual(s.rentabilidad);
	let exacto: number;
	if (f === 1) {
		if (s.aportacion <= 0) return null;
		exacto = (s.capital - tras) / s.aportacion;
	} else {
		const renta = s.aportacion / (f - 1);
		if (tras + renta <= 0) return null;
		exacto = Math.log((s.capital + renta) / (tras + renta)) / Math.log(f);
	}
	// El redondeo de coma flotante no puede sumar un mes a un resultado que cae justo.
	return Math.ceil(exacto - 1e-9);
}

/** Meses que enseña el gráfico: a saltos, para que mover un mando no reescale el dibujo cada vez. */
export function horizonteDelGrafico(meses: (number | null)[]): number {
	const mayor = Math.max(0, ...meses.map((m) => m ?? Infinity));
	return [12, 24, 60, 120, 240].find((h) => h >= mayor) ?? 360;
}
