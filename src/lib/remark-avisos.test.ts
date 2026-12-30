import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { opcionesKit } from '../../kit.config.js';

/** Con la cadena real de `kit.config.js`: un plugin correcto que nadie enchufa no arregla nada. */
const mdsvex = [opcionesKit().preprocess].flat()[0]!;
const compila = async (content: string, filename = 'x.md') =>
	(await mdsvex.markup!({ content, filename }))!.code;

const RAIZ = 'src/content/blog';
const articulos = ['es', 'en'].flatMap((lang) =>
	readdirSync(`${RAIZ}/${lang}`)
		.filter((f) => f.endsWith('.md'))
		.map((f) => `${RAIZ}/${lang}/${f}`)
);
const conAviso = articulos.filter((f) => /^> \[!/m.test(readFileSync(f, 'utf8')));

describe('avisos de Markdown', () => {
	it('hay artículos con avisos que comprobar', () => {
		expect(conAviso.length).toBeGreaterThan(20);
	});

	it.each(conAviso)('%s no enseña la marca y conserva cada aviso', async (fichero) => {
		const fuente = readFileSync(fichero, 'utf8');
		const html = await compila(fuente, fichero);
		expect(html).not.toMatch(/\[?!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\b/);
		expect(html.match(/<blockquote class="aviso">/g)).toHaveLength(
			fuente.match(/^> \[!/gm)!.length
		);
	});

	it('conserva el formato que va justo detrás de la marca', async () => {
		expect(await compila('> [!NOTE]\n> **Ojo** con esto')).toMatch(
			/<blockquote class="aviso">\s*<p><strong>Ojo<\/strong> con esto<\/p>/
		);
	});

	it('una cita normal se queda como está', async () => {
		const html = await compila('> Compra el pajar.');
		expect(html).toContain('<blockquote>');
		expect(html).toContain('Compra el pajar.');
	});
});
