import { calculateLookThrough } from './lookthrough';
import { descriptiveAssetLabel } from './asset-label';
import type { PortfolioPosition } from './types';

/**
 * Qué está señalado y qué parte de cada dibujo le toca.
 *
 * Composición, el mapa de desviación y el de exposición enseñan la misma cartera por
 * tres lados, y para cruzarlos había que ir y volver con la memoria: «¿de qué fondo
 * salen mis emergentes?». Señalando un fondo en uno se ilumina en los otros, y al revés.
 *
 * Aquí no hay estado ni textos: solo las partes. Salen de `calculateLookThrough()` fondo
 * a fondo, así que suman exactamente lo que ya pinta el mapa.
 */

export type ModoDeExposicion = 'regions' | 'sectors';

export type Senal = { tipo: 'activo' | ModoDeExposicion; clave: string };

export const mismaSenal = (a: Senal | null, b: Senal | null): boolean =>
	a?.tipo === b?.tipo && a?.clave === b?.clave;

const conValor = (posiciones: PortfolioPosition[]) => posiciones.filter((p) => p.totalValue > 0);

/**
 * Qué parte de cada activo se ilumina, de 0 a 1. `null` si no hay nada que señalar: sin
 * señal, o con la de un fondo que ya no está en la cartera.
 */
export function parteDeActivos(
	senal: Senal | null,
	posiciones: PortfolioPosition[]
): Record<string, number> | null {
	if (!senal) return null;
	const vivas = conValor(posiciones);

	const partes = Object.fromEntries(
		vivas.map((p) => {
			if (senal.tipo === 'activo') return [p.asset.ticker, p.asset.ticker === senal.clave ? 1 : 0];
			const franja = calculateLookThrough([p])[senal.tipo].find((f) => f.key === senal.clave);
			return [p.asset.ticker, franja ? franja.value / p.totalValue : 0];
		})
	);

	return Object.values(partes).some((parte) => parte > 0) ? partes : null;
}

/**
 * Cuánto dinero de cada región (o sector) pone lo señalado. `null` si no hay señal que
 * este mapa pueda enseñar; vacío si el activo existe y no se sabe qué lleva dentro.
 */
export function valorPorFranja(
	senal: Senal | null,
	posiciones: PortfolioPosition[],
	modo: ModoDeExposicion
): Record<string, number> | null {
	if (!senal) return null;
	const vivas = conValor(posiciones);

	if (senal.tipo === 'activo') {
		const posicion = vivas.find((p) => p.asset.ticker === senal.clave);
		if (!posicion) return null;
		return Object.fromEntries(calculateLookThrough([posicion])[modo].map((f) => [f.key, f.value]));
	}

	// Una región no aparece entre los sectores, ni al revés: no comparten claves.
	const franja = calculateLookThrough(vivas)[modo].find((f) => f.key === senal.clave);
	return franja ? { [franja.key]: franja.value } : null;
}

export type Lectura =
	/** El fondo señalado y la región donde más tiene. */
	| { tipo: 'activo'; nombre: string; franja: string; parte: number }
	/** Un activo del que no se sabe qué lleva dentro: una acción, efectivo. */
	| { tipo: 'sin-interior'; nombre: string }
	/** La región señalada y el fondo que más pone en ella. */
	| { tipo: 'franja'; nombre: string; franja: string; parte: number };

/** Lo señalado, dicho en una frase. En un móvil no hay más: `title` no sale al tocar. */
export function leerSenal(
	senal: Senal | null,
	posiciones: PortfolioPosition[],
	modo: ModoDeExposicion = 'regions'
): Lectura | null {
	if (!senal) return null;
	const vivas = conValor(posiciones);

	if (senal.tipo === 'activo') {
		const posicion = vivas.find((p) => p.asset.ticker === senal.clave);
		if (!posicion) return null;
		const nombre = descriptiveAssetLabel(posicion.asset);
		const mayor = calculateLookThrough([posicion])[modo][0];
		return mayor
			? { tipo: 'activo', nombre, franja: mayor.key, parte: mayor.weight }
			: { tipo: 'sin-interior', nombre };
	}

	const { tipo, clave } = senal;
	const aportes = vivas
		.map((p) => ({
			nombre: descriptiveAssetLabel(p.asset),
			valor: calculateLookThrough([p])[tipo].find((f) => f.key === clave)?.value ?? 0
		}))
		.sort((a, b) => b.valor - a.valor);
	const total = aportes.reduce((suma, a) => suma + a.valor, 0);
	if (total <= 0) return null;
	return { tipo: 'franja', nombre: aportes[0].nombre, franja: clave, parte: aportes[0].valor / total };
}
