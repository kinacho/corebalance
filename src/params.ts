import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	/**
	 * Sólo 'en' es un prefijo de idioma válido en la URL.
	 *
	 * El español es el idioma por defecto y vive en la raíz (`/`, `/blog`, …), así
	 * que no lleva prefijo. Restringir el matcher a 'en' es lo que evita que
	 * `[[lang=locale]]` capture rutas como `/dashboard` o `/comparativas`.
	 *
	 * ⚠️ Devuelve **el valor o `undefined`**, no un booleano (así era hasta SvelteKit 2):
	 * con `param === 'en'` a secas, `false` es un valor válido y casaría con todo.
	 */
	locale: (param) => (param === 'en' ? param : undefined)
});
