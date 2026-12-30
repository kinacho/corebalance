import { describe, it, expect } from 'vitest';
import indices from './data/indices.json';
import { textoDeIndice } from './etiquetas-indice';

/** Lo que solo aparece en un texto en castellano. */
const CASTELLANO = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|y|ya|casi|mercados|empresas)\b/i;

describe('los textos del dataset, en inglés', () => {
	const textos = [
		...Object.values(indices.indices).flatMap((i) => [i.name, i.coverage]),
		...indices.overlaps.map((r) => r.note)
	];

	it.each(textos)('«%s» no sale en castellano', (texto) => {
		expect(textoDeIndice(texto, 'en')).toBeTruthy();
		expect(textoDeIndice(texto, 'en')).not.toMatch(CASTELLANO);
	});

	it('en español sale el original', () => {
		for (const texto of textos) expect(textoDeIndice(texto, 'es')).toBe(texto);
	});

	it('lo que no es del dataset pasa sin tocar', () => {
		expect(textoDeIndice('same-index', 'en')).toBe('same-index');
	});
});
