/**
 * De los bytes que suelta un bróker al texto que entiende el importador.
 *
 * Tres cosas que se daban por supuestas y no lo son:
 *
 * - **La codificación.** Se leía siempre como UTF-8, y la banca española exporta en Windows-1252:
 *   «Suscripción» llegaba con un rombo dentro, no casaba con ningún tipo de operación y la fila se
 *   descartaba.
 * - **Que un `.xls` sea un Excel.** El de Inversis —la plataforma de MyInvestor y de media docena
 *   de bancos— es una página HTML con una tabla. Se rechazaba por la extensión.
 * - **Que nadie vaya a subir un `.xlsx`.** Pasarlo a CSV a mano es donde se estropean las comas y
 *   las fechas.
 *
 * Todo acaba en el mismo CSV con punto y coma, así que los detectores no se enteran de dónde vino.
 * Se procesa en el navegador; el fichero no sale de él.
 */

export type MotivoIlegible = 'xls-antiguo' | 'ilegible';

export class FicheroIlegible extends Error {
	constructor(public motivo: MotivoIlegible) {
		super(motivo);
	}
}

/** Lo máximo que se descomprime de un `.xlsx`: un zip pequeño puede esconder gigas. */
const MAX_DESCOMPRIMIDO = 40 * 1024 * 1024;

const empiezaPor = (bytes: Uint8Array, ...firma: number[]) => firma.every((b, i) => bytes[i] === b);

/** El texto del fichero, sea cual sea su formato. */
export async function leerFichero(contenido: ArrayBuffer): Promise<string> {
	const bytes = new Uint8Array(contenido);
	if (empiezaPor(bytes, 0x50, 0x4b, 0x03, 0x04)) return libroExcelACsv(bytes);
	if (empiezaPor(bytes, 0xd0, 0xcf, 0x11, 0xe0)) throw new FicheroIlegible('xls-antiguo');

	const texto = decodificar(bytes);
	return /^\s*<(!doctype|html|head|meta|table|\?xml)/i.test(texto) ? tablasHtmlACsv(texto) : texto;
}

/** UTF-8 si lo es de verdad, y si no Windows-1252, que incluye ISO-8859-1. */
export function decodificar(bytes: Uint8Array): string {
	if (empiezaPor(bytes, 0xff, 0xfe)) return new TextDecoder('utf-16le').decode(bytes);
	if (empiezaPor(bytes, 0xfe, 0xff)) return new TextDecoder('utf-16be').decode(bytes);
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
	} catch {
		return new TextDecoder('windows-1252').decode(bytes);
	}
}

/**
 * Una fila de CSV. Se entrecomilla también lo que lleva comas o tabuladores: quien detecta el
 * separador los cuenta, y una columna de nombres con comas le haría elegir la coma.
 */
function filaCsv(celdas: string[]): string {
	return celdas
		.map((celda) => {
			const limpia = celda.replace(/\s+/g, ' ').trim();
			return /[;,"\t]/.test(limpia) ? `"${limpia.replace(/"/g, '""')}"` : limpia;
		})
		.join(';');
}

/**
 * Las tablas de un HTML, una detrás de otra y separadas por una línea en blanco.
 *
 * ⚠️ Las celdas unidas se reparten por todas las columnas que ocupan. Sin eso, la segunda fila de
 * la cabecera de Inversis —dos celdas debajo de «Fechas»— corría todas las demás de sitio.
 */
export function tablasHtmlACsv(html: string): string {
	const doc = new DOMParser().parseFromString(html, 'text/html');
	const tablas = [...doc.querySelectorAll('table')].filter((t) => !t.querySelector('table'));

	const bloques = tablas.map((tabla) => {
		const filas: string[][] = [];
		const esCabecera: boolean[] = [];
		for (const [f, tr] of [...tabla.querySelectorAll('tr')].entries()) {
			filas[f] ??= [];
			const celdas = [...tr.children].filter((c) => /^T[HD]$/.test(c.tagName));
			esCabecera[f] = celdas.length > 0 && celdas.every((c) => c.tagName === 'TH');
			let col = 0;
			for (const celda of celdas) {
				while (filas[f][col] !== undefined) col++;
				// Excel guarda ahí el número sin formatear, que es mejor que el que se ve.
				const texto = celda.getAttribute('x:num') || celda.textContent || '';
				const ancho = Math.min(Number(celda.getAttribute('colspan')) || 1, 100);
				const alto = Math.min(Number(celda.getAttribute('rowspan')) || 1, 100);
				for (let i = 0; i < alto; i++) {
					filas[f + i] ??= [];
					for (let j = 0; j < ancho; j++) filas[f + i][col + j] = texto;
				}
				col += ancho;
			}
		}

		// Varias filas de cabecera se funden en una: «Fechas» + «Liquidación».
		const cabeceras = esCabecera.findIndex((es) => !es);
		const n = cabeceras === -1 ? 0 : cabeceras;
		const ancho = Math.max(0, ...filas.map((f) => f.length));
		const completa = (fila: string[]) => Array.from({ length: ancho }, (_, c) => fila[c] ?? '');
		const cuerpo = filas.slice(n).map(completa);
		if (n === 0) return cuerpo;
		const cabecera = completa([]).map((_, c) =>
			[...new Set(filas.slice(0, n).map((f) => (f[c] ?? '').trim()).filter(Boolean))].join(' ')
		);
		return [cabecera, ...cuerpo];
	});

	const conDatos = bloques.filter((filas) => filas.length > 1);
	if (conDatos.length === 0) throw new FicheroIlegible('ilegible');
	return conDatos.map((filas) => filas.map(filaCsv).join('\n')).join('\n\n');
}

// ─── .xlsx ──────────────────────────────────────────────────────────────

interface EntradaZip {
	metodo: number;
	tamano: number;
	inicio: number;
}

/** El índice de un zip, que está al final del fichero. */
function indiceDelZip(bytes: Uint8Array): Map<string, EntradaZip> {
	const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let fin = bytes.length - 22;
	while (fin >= 0 && vista.getUint32(fin, true) !== 0x06054b50) fin--;
	if (fin < 0) throw new FicheroIlegible('ilegible');

	const entradas = new Map<string, EntradaZip>();
	let p = vista.getUint32(fin + 16, true);
	for (let i = vista.getUint16(fin + 10, true); i > 0; i--) {
		if (vista.getUint32(p, true) !== 0x02014b50) break;
		const largoNombre = vista.getUint16(p + 28, true);
		const nombre = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + largoNombre));
		entradas.set(nombre, {
			metodo: vista.getUint16(p + 10, true),
			tamano: vista.getUint32(p + 20, true),
			inicio: vista.getUint32(p + 42, true)
		});
		p += 46 + largoNombre + vista.getUint16(p + 30, true) + vista.getUint16(p + 32, true);
	}
	return entradas;
}

async function extraer(bytes: Uint8Array, entrada: EntradaZip): Promise<string> {
	const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const datos =
		entrada.inicio + 30 + vista.getUint16(entrada.inicio + 26, true) + vista.getUint16(entrada.inicio + 28, true);
	const comprimido = bytes.slice(datos, datos + entrada.tamano);
	if (entrada.metodo === 0) return new TextDecoder().decode(comprimido);
	if (entrada.metodo !== 8 || typeof DecompressionStream === 'undefined') {
		throw new FicheroIlegible('ilegible');
	}

	const descompresor = new DecompressionStream('deflate-raw');
	const escritor = descompresor.writable.getWriter();
	// Los errores salen por el lado de lectura; aquí solo se evita el rechazo sin dueño.
	escritor.write(comprimido).catch(() => {});
	escritor.close().catch(() => {});

	const lector = descompresor.readable.getReader();
	const decodificador = new TextDecoder();
	let texto = '';
	let total = 0;
	for (;;) {
		const { done, value } = await lector.read();
		if (done) return texto + decodificador.decode();
		total += value.length;
		if (total > MAX_DESCOMPRIMIDO) {
			await lector.cancel();
			throw new FicheroIlegible('ilegible');
		}
		texto += decodificador.decode(value, { stream: true });
	}
}

const xml = (texto: string) => new DOMParser().parseFromString(texto, 'application/xml');
const etiquetas = (nodo: Document | Element, nombre: string) => [...nodo.getElementsByTagNameNS('*', nombre)];

/** Qué estilos de celda son fechas. En un `.xlsx` una fecha es un número con formato. */
function estilosDeFecha(estilos: Document): Set<number> {
	const propios = new Map(
		etiquetas(estilos, 'numFmt').map((n) => [Number(n.getAttribute('numFmtId')), n.getAttribute('formatCode') ?? ''])
	);
	const esFecha = (id: number) =>
		(id >= 14 && id <= 22) ||
		(id >= 45 && id <= 47) ||
		/[dy]/i.test((propios.get(id) ?? '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));
	const formatos = etiquetas(estilos, 'cellXfs')[0];
	return new Set(
		(formatos ? etiquetas(formatos, 'xf') : []).flatMap((xf, i) =>
			esFecha(Number(xf.getAttribute('numFmtId'))) ? [i] : []
		)
	);
}

/** Días desde 1900 —o desde 1904, según el libro— al formato que lee `parseBrokerDate`. */
function fechaDeExcel(serie: number, desde1904: boolean): string {
	const ms = Math.round((serie - (desde1904 ? 24107 : 25569)) * 86400) * 1000;
	const [dia, hora] = new Date(ms).toISOString().slice(0, 19).split('T');
	return hora === '00:00:00' ? dia : `${dia} ${hora}`;
}

/** Sin notación científica, que al leerla como texto perdería el exponente. */
function numeroLlano(valor: string): string {
	return /e/i.test(valor) ? Number(valor).toFixed(12).replace(/\.?0+$/, '') : valor;
}

const columnaDe = (referencia: string) =>
	[...(referencia.match(/^[A-Z]+/)?.[0] ?? 'A')].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;

/** Las hojas de un `.xlsx`, una detrás de otra y separadas por una línea en blanco. */
export async function libroExcelACsv(bytes: Uint8Array): Promise<string> {
	try {
		const zip = indiceDelZip(bytes);
		const leer = async (nombre: string) => {
			const entrada = zip.get(nombre);
			return entrada ? xml(await extraer(bytes, entrada)) : null;
		};

		const [compartidas, estilos, libro] = await Promise.all([
			leer('xl/sharedStrings.xml'),
			leer('xl/styles.xml'),
			leer('xl/workbook.xml')
		]);
		const textos = compartidas
			? etiquetas(compartidas, 'si').map((si) => etiquetas(si, 't').map((t) => t.textContent ?? '').join(''))
			: [];
		const fechas = estilos ? estilosDeFecha(estilos) : new Set<number>();
		const base1904 = libro ? etiquetas(libro, 'workbookPr')[0]?.getAttribute('date1904') : null;
		const desde1904 = base1904 === '1' || base1904 === 'true';

		const nombres = [...zip.keys()].filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort();
		const hojas: string[] = [];
		for (const nombre of nombres) {
			const hoja = (await leer(nombre))!;
			const lineas: string[] = [];
			let anterior = 0;
			for (const fila of etiquetas(hoja, 'row')) {
				const numero = Number(fila.getAttribute('r')) || anterior + 1;
				// Un hueco entre filas separa tablas, igual que una línea en blanco en un CSV.
				if (anterior > 0 && numero > anterior + 1) lineas.push('');
				anterior = numero;

				const celdas: string[] = [];
				for (const [i, c] of etiquetas(fila, 'c').entries()) {
					const col = c.getAttribute('r') ? columnaDe(c.getAttribute('r')!) : i;
					const tipo = c.getAttribute('t');
					const valor = etiquetas(c, 'v')[0]?.textContent ?? '';
					if (tipo === 's') celdas[col] = textos[Number(valor)] ?? '';
					else if (tipo === 'inlineStr') celdas[col] = etiquetas(c, 't').map((t) => t.textContent ?? '').join('');
					else if (tipo || valor === '') celdas[col] = valor;
					else if (fechas.has(Number(c.getAttribute('s')))) celdas[col] = fechaDeExcel(Number(valor), desde1904);
					else celdas[col] = numeroLlano(valor);
				}
				const linea = Array.from(celdas, (c) => c ?? '');
				lineas.push(linea.some((c) => c.trim()) ? filaCsv(linea) : '');
			}
			if (lineas.some(Boolean)) hojas.push(lineas.join('\n'));
		}
		if (hojas.length === 0) throw new FicheroIlegible('ilegible');
		return hojas.join('\n\n');
	} catch (e) {
		if (e instanceof FicheroIlegible) throw e;
		throw new FicheroIlegible('ilegible');
	}
}
