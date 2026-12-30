import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * El repertorio del diseño anterior no vuelve.
 *
 * La portada cambió en la 1.26.0 y catorce páginas siguieron con el morado, los degradados y el
 * cristal de antes sin que nada se pusiera rojo: el contraste estaba bien y la página se veía.
 */

/** Degradados que dicen algo, con su motivo. */
const DEGRADADOS: Record<string, string> = {
	'src/routes/layout.css': 'el brillo que recorre un hueco mientras carga (`.shimmer`)',
	'src/lib/components/DeviationTreemap.svelte': 'la leyenda del mapa, que es una escala continua'
};

/** Clases de `layout.css` que pintan. Definir otra con el mismo nombre hereda la suya sin avisar. */
const RESERVADAS = ['cifra', 'supuesto', 'celda', 'velo', 'pub-titular', 'pub-seccion', 'pub-boton'];

function ficheros(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const ruta = join(dir, e.name).replaceAll('\\', '/');
		if (e.isDirectory()) return ficheros(ruta);
		return /\.(svelte|css|html)$/.test(e.name) ? [ruta] : [];
	});
}

const FUENTES = [...ficheros('src'), 'static/offline.html'].map((ruta) => ({
	ruta,
	texto: readFileSync(ruta, 'utf8')
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/^\s*\/\/.*$/gm, '')
}));

const COLOR = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(\s*\d+[\s,]+\d+[\s,]+\d+[^)]*\)/gi;

function canales(c: string): [number, number, number] {
	if (c.startsWith('#')) {
		const h = c.length === 4 ? [...c.slice(1)].map((d) => d + d).join('') : c.slice(1);
		return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
	}
	return c.match(/\d+/g)!.slice(0, 3).map(Number) as [number, number, number];
}

function tono(c: string): { croma: number; grados: number } {
	const [r, g, b] = canales(c);
	const max = Math.max(r, g, b);
	const croma = max - Math.min(r, g, b);
	if (!croma) return { croma, grados: 0 };
	const h = max === r ? ((g - b) / croma) % 6 : max === g ? (b - r) / croma + 2 : (r - g) / croma + 4;
	return { croma, grados: (h * 60 + 360) % 360 };
}

/** Del índigo de Tailwind al magenta, y con color de verdad: los grises azulados no cuentan. */
const esMorado = (c: string) => {
	const { croma, grados } = tono(c);
	return croma > 70 && grados >= 238 && grados <= 310;
};

function hallazgos(busca: (texto: string) => string[], exentos: Record<string, string> = {}) {
	return FUENTES.filter(({ ruta }) => !(ruta in exentos)).flatMap(({ ruta, texto }) =>
		busca(texto).map((h) => `${ruta}: ${h.trim().slice(0, 90)}`)
	);
}

describe('el diseño anterior no vuelve', () => {
	it('el detector de morado distingue', () => {
		expect(['#8b5cf6', '#7c3aed', '#4f46e5', 'rgba(139, 92, 246, 0.1)', '#a78bfa'].every(esMorado)).toBe(true);
		expect(['#2563eb', '#1f4fd8', '#60a5fa', '#8a8aa0', '#14141a', '#c62a1b'].some(esMorado)).toBe(false);
	});

	it('no hay morado en la interfaz', () => {
		expect(hallazgos((t) => (t.match(COLOR) ?? []).filter(esMorado))).toEqual([]);
	});

	it('los únicos degradados son los que dicen algo', () => {
		const busca = (t: string) => t.match(/(?:linear|radial|conic)-gradient\([^;]*/g) ?? [];
		expect(hallazgos(busca, DEGRADADOS)).toEqual([]);
		for (const ruta of Object.keys(DEGRADADOS)) {
			expect(busca(FUENTES.find((f) => f.ruta === ruta)!.texto), `${ruta} ya no necesita excepción`).not.toEqual([]);
		}
	});

	it('no hay cristal', () => {
		expect(hallazgos((t) => t.match(/backdrop-(?:filter|blur)[^;"]*/g) ?? [])).toEqual([]);
	});

	it('ninguna sombra lleva color', () => {
		const busca = (t: string) =>
			(t.match(/(?:box-shadow:|drop-shadow\()[^;]*/g) ?? []).filter((s) =>
				(s.match(COLOR) ?? []).some((c) => tono(c).croma > 40)
			);
		expect(hallazgos(busca)).toEqual([]);
	});

	it('ningún componente reutiliza el nombre de una clase global que pinta', () => {
		const regla = new RegExp(`^\\s*\\.(?:${RESERVADAS.join('|')})(?![\\w-])[^{};]*\\{`, 'gm');
		expect(hallazgos((t) => t.match(regla) ?? [], { 'src/routes/layout.css': 'donde se definen' })).toEqual([]);
	});
});
