import { redis } from './redis';

// Fallback en memoria para desarrollo local
const memoryLimits = new Map<string, number[]>();

export interface RateLimitConfig {
	limit: number;
	windowSeconds: number;
	prefix: string;
}

/**
 * Identidad con la que se cuenta a un cliente.
 *
 * ⚠️ En IPv6 se cuenta por bloque /64, no por dirección completa: es el bloque mínimo que un
 * operador entrega a una sola casa o a un solo servidor, así que quien tiene uno dispone de
 * 2^64 direcciones y puede estrenar una en cada petición. Contando la dirección entera, el
 * límite no limita a nadie que quiera saltárselo. En IPv4 no hay nada que agrupar.
 */
export function claveDeCliente(ip: string): string {
	// `::ffff:1.2.3.4` es una IPv4 vestida de IPv6: agruparla por /64 metería a todo el
	// tráfico IPv4 en el mismo cubo.
	if (!ip.includes(':') || ip.includes('.')) return ip;
	const [izquierda, derecha] = ip.toLowerCase().split('%')[0].split('::');
	const grupos = izquierda ? izquierda.split(':') : [];
	if (derecha !== undefined) {
		const cola = derecha ? derecha.split(':') : [];
		while (grupos.length + cola.length < 8) grupos.push('0');
		grupos.push(...cola);
	}
	return `${grupos
		.slice(0, 4)
		.map((g) => g.replace(/^0+(?=.)/, ''))
		.join(':')}::/64`;
}

/**
 * Comprueba si la IP ha superado el rate limit establecido.
 * Utiliza Redis si está configurado; de lo contrario, recurre a un fallback en memoria.
 */
export async function checkRateLimit(ip: string, config: RateLimitConfig): Promise<boolean> {
	const cliente = claveDeCliente(ip);

	if (redis) {
		const key = `rl:${config.prefix}:${cliente}`;
		try {
			/**
			 * ⚠️ La caducidad y el incremento van en **una sola transacción**, y es lo que
			 * impide que una IP quede bloqueada para siempre.
			 *
			 * Antes eran dos peticiones HTTP (`incr` y luego `expire`): si la primera salía y
			 * la segunda no, la clave quedaba sin caducidad y el contador no se reiniciaba
			 * nunca. Se cubrió el caso de que `expire` lanzara, pero no el de que la función
			 * serverless **muriese entre las dos** —un timeout, un despliegue—, donde no queda
			 * nadie vivo para ejecutar el `catch`. `SET … NX EX` crea la ventana ya con fecha
			 * de muerte y sólo si no existía; `INCR` conserva el TTL que encuentre.
			 */
			const [, count] = await redis
				.multi()
				.set(key, 0, { nx: true, ex: config.windowSeconds })
				.incr(key)
				.exec<[unknown, number]>();
			return count <= config.limit;
		} catch (e) {
			console.error(`Error en Redis rate limit para ${config.prefix}:`, e);
			return true; // Fallback permisivo ante errores del servidor de Redis
		}
	}

	// Fallback local en memoria para desarrollo
	const now = Date.now();
	const key = `${config.prefix}:${cliente}`;
	const requests = memoryLimits.get(key) || [];
	const recent = requests.filter(t => now - t < config.windowSeconds * 1000);
	
	if (recent.length >= config.limit) return false;
	
	recent.push(now);
	memoryLimits.set(key, recent);

	// Limpieza periódica para evitar fugas de memoria
	if (memoryLimits.size > 1000) {
		for (const [k, times] of memoryLimits) {
			if (times.every(t => now - t > config.windowSeconds * 1000)) {
				memoryLimits.delete(k);
			}
		}
	}
	return true;
}
