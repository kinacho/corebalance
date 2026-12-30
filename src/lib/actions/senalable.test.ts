import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { senales } from '$lib/stores/senal.svelte';
import { senalable } from './senalable';

const FONDO = { tipo: 'activo', clave: 'A' } as const;
const OTRO = { tipo: 'activo', clave: 'B' } as const;

let nodo: HTMLElement;
let accion: ReturnType<typeof senalable>;

const puntero = (tipo: string, pointerType: string) => {
	const e = new Event(tipo);
	Object.assign(e, { pointerType });
	nodo.dispatchEvent(e);
};
const tecla = (key: string) => nodo.dispatchEvent(new KeyboardEvent('keydown', { key }));

beforeEach(() => {
	nodo = document.createElement('div');
	accion = senalable(nodo, FONDO);
});

afterEach(() => {
	accion.destroy();
	senales.quitar();
});

describe('senalable', () => {
	it('con ratón se ilumina al pasar y se apaga al salir', () => {
		puntero('pointerenter', 'mouse');
		expect(senales.activa).toEqual(FONDO);
		puntero('pointerleave', 'mouse');
		expect(senales.activa).toBeNull();
	});

	it('un toque deja la marca puesta al levantar el dedo, y otro la quita', () => {
		const tocar = () => {
			puntero('pointerenter', 'touch');
			puntero('pointerleave', 'touch');
			nodo.click();
		};
		tocar();
		expect(senales.activa).toEqual(FONDO);
		tocar();
		expect(senales.activa).toBeNull();
	});

	it('un toque no cuenta como pasar por encima', () => {
		puntero('pointerenter', 'touch');
		expect(senales.activa).toBeNull();
	});

	it('pasar por otro manda mientras dura y no borra lo marcado', () => {
		senales.alternar(OTRO);
		puntero('pointerenter', 'mouse');
		expect(senales.activa).toEqual(FONDO);
		puntero('pointerleave', 'mouse');
		expect(senales.activa).toEqual(OTRO);
	});

	it('funciona con el teclado', () => {
		tecla('Enter');
		expect(senales.marcada).toEqual(FONDO);
		tecla(' ');
		expect(senales.marcada).toBeNull();
		tecla('Enter');
		tecla('Escape');
		expect(senales.marcada).toBeNull();
		tecla('a');
		expect(senales.marcada).toBeNull();
	});

	it('si el elemento desaparece con el ratón encima, no se queda encendido', () => {
		puntero('pointerenter', 'mouse');
		accion.destroy();
		expect(senales.activa).toBeNull();
	});

	it('sigue al elemento cuando cambia de fondo, y «Otros» no señala nada', () => {
		accion.update(OTRO);
		nodo.click();
		expect(senales.marcada).toEqual(OTRO);
		senales.quitar();
		accion.update(null);
		nodo.click();
		expect(senales.marcada).toBeNull();
	});
});
