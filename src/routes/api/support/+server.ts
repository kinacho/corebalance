import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Resend } from 'resend';
import { env } from '$env/dynamic/private';
import { checkRateLimit } from '$lib/server/rateLimit';
import { escapeHtml } from '$lib/utils';

const resend = new Resend(env.RESEND_API_KEY);

const TIPOS = { bug: 'Bug Report', contact: 'Contacto' } as const;

/** Techo por campo. Holgado para una persona, corto para usar el buzón de almacén. */
const MAXIMOS = { email: 254, subject: 200, message: 5000, userAgent: 400 } as const;

/**
 * Techos diarios, por cliente y global.
 *
 * ⚠️ El límite de uno por minuto no protege la cuota de Resend: a ese ritmo una sola IP manda
 * 1.440 al día. Y agotarla no molesta a quien abusa sino al siguiente usuario con un problema
 * de verdad, cuyo mensaje se rechazaría hasta el día siguiente. Hacen falta los dos: sólo con
 * el global, esa misma IP lo vaciaría para todos en hora y media.
 */
const DIA = 60 * 60 * 24;
const LIMITE_DIARIO_POR_CLIENTE = 5;
const LIMITE_DIARIO_GLOBAL = 80;

function texto(valor: unknown, maximo: number): string {
	return typeof valor === 'string' ? valor.trim().slice(0, maximo) : '';
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	/**
	 * ⚠️ Exigir `application/json` no es formalismo, es la defensa contra CSRF. SvelteKit sólo
	 * comprueba el origen en los tipos que puede mandar un `<form>`, y un `fetch` en modo
	 * `no-cors` con un `Blob` sin tipo no manda ninguno: pasaba el filtro, `request.json()` lo
	 * leía igual y cualquier web podía hacer que sus visitantes escribieran a este buzón, cada
	 * uno desde su IP. Con este tipo el navegador obliga a un preflight que aquí no se concede.
	 */
	const tipoContenido = request.headers.get('content-type') ?? '';
	if (tipoContenido.split(';')[0].trim().toLowerCase() !== 'application/json') {
		return json({ error: 'Tipo de contenido no admitido' }, { status: 415 });
	}

	let data: Record<string, unknown>;
	try {
		data = await request.json();
	} catch {
		return json({ error: 'Cuerpo de la petición inválido' }, { status: 400 });
	}
	if (!data || typeof data !== 'object') {
		return json({ error: 'Cuerpo de la petición inválido' }, { status: 400 });
	}

	const type = data.type === 'bug' ? 'bug' : 'contact';
	const email = texto(data.email, MAXIMOS.email);
	// Sin saltos de línea: el asunto es una cabecera del correo, no un párrafo.
	const subject = texto(data.subject, MAXIMOS.subject).replace(/[\r\n]+/g, ' ');
	const message = texto(data.message, MAXIMOS.message);
	const userAgent = texto(data.userAgent, MAXIMOS.userAgent);

	if (!email || !subject || !message) {
		return json({ error: 'Faltan campos obligatorios' }, { status: 400 });
	}

	// Después de validar: una petición mal formada no debe gastarle a nadie su turno. Y en este
	// orden: el cubo global sólo lo toca quien ya ha pasado los suyos.
	const ip = getClientAddress();
	const dentroDeLimite =
		(await checkRateLimit(ip, { limit: 1, windowSeconds: 60, prefix: 'support' })) &&
		(await checkRateLimit(ip, {
			limit: LIMITE_DIARIO_POR_CLIENTE,
			windowSeconds: DIA,
			prefix: 'support-dia'
		})) &&
		(await checkRateLimit('todos', {
			limit: LIMITE_DIARIO_GLOBAL,
			windowSeconds: DIA,
			prefix: 'support-global'
		}));
	if (!dentroDeLimite) {
		return json({ error: 'Demasiadas solicitudes. Inténtalo más tarde.' }, { status: 429 });
	}

	try {
		/**
		 * ⚠️ Resend **no lanza** cuando rechaza un envío: devuelve `{ data, error }`. Sin mirar
		 * `error`, una clave caducada o la cuota agotada le enseñaban al usuario «enviado» y el
		 * mensaje se perdía sin dejar ni una línea en los logs.
		 */
		const { error } = await resend.emails.send({
			from: 'CoreBalance Soporte <onboarding@resend.dev>',
			to: env.SUPPORT_EMAIL || 'kino166@gmail.com',
			// Texto plano: escaparlo aquí enseñaría `&amp;` en la bandeja de entrada.
			subject: `[${type.toUpperCase()}] ${subject}`,
			html: `
				<h2>Nuevo mensaje de ${TIPOS[type]}</h2>
				<p><strong>De:</strong> ${escapeHtml(email)}</p>
				<p><strong>Asunto:</strong> ${escapeHtml(subject)}</p>
				<p><strong>Mensaje:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
				<hr />
				<p><small>Enviado desde CoreBalance App (${escapeHtml(userAgent)}) el ${new Date().toISOString()}</small></p>
			`
		});
		if (error) {
			console.error('Resend rechazó el correo de soporte:', error);
			return json({ error: 'Error interno al enviar el correo' }, { status: 502 });
		}

		return json({ success: true, message: 'Correo enviado correctamente' });
	} catch (error) {
		console.error('Error enviando email vía Resend:', error);
		return json({ error: 'Error interno al enviar el correo' }, { status: 500 });
	}
};
