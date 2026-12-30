import type { PriceData, Transaction } from '$lib/types';
import type { PositionTimeline } from './types';
import { DAY_MS, diaDeOperacion } from './dias';
import { alignPriceSeries } from './reconstruct';
import { sharesAt } from './timeline';

/**
 * El precio de cada día de la ventana, con cada cierre en **su** día.
 *
 * ⚠️ **Una lista de cierres no es una lista de días.** El servidor mandaba los precios sin fecha y
 * el gráfico los repartía uno por día hacia atrás, pero la bolsa cierra los fines de semana: en
 * dieciocho meses hay 383 cierres y 550 días. Medido sobre un ETF del MSCI World, 269 de los días
 * llevaban un precio con más de un 2 % de error, y el peor un 14 %.
 */

/** Los cierres de un activo tal como llegan: `dias[i]` es el día de `precios[i]`, desde 1970. */
export interface Cierres {
	precios?: number[];
	dias?: number[];
}

export const cierresDe = (p: PriceData | undefined): Cierres => ({ precios: p?.sparkline, dias: p?.sparklineDays });

/** Un precio que se sabe por otra vía: el de una operación del libro. */
export interface Ancla {
	/** Medianoche UTC del día. */
	dia: number;
	precio: number;
}

export interface SerieAlineada {
	/** Un precio por día; el último es hoy. */
	series: number[];
	/** Cuántos días del principio no son cierres sino relleno. */
	paddedBefore: number;
}

export interface SerieCompleta extends SerieAlineada {
	/** Días del relleno que llevan la forma del índice. */
	estimadoConProxy: number;
	/** El relleno pasa por el precio de alguna operación. */
	conOperaciones: boolean;
}

const esPrecio = (p: unknown): p is number => typeof p === 'number' && isFinite(p) && p > 0;

/**
 * Coloca cada cierre en su día y arrastra el último conocido sobre fines de semana y festivos.
 *
 * Un cierre anterior a la ventana también cuenta: si empieza en domingo, su precio es el del
 * viernes y no hay nada que estimar. Sin fechas —un servidor anterior a este cambio— se reparte
 * como antes, uno por día.
 */
export function alinearPorFecha(cierres: Cierres | undefined, days: number, hoy: number): SerieAlineada {
	const { precios = [], dias } = cierres ?? {};
	if (!dias || dias.length !== precios.length || dias.length === 0) return alignPriceSeries(precios, days);

	const primerDia = hoy / DAY_MS - (days - 1);
	const porIndice = new Map<number, number>();
	let antes = { dia: -Infinity, precio: 0 };
	precios.forEach((precio, i) => {
		if (!esPrecio(precio)) return;
		const indice = dias[i] - primerDia;
		if (indice >= 0) porIndice.set(indice, precio);
		else if (dias[i] >= antes.dia) antes = { dia: dias[i], precio };
	});

	const series: number[] = new Array(days).fill(0);
	let vigente = antes.precio;
	let paddedBefore = vigente > 0 ? 0 : days;
	for (let i = 0; i < days; i++) {
		const cierre = porIndice.get(i);
		if (cierre !== undefined) {
			vigente = cierre;
			paddedBefore = Math.min(paddedBefore, i);
		}
		series[i] = vigente;
	}
	return { series: series.fill(series[paddedBefore] ?? 0, 0, paddedBefore), paddedBefore };
}

/**
 * Une dos tandas de cierres del mismo activo; donde coinciden manda la segunda.
 *
 * El histórico largo se pide una vez y el sondeo trae los últimos treinta: sin unirlas, o se
 * perdía el largo o se quedaba sin los días nuevos.
 */
export function unirCierres(previo: Cierres, nuevo: Cierres): Cierres {
	const fechados = (c: Cierres) => !!c.dias && c.dias.length > 0 && c.dias.length === c.precios?.length;
	if (!fechados(previo) || !fechados(nuevo)) {
		return (previo.precios?.length ?? 0) > (nuevo.precios?.length ?? 0) ? previo : nuevo;
	}
	const porDia = new Map<number, number>();
	for (const c of [previo, nuevo]) c.dias!.forEach((dia, i) => porDia.set(dia, c.precios![i]));
	const dias = [...porDia.keys()].sort((a, b) => a - b);
	return { dias, precios: dias.map((d) => porDia.get(d)!) };
}

/**
 * ¿Pueden ser dos precios del mismo activo?
 *
 * Entre el último cierre y el precio en vivo hay horas, y entre una operación y el precio más
 * cercano, meses. Fuera de estos márgenes no es el mercado: es otra clase, otra divisa o un dedo.
 */
const CERCA = 1.7;
const LEJOS = 5;
const verosimil = (a: number, b: number, factor: number) => a / b < factor && b / a < factor;

/**
 * La serie entera de un activo: cierres donde los hay, y donde no, la mejor estimación posible.
 *
 * Todos los precios en la misma divisa. El hueco del principio se rellena, por orden:
 *
 * 1. pasando **exactamente** por el precio de cada operación, que es un valor liquidativo real;
 * 2. entre esos puntos, con la forma del índice que replica, y si no hay índice en línea recta;
 * 3. antes del primero, con el índice, y si no con ese primer precio.
 *
 * ⚠️ `paddedBefore` no baja por estar mejor estimado: sigue sin ser un cierre.
 */
export function serieDePrecios(opciones: {
	cierres?: Cierres;
	precioHoy: number;
	proxy?: Cierres;
	anclas?: Ancla[];
	days: number;
	hoy: number;
}): SerieCompleta {
	const { cierres, precioHoy, proxy, anclas = [], days, hoy } = opciones;
	const { series, paddedBefore } = alinearPorFecha(cierres, days, hoy);
	const ultimo = days - 1;

	// El punto de hoy es el precio en vivo: es con el que la cabecera valora la cartera.
	if (precioHoy > 0 && (paddedBefore >= days || verosimil(precioHoy, series[ultimo], CERCA))) {
		series[ultimo] = precioHoy;
	}
	const nada = { series, paddedBefore, estimadoConProxy: 0, conOperaciones: false };
	if (paddedBefore === 0) return nada;

	const indice = alinearPorFecha(proxy, days, hoy);
	const hayIndice = indice.paddedBefore < days;

	// Lo que se sabe del tramo que falta, y el primer precio de verdad como final.
	const final = paddedBefore < days ? paddedBefore : ultimo;
	const referencia = series[final];
	const conocidos = new Map<number, number>();
	for (const { dia, precio } of anclas) {
		const i = Math.round((dia - hoy) / DAY_MS) + ultimo;
		// Antes de la ventana no hay índice con el que unir los puntos: sólo sirven en línea recta.
		if (i > final || (i < 0 && hayIndice) || !esPrecio(precio)) continue;
		if (i === final && referencia > 0) continue;
		if (referencia > 0 && !verosimil(precio, referencia, LEJOS)) continue;
		conocidos.set(i, precio);
	}
	const conOperaciones = conocidos.size > 0;
	if (referencia > 0) conocidos.set(final, referencia);
	const puntos = [...conocidos].sort(([a], [b]) => a - b);
	if (puntos.length === 0) return nada;

	const forma = (i: number) => (hayIndice ? indice.series[i] : 1);
	const [primero, precioPrimero] = puntos[0];
	for (let i = 0; i < Math.min(primero, days); i++) {
		series[i] = precioPrimero * (forma(i) / forma(primero));
	}
	puntos.forEach(([desde, precio], n) => {
		const [hasta, siguiente] = puntos[n + 1] ?? [paddedBefore, precio];
		for (let i = Math.max(desde, 0); i < hasta && i < paddedBefore; i++) {
			if (n === puntos.length - 1) {
				series[i] = precio;
				continue;
			}
			const recorrido = (i - desde) / (hasta - desde);
			const desvio = siguiente / precio / (forma(hasta) / forma(desde));
			series[i] = precio * (forma(i) / forma(desde)) * desvio ** recorrido;
		}
	});

	return {
		series,
		paddedBefore,
		estimadoConProxy: hayIndice ? Math.max(0, paddedBefore - indice.paddedBefore) : 0,
		conOperaciones
	};
}

/** Los precios que el libro sabe de un activo, en euros. Un saldo inicial es un coste medio, no un precio. */
export function anclasDelLibro(ticker: string, transactions: Transaction[]): Ancla[] {
	return transactions
		.filter((t) => t.ticker === ticker && t.type !== 'dividend' && t.type !== 'initial_balance')
		.map((t) => ({ dia: diaDeOperacion(t.date), precio: t.price * (t.fxRate || 1) }))
		.filter((a) => esPrecio(a.precio))
		.sort((a, b) => a.dia - b.dia);
}

/** Días que puede llevar parada una bolsa, y los que tarda un fondo en ejecutar una orden. */
const HASTA_EL_CIERRE = 7;

/**
 * Cuánto se separa el precio de un activo del de sus propias operaciones, o `null` si es el mismo.
 *
 * Compara cada operación con el cierre de su día. Dos formas de no cuadrar: una diferencia que
 * ningún retraso explica, o una pequeña pero **siempre igual**, que es la huella de otra clase del
 * mismo fondo. La mediana, para que un precio mal apuntado no acuse al activo.
 */
export function desfaseDePrecio(cierres: Cierres, anclas: Ancla[]): number | null {
	const { precios = [], dias = [] } = cierres;
	if (dias.length !== precios.length) return null;
	const razones: number[] = [];
	for (const { dia, precio } of anclas) {
		const d = dia / DAY_MS;
		const i = dias.findLastIndex((x) => x <= d);
		if (d - dias[i] <= HASTA_EL_CIERRE && esPrecio(precios[i])) razones.push(precios[i] / precio);
	}
	if (razones.length === 0) return null;
	razones.sort((a, b) => a - b);
	const mediana = razones[Math.floor(razones.length / 2)];
	const desfase = mediana - 1;
	const siempreIgual = razones.length >= 3 && razones[razones.length - 1] / razones[0] < 1.04;
	return Math.abs(desfase) > (siempreIgual ? 0.04 : 0.15) ? desfase : null;
}

/**
 * Cuánto vale cada día un euro puesto en una cuenta remunerada, contando lo que lleva devengado.
 *
 * Sin esto el interés de todo el año aparecía de golpe el primer día: el pasado se valoraba con el
 * saldo de hoy, que ya lo incluye. Interés simple, igual que `ledger.ts`.
 */
export function serieRemunerada(timeline: PositionTimeline, tasa: number, days: number, hoy: number): number[] {
	const primerDia = hoy - (days - 1) * DAY_MS;
	const desde = Math.min(timeline.segments[0]?.to ?? primerDia, primerDia);
	const series: number[] = [];
	let devengado = 0;
	for (let dia = desde; dia <= hoy; dia += DAY_MS) {
		const saldo = sharesAt(timeline, dia);
		if (dia >= primerDia) series.push(saldo > 0 ? 1 + devengado / saldo : 1);
		devengado += (saldo * tasa) / 365;
	}
	return series;
}
