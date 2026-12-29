import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * El limitador es lo único que protege los cuatro endpoints de la API, y no tenía
 * ni un test. Tiene además dos ramas que no pueden convivir en un mismo módulo
 * cargado —Redis o memoria, según haya credenciales— así que cada escenario
 * reimporta el módulo con `./redis` mockeado a una cosa u otra. `vi.resetModules()`
 * es también lo que deja el `memoryLimits` global limpio entre tests: sin eso, el
 * contador de un caso contaminaría al siguiente.
 */
const cargar = async (redis: unknown) => {
	vi.resetModules();
	vi.doMock('./redis', () => ({ redis }));
	return (await import('./rateLimit')).checkRateLimit;
};

const CONFIG = { limit: 3, windowSeconds: 60, prefix: 'test' };

afterEach(() => {
	vi.doUnmock('./redis');
	vi.useRealTimers();
});

describe('con Redis configurado', () => {
	/** Un Upstash de mentira con lo único que importa aquí: el contador y su fecha de muerte. */
	const nuevoRedis = () => {
		const claves = new Map<string, { n: number; ex: number | null }>();
		const multi = () => {
			const ordenes: Array<() => unknown> = [];
			const tx = {
				set(k: string, n: number, { nx, ex }: { nx: true; ex: number }) {
					ordenes.push(() => {
						if (nx && claves.has(k)) return null;
						claves.set(k, { n, ex });
						return 'OK';
					});
					return tx;
				},
				incr(k: string) {
					ordenes.push(() => {
						const actual = claves.get(k) ?? { n: 0, ex: null };
						claves.set(k, { ...actual, n: actual.n + 1 });
						return actual.n + 1;
					});
					return tx;
				},
				exec: async () => ordenes.map((o) => o())
			};
			return tx;
		};
		return { claves, multi };
	};

	it('deja pasar hasta el límite y corta a partir de ahí', async () => {
		const redis = nuevoRedis();
		const checkRateLimit = await cargar(redis);

		for (let i = 0; i < CONFIG.limit; i++) {
			expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(true);
		}
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(false);
	});

	/**
	 * ⚠️ El modo de fallo feo: una clave sin caducidad no se reinicia nunca y bloquea esa IP
	 * **para siempre**. Con `incr` y `expire` por separado bastaba con que la función muriese
	 * entre las dos. Aquí se exige que la clave nazca ya con su fecha de muerte, y que las
	 * visitas siguientes no la aplacen.
	 */
	it('la clave nace con caducidad, en la misma transacción que cuenta', async () => {
		const redis = nuevoRedis();
		const checkRateLimit = await cargar(redis);

		await checkRateLimit('2.2.2.2', CONFIG);
		expect(redis.claves.get('rl:test:2.2.2.2')).toEqual({ n: 1, ex: 60 });

		await checkRateLimit('2.2.2.2', { ...CONFIG, windowSeconds: 999 });
		expect(redis.claves.get('rl:test:2.2.2.2')).toEqual({ n: 2, ex: 60 });
	});

	it('separa por IP y por prefijo, que es lo que evita que un endpoint agote a otro', async () => {
		const redis = nuevoRedis();
		const checkRateLimit = await cargar(redis);

		await checkRateLimit('3.3.3.3', CONFIG);
		await checkRateLimit('3.3.3.3', { ...CONFIG, prefix: 'otro' });

		expect([...redis.claves.keys()]).toEqual(['rl:test:3.3.3.3', 'rl:otro:3.3.3.3']);
	});

	/**
	 * Decisión deliberada que conviene tener fijada: si Redis falla, **se deja pasar**.
	 * Un limitador caído no puede convertirse en una caída del servicio; el precio es
	 * quedarse sin protección justo mientras dure la avería.
	 */
	it('si Redis se cae, deja pasar en vez de bloquear el servicio', async () => {
		const checkRateLimit = await cargar({
			multi: () => {
				throw new Error('Upstash no responde');
			}
		});

		expect(await checkRateLimit('4.4.4.4', CONFIG)).toBe(true);
	});
});

describe('claveDeCliente', () => {
	const clave = async (ip: string) => {
		vi.resetModules();
		vi.doMock('./redis', () => ({ redis: null }));
		return (await import('./rateLimit')).claveDeCliente(ip);
	};

	it('una IPv4 se cuenta entera, también vestida de IPv6', async () => {
		expect(await clave('1.2.3.4')).toBe('1.2.3.4');
		expect(await clave('::ffff:1.2.3.4')).toBe('::ffff:1.2.3.4');
	});

	it('una casa entera en IPv6 es un solo cliente, y la de al lado es otro', async () => {
		const casa = '2001:db8:1:2::/64';
		expect(await clave('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(casa);
		expect(await clave('2001:db8:1:2::1')).toBe(casa);
		expect(await clave('2001:0DB8:0001:0002::9')).toBe(casa);
		expect(await clave('2001:db8:1:3::1')).not.toBe(casa);
	});

	it('entiende la forma abreviada cuando el hueco cae dentro del prefijo', async () => {
		expect(await clave('::1')).toBe('0:0:0:0::/64');
		expect(await clave('2001:db8::1')).toBe('2001:db8:0:0::/64');
	});
});

describe('sin Redis, con el fallback en memoria', () => {
	beforeEach(() => {
		// Es aritmética de tiempo: contra el reloj real, la ventana se probaría sola y
		// mal. Fecha fija, como en el resto del repo.
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-08-07T12:00:00Z'));
	});

	it('deja pasar hasta el límite y corta a partir de ahí', async () => {
		const checkRateLimit = await cargar(null);

		for (let i = 0; i < CONFIG.limit; i++) {
			expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(true);
		}
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(false);
	});

	it('vuelve a dejar pasar cuando la ventana ha pasado', async () => {
		const checkRateLimit = await cargar(null);

		for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('1.1.1.1', CONFIG);
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(false);

		vi.setSystemTime(new Date('2026-08-07T12:01:01Z')); // 61 s después
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(true);
	});

	/**
	 * La ventana es deslizante, no un cubo que se vacía de golpe: a los 30 segundos
	 * las peticiones anteriores siguen contando. Sin este caso, un cambio a ventana
	 * fija pasaría desapercibido y multiplicaría por dos el tráfico admitido en el
	 * borde.
	 */
	it('la ventana desliza: a medio camino las peticiones antiguas siguen contando', async () => {
		const checkRateLimit = await cargar(null);

		for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('1.1.1.1', CONFIG);
		vi.setSystemTime(new Date('2026-08-07T12:00:30Z')); // 30 s, media ventana
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(false);
	});

	it('cada IP lleva su propia cuenta', async () => {
		const checkRateLimit = await cargar(null);

		for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('1.1.1.1', CONFIG);
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(false);
		expect(await checkRateLimit('9.9.9.9', CONFIG)).toBe(true);
	});

	it('cada endpoint lleva la suya, aunque sea la misma IP', async () => {
		const checkRateLimit = await cargar(null);

		for (let i = 0; i < CONFIG.limit; i++) await checkRateLimit('1.1.1.1', CONFIG);
		expect(await checkRateLimit('1.1.1.1', CONFIG)).toBe(false);
		expect(await checkRateLimit('1.1.1.1', { ...CONFIG, prefix: 'search' })).toBe(true);
	});
});
