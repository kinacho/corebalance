import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/server/redis', () => ({ redis: null }));
vi.mock('$env/dynamic/private', () => ({ env: { RESEND_API_KEY: 're_test', SUPPORT_EMAIL: 'buzon@example.com' } }));

const send = vi.fn();
vi.mock('resend', () => ({
	Resend: class {
		emails = { send: (...a: unknown[]) => send(...a) };
	}
}));

const VALIDO = { type: 'bug', email: 'ana@example.com', subject: 'Hola', message: 'No carga' };

let POST: typeof import('./+server').POST;
beforeEach(async () => {
	send.mockReset();
	send.mockResolvedValue({ data: { id: '1' }, error: null });
	// Los contadores del limitador son de módulo: se recarga para que un caso no gaste el
	// turno del siguiente.
	vi.resetModules();
	POST = (await import('./+server')).POST;
});

const enviar = (cuerpo: unknown, { ip = '10.7.0.1', tipo = 'application/json' as string | null } = {}) =>
	POST({
		request: new Request('http://localhost/api/support', {
			method: 'POST',
			headers: tipo ? { 'Content-Type': tipo } : {},
			// Bytes y no texto: a una cadena, `Request` le pone `text/plain` por su cuenta y el caso
			// «sin tipo declarado» no se estaría probando.
			body: Buffer.from(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo))
		}),
		getClientAddress: () => ip
	} as any);

describe('POST /api/support', () => {
	it('manda el correo al buzón configurado', async () => {
		const r = await enviar(VALIDO);
		expect(r.status).toBe(200);
		expect(send).toHaveBeenCalledTimes(1);
		expect(send.mock.calls[0][0]).toMatchObject({ to: 'buzon@example.com', subject: '[BUG] Hola' });
	});

	/**
	 * ⚠️ El defecto que perdía mensajes: Resend no lanza cuando rechaza, devuelve `error`. La
	 * interfaz decía «enviado» con la clave caducada o la cuota agotada.
	 */
	it('si Resend rechaza el envío, no dice que se ha enviado', async () => {
		send.mockResolvedValue({ data: null, error: { name: 'daily_quota_exceeded', message: 'x' } });
		const r = await enviar(VALIDO);
		expect(r.ok).toBe(false);
		expect(await r.json()).not.toHaveProperty('success');
	});

	it('si el envío revienta, tampoco', async () => {
		send.mockRejectedValue(new Error('red'));
		expect((await enviar(VALIDO)).status).toBe(500);
	});

	it('no deja colar HTML por ningún campo, incluida la fecha', async () => {
		const html = '<a href="https://malo.example">Responder</a>';
		await enviar({
			type: 'contact',
			email: html,
			subject: html,
			message: html,
			userAgent: html,
			timestamp: html
		});
		expect(send.mock.calls[0][0].html).not.toContain('<a ');
	});

	it('el asunto es una sola línea', async () => {
		await enviar({ ...VALIDO, subject: 'Hola\r\nBcc: otro@example.com' });
		expect(send.mock.calls[0][0].subject).toBe('[BUG] Hola Bcc: otro@example.com');
	});

	it('un tipo desconocido o ausente cuenta como contacto en vez de reventar', async () => {
		const { type: _, ...sinTipo } = VALIDO;
		expect((await enviar(sinTipo)).status).toBe(200);
		expect(send.mock.calls[0][0].subject).toBe('[CONTACT] Hola');
	});

	/** CSRF: es lo que manda un `fetch` `no-cors` desde otra web, y SvelteKit lo deja pasar. */
	it('rechaza un cuerpo JSON que no viene declarado como JSON', async () => {
		expect((await enviar(VALIDO, { tipo: null })).status).toBe(415);
		expect((await enviar(VALIDO, { tipo: 'text/plain' })).status).toBe(415);
		expect(send).not.toHaveBeenCalled();
	});

	it('rechaza lo que no se puede leer o viene incompleto', async () => {
		expect((await enviar('no soy json')).status).toBe(400);
		expect((await enviar('null')).status).toBe(400);
		expect((await enviar({ ...VALIDO, message: '   ' })).status).toBe(400);
		expect((await enviar({ ...VALIDO, email: 7 })).status).toBe(400);
		expect(send).not.toHaveBeenCalled();
	});

	it('una petición mal formada no gasta el turno de la buena', async () => {
		await enviar({ ...VALIDO, message: '' });
		expect((await enviar(VALIDO)).status).toBe(200);
	});

	it('corta a la segunda en el mismo minuto', async () => {
		await enviar(VALIDO);
		expect((await enviar(VALIDO)).status).toBe(429);
		expect(send).toHaveBeenCalledTimes(1);
	});

	it('una sola IP no puede agotar la cuota diaria de todos', async () => {
		vi.useFakeTimers();
		try {
			const inicio = Date.UTC(2026, 11, 29, 8);
			for (let i = 0; i < 20; i++) {
				vi.setSystemTime(inicio + i * 61_000);
				await enviar(VALIDO);
			}
			expect(send).toHaveBeenCalledTimes(5);
			expect((await enviar(VALIDO, { ip: '10.7.0.2' })).status).toBe(200);
		} finally {
			vi.useRealTimers();
		}
	});
});
