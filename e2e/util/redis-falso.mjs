import http from 'node:http';

/**
 * Un Upstash de mentira para los E2E: lo justo de su API REST para que la aplicación compilada
 * crea que tiene Redis.
 *
 * Lo arranca `playwright.config.ts` junto al `vite preview`, que recibe su dirección por las
 * variables de entorno. Sirve para dos cosas: comprobar que esas variables llegan al servidor
 * (`entorno-servidor.spec.ts`) y que los E2E no usen el Upstash de verdad cuando hay un `.env`
 * con las claves en la máquina.
 *
 * No guarda nada: toda lectura es «no está» y toda cuenta es 1. La excepción es el límite del
 * formulario de soporte, que responde siempre «999 peticiones» para que se corte antes de mandar
 * un correo. `GET /credenciales` devuelve con qué claves se le ha llamado.
 */
const PUERTO = Number(process.env.PUERTO_REDIS_FALSO ?? 4174);
const credenciales = new Set();

const responder = (/** @type {unknown[]} */ orden) => {
	const [nombre, clave] = orden.map(String);
	if (/^set$/i.test(nombre)) return { result: 'OK' };
	if (/^incr$/i.test(nombre)) return { result: clave.startsWith('rl:support') ? 999 : 1 };
	return { result: null };
};

http
	.createServer((peticion, respuesta) => {
		respuesta.setHeader('content-type', 'application/json');
		if (peticion.method === 'GET') return void respuesta.end(JSON.stringify([...credenciales]));

		credenciales.add(peticion.headers.authorization);
		let cuerpo = '';
		peticion.on('data', (trozo) => (cuerpo += trozo));
		peticion.on('end', () => {
			const ordenes = JSON.parse(cuerpo || '[]');
			respuesta.end(
				JSON.stringify(Array.isArray(ordenes[0]) ? ordenes.map(responder) : responder(ordenes))
			);
		});
	})
	.listen(PUERTO, '127.0.0.1');
