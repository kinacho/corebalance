import { describe, it, expect } from 'vitest';
import es from '../i18n/es';
import { i18nObject } from '../i18n/i18n-util';
import { loadAllLocales } from '../i18n/i18n-util.sync';
import { textoDeAviso, textoDeMotivo } from './textos';
import type { Aviso, Motivo } from './types';

loadAllLocales();
const ES = i18nObject('es');
const EN = i18nObject('en');

/** Lo que solo aparece en un texto en castellano. */
const CASTELLANO = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|un|una|no se|fila|cantidad|precio|sin|para|venta|archivo)\b/i;

const { vacio, vacia, sin_accion, ...motivos } = es.import.motivos;
const deMotivo = (codigo: string, texto: string) =>
	(texto.includes('{valor') ? { codigo, valor: 'XYZ' } : { codigo }) as Motivo;

describe('lo que dice el importador', () => {
	it.each(Object.entries(motivos))('el motivo «%s» está en inglés y conserva el dato', (codigo, enEspañol) => {
		const motivo = deMotivo(codigo, enEspañol);
		const texto = textoDeMotivo(EN, motivo);
		expect(texto).toBeTruthy();
		expect(texto).not.toMatch(CASTELLANO);
		expect(texto).not.toBe(textoDeMotivo(ES, motivo));
		expect(texto.includes('XYZ')).toBe('valor' in motivo);
	});

	const avisos: Aviso[] = [
		{ codigo: 'archivo_vacio' },
		{ codigo: 'sin_operaciones' },
		{ codigo: 'sin_posiciones', filas: 12 },
		{ codigo: 'respaldo', broker: 'MyInvestor' },
		{ codigo: 'venta_de_mas', nombre: 'Apple', titulos: 3 },
		{ codigo: 'traspaso_de_mas', nombre: 'Apple', titulos: 3 },
		{ codigo: 'venta_sin_compra', nombre: 'Apple', titulos: 3 },
		{ codigo: 'traspaso_sin_compra', nombre: 'Apple', titulos: 3 }
	];

	it('están todos los avisos', () => {
		expect(avisos.map((a) => a.codigo).sort()).toEqual(Object.keys(es.import.avisos).sort());
	});

	it.each(avisos)('el aviso «$codigo» está en inglés y conserva sus datos', ({ codigo, ...datos }) => {
		const texto = textoDeAviso(EN, { codigo, ...datos } as Aviso);
		expect(texto).not.toMatch(CASTELLANO);
		for (const dato of Object.values(datos)) expect(texto).toContain(String(dato));
	});

	it('una celda vacía se dice, no se deja entre comillas', () => {
		expect(textoDeMotivo(ES, { codigo: 'fecha', valor: ' ' })).toBe('Fecha no reconocida: "vacía"');
		expect(textoDeMotivo(ES, { codigo: 'operacion', valor: '' })).toBe('Operación no aplicable: "sin acción"');
		expect(textoDeMotivo(ES, { codigo: 'isin', valor: '' })).toBe('ISIN inválido: "vacío"');
		expect(textoDeMotivo(EN, { codigo: 'fecha', valor: '' })).toBe('Date not recognised: "empty"');
	});

	it('lo que trae el fichero sale tal cual, aunque parezca una plantilla', () => {
		expect(textoDeMotivo(EN, { codigo: 'tipo', valor: '{valor} <b>x</b>' })).toBe(
			'Operation type not recognised: "{valor} <b>x</b>"'
		);
	});
});
