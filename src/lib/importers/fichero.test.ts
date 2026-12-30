import { describe, it, expect } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { FicheroIlegible, decodificar, leerFichero, tablasHtmlACsv } from './fichero';

const bytes = (...trozos: (string | number[] | Uint8Array)[]): ArrayBuffer => {
	const partes = trozos.map((t) => (typeof t === 'string' ? new TextEncoder().encode(t) : Uint8Array.from(t)));
	const todo = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
	let i = 0;
	for (const p of partes) {
		todo.set(p, i);
		i += p.length;
	}
	return todo.buffer;
};
/** El texto en Windows-1252, que para estas letras coincide con su punto de código. */
const latin1 = (texto: string) => [...texto].map((c) => c.charCodeAt(0));

describe('la codificación', () => {
	it('lee UTF-8 y Windows-1252 sin que se lo digan', async () => {
		expect(await leerFichero(bytes('Suscripción;1'))).toBe('Suscripción;1');
		expect(await leerFichero(bytes(latin1('Suscripción;1')))).toBe('Suscripción;1');
	});

	it('lee UTF-16 con su marca, que es como guarda Excel el «texto Unicode»', () => {
		const le = [0xff, 0xfe, ...[...'año'].flatMap((c) => [c.charCodeAt(0) & 0xff, c.charCodeAt(0) >> 8])];
		const be = [0xfe, 0xff, ...[...'año'].flatMap((c) => [c.charCodeAt(0) >> 8, c.charCodeAt(0) & 0xff])];
		expect(decodificar(Uint8Array.from(le))).toBe('año');
		expect(decodificar(Uint8Array.from(be))).toBe('año');
	});
});

describe('las tablas HTML con extensión .xls', () => {
	it('reparte las celdas unidas y funde las dos filas de la cabecera', async () => {
		const html = `<html><body><table>
			<tr><th rowspan="2">Producto</th><th colspan="2">Fechas</th><th rowspan="2">Importe</th></tr>
			<tr><th>Operación</th><th>Liquidación</th></tr>
			<tr><td>Fondo A, clase R</td><td>01/02/2025</td><td>03/02/2025</td><td>1.000,50</td></tr>
		</table></body></html>`;
		expect(await leerFichero(bytes(html))).toBe(
			'Producto;Fechas Operación;Fechas Liquidación;Importe\n"Fondo A, clase R";01/02/2025;03/02/2025;"1.000,50"'
		);
	});

	it('prefiere el número sin formatear que Excel deja en x:num', () => {
		expect(tablasHtmlACsv('<table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td x:num="12.3456">12,35</td></tr></table>')).toBe(
			'a;b\nc;12.3456'
		);
	});

	it('de dos tablas salen dos bloques, y la maquetación que las envuelve no cuenta', () => {
		const t = (x: string) => `<table><tr><td>${x}</td></tr><tr><td>1</td></tr></table>`;
		expect(tablasHtmlACsv(`<table><tr><td>${t('a')}${t('b')}</td></tr></table>`)).toBe('a\n1\n\nb\n1');
	});

	it('una página sin tablas no es un extracto', async () => {
		await expect(leerFichero(bytes('<html><body>Inicie sesión</body></html>'))).rejects.toMatchObject({
			motivo: 'ilegible'
		});
	});
});

// ─── .xlsx ───────────────────────────────────────────────────────────────

/** Un zip de los de verdad, comprimido salvo que se diga, con lo justo para que se pueda leer. */
function zip(ficheros: Record<string, string>, comprimir = true): ArrayBuffer {
	const u16 = (v: number) => [v & 0xff, (v >> 8) & 0xff];
	const u32 = (v: number) => [...u16(v & 0xffff), ...u16(v >>> 16)];
	const locales: number[] = [];
	const indice: number[] = [];
	for (const [nombre, texto] of Object.entries(ficheros)) {
		const crudo = new TextEncoder().encode(texto);
		const datos = comprimir ? new Uint8Array(deflateRawSync(crudo)) : crudo;
		const n = [...new TextEncoder().encode(nombre)];
		const comun = [...u16(comprimir ? 8 : 0), ...u32(0), ...u32(0), ...u32(datos.length), ...u32(crudo.length), ...u16(n.length)];
		const inicio = locales.length;
		locales.push(...u32(0x04034b50), ...u16(20), ...u16(0), ...comun, ...u16(0), ...n, ...datos);
		indice.push(...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...comun, ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(inicio), ...n);
	}
	const total = Object.keys(ficheros).length;
	return bytes(locales, indice, [...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(total), ...u16(total), ...u32(indice.length), ...u32(locales.length), ...u16(0)]);
}

const LIBRO = {
	'xl/workbook.xml': '<workbook><workbookPr/></workbook>',
	'xl/styles.xml':
		'<styleSheet><numFmts><numFmt numFmtId="170" formatCode="dd/mm/yyyy"/><numFmt numFmtId="171" formatCode="0.00&quot; day&quot;"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="170"/><xf numFmtId="171"/></cellXfs></styleSheet>',
	'xl/sharedStrings.xml': '<sst><si><t>Fecha</t></si><si><r><t>ISI</t></r><r><t>N</t></r></si></sst>',
	'xl/worksheets/sheet1.xml': `<worksheet><sheetData>
		<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="D1" t="inlineStr"><is><t>Títulos</t></is></c></row>
		<row r="2"><c r="A2" s="1"><v>45698</v></c><c r="B2" t="str"><v>IE00TEST0001</v></c><c r="D2"><v>1.5E-3</v></c></row>
		<row r="5"><c r="A5" s="2"><v>45698</v></c></row>
	</sheetData></worksheet>`
};
/** Fechas en serie, texto compartido y en línea, una columna vacía, un exponente y un hueco entre tablas. */
const ESPERADO = 'Fecha;ISIN;;Títulos\n2025-02-10;IE00TEST0001;;0.0015\n\n45698';

describe('.xlsx', () => {
	it('lee la hoja con sus fechas, sus textos y sus huecos', async () => {
		expect(await leerFichero(zip(LIBRO))).toBe(ESPERADO);
		expect(await leerFichero(zip(LIBRO, false))).toBe(ESPERADO);
	});

	it('respeta los libros que cuentan los días desde 1904, los de Excel para Mac', async () => {
		const mac = { ...LIBRO, 'xl/workbook.xml': '<workbook><workbookPr date1904="1"/></workbook>' };
		expect(await leerFichero(zip(mac))).toContain('2029-02-11;');
	});

	it('conserva la hora cuando la hay', async () => {
		const conHora = { ...LIBRO, 'xl/worksheets/sheet1.xml': LIBRO['xl/worksheets/sheet1.xml'].replace('45698<', '45698.75<') };
		expect(await leerFichero(zip(conHora))).toContain('2025-02-10 18:00:00;');
	});

	it('un zip que no es una hoja de cálculo se dice, no revienta', async () => {
		await expect(leerFichero(zip({ 'foto.txt': 'x' }))).rejects.toBeInstanceOf(FicheroIlegible);
		await expect(leerFichero(bytes([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]))).rejects.toMatchObject({ motivo: 'ilegible' });
	});

	it('el Excel binario antiguo se reconoce para poder explicarlo', async () => {
		await expect(leerFichero(bytes([0xd0, 0xcf, 0x11, 0xe0, 0]))).rejects.toMatchObject({ motivo: 'xls-antiguo' });
	});
});
