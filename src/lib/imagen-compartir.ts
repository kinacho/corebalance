import { descargar } from './descargar';

/**
 * La imagen que se comparte de «Tu desviación»: porcentajes y nombres de fondos.
 *
 * ⚠️ Ni un importe, ni el valor de la cartera ni las participaciones. Quien la manda a un grupo no
 * tiene por qué repasar qué se le escapa. `e2e/camino-de-vuelta.spec.ts` lee lo que se escribe.
 */
export interface DatosDeLaImagen {
	titulo: string;
	fondos: { nombre: string; color: string; pesos: string }[];
	resultado: string;
	/** Qué se mide y qué se supone, y de dónde sale. */
	pie: string[];
	grafico: HTMLCanvasElement;
	colores: { fondo: string; tinta: string; suave: string };
	fuentes: { titular: string; texto: string };
}

const ANCHO = 1080;
const MARGEN = 72;
const UTIL = ANCHO - MARGEN * 2;
const FILA = 52;

/** Encoge la letra hasta que la línea cabe: un título en otro idioma puede ser más largo. */
function escribir(
	ctx: CanvasRenderingContext2D,
	texto: string,
	y: number,
	cuerpo: number,
	fuente: (px: number) => string
) {
	let px = cuerpo;
	do ctx.font = fuente(px);
	while (ctx.measureText(texto).width > UTIL && --px > 12);
	ctx.fillText(texto, MARGEN, y);
}

export async function dibujarImagen(datos: DatosDeLaImagen): Promise<Blob | null> {
	const { fondos, grafico, colores, fuentes } = datos;
	const titular = (px: number) => `condensed 700 ${px}px ${fuentes.titular}`;
	const texto = (px: number, peso = 600) => `${peso} ${px}px ${fuentes.texto}`;
	// Sin esperarlas, el lienzo escribe con la letra del sistema y no avisa.
	await Promise.all([document.fonts?.load(titular(76)), document.fonts?.load(texto(32))]);

	const altoGrafico = Math.round((UTIL * grafico.height) / grafico.width);
	const yFondos = MARGEN + 124;
	const yGrafico = yFondos + fondos.length * FILA + 28;
	const yResultado = yGrafico + altoGrafico + 40;

	const lienzo = document.createElement('canvas');
	lienzo.width = ANCHO;
	lienzo.height = yResultado + 60 + datos.pie.length * 40 + MARGEN;
	const ctx = lienzo.getContext('2d');
	if (!ctx) return null;

	ctx.fillStyle = colores.fondo;
	ctx.fillRect(0, 0, lienzo.width, lienzo.height);
	ctx.textBaseline = 'top';

	ctx.fillStyle = colores.tinta;
	escribir(ctx, datos.titulo, MARGEN, 76, titular);

	fondos.forEach(({ nombre, color, pesos }, i) => {
		const y = yFondos + i * FILA;
		ctx.fillStyle = color;
		ctx.fillRect(MARGEN, y + 6, 22, 22);
		ctx.font = texto(30);
		ctx.fillStyle = colores.tinta;
		const ancho = ctx.measureText(pesos).width;
		ctx.fillText(pesos, ANCHO - MARGEN - ancho, y);
		ctx.fillStyle = colores.suave;
		ctx.fillText(nombre, MARGEN + 40, y, UTIL - ancho - 70);
	});

	ctx.drawImage(grafico, MARGEN, yGrafico, UTIL, altoGrafico);

	ctx.fillStyle = colores.tinta;
	escribir(ctx, datos.resultado, yResultado, 38, (px) => texto(px, 700));
	ctx.fillStyle = colores.suave;
	datos.pie.forEach((linea, i) => escribir(ctx, linea, yResultado + 72 + i * 40, 26, texto));

	return new Promise((listo) => lienzo.toBlob(listo, 'image/png'));
}

/** El menú de compartir del teléfono si admite imágenes; si no, la descarga. */
export async function compartirImagen(imagen: Blob, nombre: string): Promise<void> {
	const fichero = new File([imagen], nombre, { type: 'image/png' });
	if (navigator.canShare?.({ files: [fichero] })) {
		try {
			await navigator.share({ files: [fichero] });
		} catch (e) {
			// Cerrar el menú sin elegir no es un error, y descargarla entonces sería no hacer caso.
			if ((e as Error).name !== 'AbortError') descargar(nombre, imagen, 'image/png');
		}
		return;
	}
	descargar(nombre, imagen, 'image/png');
}
