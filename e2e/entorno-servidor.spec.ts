import { test, expect } from '@playwright/test';

/**
 * El servidor compilado recibe sus variables de entorno.
 *
 * ⚠️ Existe porque el fallo que vigila **no se parece a un fallo**. Al pasar a SvelteKit 3, una
 * regla de empaquetado del navegador se aplicaba también al servidor y las claves se leían antes
 * de existir: compilaba, los unitarios y los demás E2E pasaban y la API respondía 200, pero sin
 * caché, sin límite de peticiones y sin poder mandar correos. Los unitarios no lo ven porque no
 * pasan por el empaquetado.
 *
 * `util/redis-falso.mjs` dice que esta IP ya lleva 999 mensajes a soporte. Si la petición sale
 * rechazada (429), la clave llegó; si no, no. Y al cortarse ahí no se manda ningún correo.
 */
test('la API lee las claves de Redis del entorno, no un valor vacío', async ({ request }) => {
	const respuesta = await request.post('/api/support', {
		data: { type: 'bug', email: 'a@example.com', subject: 'x', message: 'y' }
	});
	expect(respuesta.status()).toBe(429);

	const credenciales = await (await request.get('http://127.0.0.1:4174/credenciales')).json();
	expect(credenciales).toEqual(['Bearer clave-de-los-e2e']);
});
