import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Variables de entorno que lee el código a través de SvelteKit (las `VITE_FIREBASE_*` van por
 * `import.meta.env`, que es cosa de Vite).
 *
 * ⚠️ Todas son **opcionales**: sin `schema`, SvelteKit exige que existan y el arranque falla. Una
 * copia limpia sin Upstash ni Resend tiene que seguir compilando, y en Vercel solo existe una de
 * las dos formas de las claves de Redis (con el prefijo `corebalance_` que pone la integración).
 */
const opcional = (valor: string | undefined) => valor;

export const variables = defineEnvVars({
	/**
	 * `static`: se decide al compilar, como siempre. Si se leyera al arrancar, el navegador
	 * recibiría el valor por otra vía y elegir almacén —local o nube— dejaría de ser una
	 * propiedad del despliegue.
	 */
	PUBLIC_USE_FIREBASE: { public: true, static: true, schema: opcional },
	KV_REST_API_URL: { schema: opcional },
	KV_REST_API_TOKEN: { schema: opcional },
	corebalance_KV_REST_API_URL: { schema: opcional },
	corebalance_KV_REST_API_TOKEN: { schema: opcional },
	RESEND_API_KEY: { schema: opcional },
	SUPPORT_EMAIL: { schema: opcional }
});
