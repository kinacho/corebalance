import { senales } from '$lib/stores/senal.svelte';
import type { Senal } from '$lib/senal';

/**
 * Hace que un elemento se pueda señalar: pasando el ratón, tocándolo o con el teclado.
 *
 * ⚠️ El paso por encima solo cuenta con ratón. En un móvil el toque también dispara
 * `pointerenter`, y al levantar el dedo se borraría lo que el propio toque marca.
 */
export function senalable(nodo: Element, senal: Senal | null) {
	let actual = senal;

	const entrar = (e: Event) => {
		if ((e as PointerEvent).pointerType === 'mouse') senales.apuntar(actual);
	};
	const salir = () => senales.apuntar(null);
	const alternar = () => {
		if (actual) senales.alternar(actual);
	};
	const tecla = (e: Event) => {
		const { key } = e as KeyboardEvent;
		if (key === 'Escape') senales.quitar();
		if (key !== 'Enter' && key !== ' ') return;
		e.preventDefault();
		alternar();
	};

	nodo.addEventListener('pointerenter', entrar);
	nodo.addEventListener('pointerleave', salir);
	nodo.addEventListener('click', alternar);
	nodo.addEventListener('keydown', tecla);

	return {
		update(nueva: Senal | null) {
			actual = nueva;
		},
		destroy() {
			// Si desaparece con el ratón encima no llega `pointerleave`.
			senales.apuntar(null);
			nodo.removeEventListener('pointerenter', entrar);
			nodo.removeEventListener('pointerleave', salir);
			nodo.removeEventListener('click', alternar);
			nodo.removeEventListener('keydown', tecla);
		}
	};
}
