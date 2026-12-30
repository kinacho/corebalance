/**
 * El móvil: la cartera colgada en equilibrio.
 *
 * Es física de verdad, no un adorno. Cada barra cuelga de un punto que reparte sus brazos
 * según los **objetivos**, y de sus extremos cuelga lo que **hay**: si coinciden, los dos
 * lados hacen la misma fuerza y la barra queda plana; si un fondo se ha pasado de peso, su
 * lado baja. La superficie de cada pieza es su peso.
 *
 * Aquí solo hay geometría. Quién la mueve y con qué colores es cosa de `Movil.svelte`.
 */

export interface PiezaDelMovil {
	clave: string;
	/** Lo que hay, en cualquier unidad: solo cuenta la proporción. */
	peso: number;
	/** Lo que se quiere, en cualquier unidad. */
	objetivo: number;
}

export interface Punto {
	x: number;
	y: number;
}

export interface Barra {
	pivote: Punto;
	izquierda: Punto;
	derecha: Punto;
}

export interface PiezaColgada extends Punto {
	clave: string;
	/** El radio del círculo de la misma superficie. */
	radio: number;
	/** De dónde sale su hilo. */
	gancho: Punto;
}

export interface Composicion {
	/** Primero la de arriba. */
	barras: Barra[];
	piezas: PiezaColgada[];
}

export interface Montaje {
	/** De mayor a menor: la primera cuelga de la barra de arriba. */
	piezas: PiezaDelMovil[];
	/** Largo del hilo de cada pieza, el justo para que nada se toque. */
	hilos: number[];
	caja: { x: number; y: number; ancho: number; alto: number };
}

/** Con más piezas deja de leerse: la última barra mediría menos que lo que cuelga de ella. */
export const MAX_PIEZAS = 5;

/** Grados que puede bajar un lado como mucho. */
export const INCLINACION_MAXIMA = 14;

const LARGO = 300;
/** Cada barra mide esto respecto a la de arriba. */
const MENGUA = 0.6;
const RADIO = 74;
const HILO_DE_BARRA = 46;
const HILO_MINIMO = 26;
/** Sitio para el nombre y la cifra, debajo de cada pieza. */
const ROTULO = { ancho: 112, alto: 58, renglon: 18 };
const AIRE = 8;

const suma = (valores: number[]) => valores.reduce((a, b) => a + b, 0);
const rad = (grados: number) => (grados * Math.PI) / 180;

/** Quién cuelga del extremo izquierdo de cada barra. Se alterna para que no se vaya a un lado. */
const piezaALaIzquierda = (nivel: number) => nivel % 2 === 0;

/**
 * Cuánto se inclina cada barra, en grados. Positivo: pesa de más la pieza que cuelga sola.
 *
 * ⚠️ Compara el reparto real **dentro de la barra** con el que se quiere, no el peso total:
 * de un extremo cuelga una pieza y del otro todo lo que hay debajo. La curva se aplana para
 * que un punto de diferencia se note y treinta no la pongan vertical.
 */
export function inclinaciones(piezas: PiezaDelMovil[]): number[] {
	return piezas.slice(0, -1).map((pieza, i) => {
		const resto = piezas.slice(i + 1);
		const hay = pieza.peso + suma(resto.map((p) => p.peso));
		if (hay <= 0) return 0;
		const quiero = pieza.objetivo / (pieza.objetivo + suma(resto.map((p) => p.objetivo)));
		return INCLINACION_MAXIMA * Math.tanh((pieza.peso / hay - quiero) * 10);
	});
}

/** El radio de cada pieza: la superficie es proporcional al peso. */
export function radios(piezas: PiezaDelMovil[]): number[] {
	const total = suma(piezas.map((p) => p.peso));
	return piezas.map((p) => (total > 0 ? RADIO * Math.sqrt(p.peso / total) : 0));
}

/** Dónde queda cada cosa con unas inclinaciones y unos radios dados. */
export function componer(
	piezas: PiezaDelMovil[],
	hilos: number[],
	grados: number[],
	radio: number[]
): Composicion {
	const barras: Barra[] = [];
	const colgadas: PiezaColgada[] = [];
	let cuelga: Punto = { x: 0, y: 0 };

	piezas.forEach((pieza, i) => {
		const colgar = (gancho: Punto) =>
			colgadas.push({
				clave: pieza.clave,
				gancho,
				x: gancho.x,
				y: gancho.y + hilos[i] + radio[i],
				radio: radio[i]
			});

		if (i === piezas.length - 1) {
			colgar(cuelga);
			return;
		}

		const pivote = { x: cuelga.x, y: cuelga.y + HILO_DE_BARRA };
		const resto = suma(piezas.slice(i + 1).map((p) => p.objetivo));
		const largo = LARGO * MENGUA ** i;
		// Ley de la palanca: a más peso previsto, brazo más corto.
		const brazoPieza = (largo * resto) / (pieza.objetivo + resto);
		const brazoResto = largo - brazoPieza;
		const lado = piezaALaIzquierda(i) ? -1 : 1;
		const [dx, dy] = [Math.cos(rad(grados[i])), Math.sin(rad(grados[i]))];

		const finPieza = {
			x: pivote.x + lado * brazoPieza * dx,
			y: pivote.y + brazoPieza * dy
		};
		const finResto = {
			x: pivote.x - lado * brazoResto * dx,
			y: pivote.y - brazoResto * dy
		};

		barras.push(
			lado < 0
				? { pivote, izquierda: finPieza, derecha: finResto }
				: { pivote, izquierda: finResto, derecha: finPieza }
		);
		colgar(finPieza);
		cuelga = finResto;
	});

	return { barras, piezas: colgadas };
}

interface Rect {
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

/** Lo que ocupa una pieza con su rótulo: la cifra y los renglones de nombre que lleve, o ninguno. */
export function ocupa(p: PiezaColgada, renglones = 1): Rect {
	const medio = Math.max(p.radio * 1.15, ROTULO.ancho / 2);
	const rotulo = ROTULO.alto + ROTULO.renglon * (renglones - 1);
	return { x1: p.x - medio, x2: p.x + medio, y1: p.y - p.radio, y2: p.y + p.radio + rotulo };
}

const seTocan = (a: Rect, b: Rect, aire: number) =>
	a.x1 - aire < b.x2 && b.x1 - aire < a.x2 && a.y1 - aire < b.y2 && b.y1 - aire < a.y2;

/** Si un tramo recto entra en el rectángulo (recorte de Liang-Barsky). */
function cruza(a: Punto, b: Punto, r: Rect): boolean {
	let [desde, hasta] = [0, 1];
	const [dx, dy] = [b.x - a.x, b.y - a.y];
	for (const [p, q] of [
		[-dx, a.x - r.x1],
		[dx, r.x2 - a.x],
		[-dy, a.y - r.y1],
		[dy, r.y2 - a.y]
	]) {
		if (p === 0) {
			if (q < 0) return false;
		} else if (p < 0) desde = Math.max(desde, q / p);
		else hasta = Math.min(hasta, q / p);
	}
	return desde < hasta;
}

/** Pares de piezas que se pisan, y piezas atravesadas por una barra o por el hilo de otra. */
export function choques({ barras, piezas }: Composicion, aire = 0, renglones = 1): number {
	const cajas = piezas.map((p) => ocupa(p, renglones));
	let n = 0;
	cajas.forEach((caja, i) => {
		for (let j = i + 1; j < cajas.length; j++) if (seTocan(caja, cajas[j], aire)) n++;
		for (const b of barras) if (cruza(b.izquierda, b.derecha, caja)) n++;
		piezas.forEach((otra, j) => {
			if (j !== i && cruza(otra.gancho, { x: otra.x, y: otra.y }, caja)) n++;
		});
		// Los hilos de los que cuelga cada barra.
		barras.slice(1).forEach((b) => {
			if (cruza({ x: b.pivote.x, y: b.pivote.y - HILO_DE_BARRA }, b.pivote, caja)) n++;
		});
	});
	return n;
}

/** Todas las posturas extremas: cada barra plana o vencida del todo a un lado. */
export function posturas(barras: number): number[][] {
	return Array.from({ length: 3 ** barras }, (_, n) =>
		Array.from(
			{ length: barras },
			(_, i) => (Math.floor(n / 3 ** i) % 3) * INCLINACION_MAXIMA - INCLINACION_MAXIMA
		)
	);
}

/**
 * Prepara el móvil de una cartera, o `null` si no hay móvil que hacer: hacen falta entre
 * dos y `MAX_PIEZAS` posiciones con objetivo y algo de valor.
 *
 * Los hilos se alargan de abajo arriba hasta que nada se toca en ninguna postura, y no solo
 * en la de ahora: al moverse no puede chocar.
 */
export function montar(piezas: PiezaDelMovil[], renglones = 1): Montaje | null {
	const validas = piezas.filter((p) => p.objetivo > 0);
	if (validas.length < 2 || validas.length > MAX_PIEZAS) return null;
	const total = suma(validas.map((p) => p.peso));
	if (total <= 0) return null;

	// Cada una reserva lo que ocupa ahora o lo que ocupará en su objetivo, lo que sea más, y
	// la más grande cuelga de la barra más larga. ⚠️ Ordenando solo por objetivo, un fondo
	// que se ha disparado colgaba de la última y pisaba a su vecino.
	const totalObjetivo = suma(validas.map((p) => p.objetivo));
	const tamano = (p: PiezaDelMovil) => Math.max(p.peso / total, p.objetivo / totalObjetivo);
	const conObjetivo = validas.sort((a, b) => tamano(b) - tamano(a));
	const radio = conObjetivo.map((p) => RADIO * Math.sqrt(tamano(p)));
	const poses = posturas(conObjetivo.length - 1);

	const hilos = conObjetivo.map(() => HILO_MINIMO);
	for (let i = conObjetivo.length - 1; i >= 0; i--) {
		// Las de arriba aún no tienen sitio: se miran las que ya están colocadas y todas las barras.
		const libre = () =>
			poses.every((pose) => {
				const c = componer(conObjetivo, hilos, pose, radio);
				return choques({ barras: c.barras, piezas: c.piezas.slice(i) }, AIRE, renglones) === 0;
			});
		for (let intento = 0; intento < 60 && !libre(); intento++) hilos[i] += 8;
	}

	const dibujos = poses.map((pose) => componer(conObjetivo, hilos, pose, radio));
	const cajas = dibujos.flatMap((d) => d.piezas.map((p) => ocupa(p, renglones)));
	const x1 = Math.min(...cajas.map((c) => c.x1));
	const x2 = Math.max(...cajas.map((c) => c.x2));
	const y2 = Math.max(...cajas.map((c) => c.y2));
	// ⚠️ Con un reparto muy desigual, el brazo largo sube por encima de donde cuelga todo.
	const barras = dibujos.flatMap((d) => d.barras);
	const y1 = Math.min(0, ...barras.flatMap((b) => [b.izquierda.y, b.derecha.y]).map((y) => y - AIRE));

	return { piezas: conObjetivo, hilos, caja: { x: x1, y: y1, ancho: x2 - x1, alto: y2 - y1 } };
}

/**
 * El contorno de una pieza de radio 1, recortada a mano como las de un móvil de verdad.
 * Tiene la superficie de un círculo de radio 1, así que escalarla por el radio conserva la
 * proporción entre pesos.
 */
export function silueta(indice: number): { d: string; arriba: number; abajo: number } {
	const [a, b, giro] = [
		[0.2, 0.07, 0.35],
		[0.16, 0.1, 2.1],
		[0.24, 0.05, 1.2],
		[0.12, 0.12, 0.2],
		[0.18, 0.08, 2.7]
	][indice % 5];
	const escala = 1 / Math.sqrt(1 + (a * a + b * b) / 2);
	const r = (t: number) =>
		escala * (1 + a * Math.cos(2 * t + giro) + b * Math.cos(3 * t - giro * 1.7));

	const N = 16;
	const punto = (i: number) => {
		const t = (i / N) * 2 * Math.PI;
		return { x: r(t) * Math.cos(t), y: r(t) * Math.sin(t) };
	};
	const n2 = (v: number) => v.toFixed(3);
	let d = `M${n2(punto(0).x)} ${n2(punto(0).y)}`;
	for (let i = 0; i < N; i++) {
		// Catmull-Rom pasado a Bézier: la curva pasa por todos los puntos.
		const [p0, p1, p2, p3] = [punto(i - 1), punto(i), punto(i + 1), punto(i + 2)];
		d += `C${n2(p1.x + (p2.x - p0.x) / 6)} ${n2(p1.y + (p2.y - p0.y) / 6)} ${n2(p2.x - (p3.x - p1.x) / 6)} ${n2(p2.y - (p3.y - p1.y) / 6)} ${n2(p2.x)} ${n2(p2.y)}`;
	}
	return {
		d: `${d}Z`,
		arriba: r(-Math.PI / 2),
		abajo: Math.max(...Array.from({ length: N }, (_, i) => punto(i).y))
	};
}
