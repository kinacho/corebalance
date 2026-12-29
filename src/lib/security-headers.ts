/**
 * Cabeceras de seguridad, en un solo sitio.
 *
 * ⚠️ **Hay dos caminos que las ponen y ninguno cubre al otro.** `hooks.server.ts` sólo corre
 * cuando responde una función —`/dashboard`, `/api/*`, los errores—; la landing, el blog y todo
 * lo prerenderizado son ficheros estáticos que sirve la CDN **sin pasar por el hook**. Medido en
 * producción el 29-dic-2026: `/dashboard` llevaba la CSP completa y `/` no llevaba **ninguna** de
 * estas cabeceras salvo HSTS. Y no era sólo la portada: quien entra por `/` y navega a
 * `/dashboard` en cliente sigue en el documento inicial, o sea toda la sesión sin CSP.
 *
 * El otro camino es `vercel.json`, que es JSON y no puede importar esto. La copia es inevitable;
 * que diverja no: `vercel-config.test.ts` exige que sean idénticas.
 */
const CSP: Record<string, string[]> = {
	'default-src': ["'self'"],
	'script-src': [
		"'self'",
		"'unsafe-inline'",
		'https://apis.google.com',
		'https://www.gstatic.com',
		'https://*.googleapis.com',
		'https://*.firebaseapp.com',
		'https://va.vercel-scripts.com'
	],
	'connect-src': [
		"'self'",
		'https://*.firebaseio.com',
		'wss://*.firebaseio.com',
		'https://*.googleapis.com',
		'https://*.google.com',
		'https://*.firebaseapp.com',
		'https://*.vercel-analytics.com'
	],
	// La única imagen ajena es el avatar de Google de quien inicia sesión. Con `https:` a secas,
	// una imagen a cualquier dominio servía para sacar datos de la página.
	'img-src': ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com'],
	'font-src': ["'self'", 'https://fonts.gstatic.com'],
	'frame-src': ["'self'", 'https://*.firebaseapp.com', 'https://*.google.com', 'https://content.googleapis.com'],
	'style-src': ["'self'", "'unsafe-inline'"],
	// ⚠️ Estas cuatro **no heredan de `default-src`** (o conviene cerrarlas aparte): si no se
	// escriben, no hay restricción. `base-uri` impide que un `<base>` inyectado redirija todos
	// los scripts relativos; `form-action`, que un formulario se envíe fuera.
	'object-src': ["'none'"],
	'base-uri': ["'self'"],
	'form-action': ["'self'"],
	'frame-ancestors': ["'self'"]
};

export const CONTENT_SECURITY_POLICY = Object.entries(CSP)
	.map(([directiva, valores]) => `${directiva} ${valores.join(' ')}`)
	.join('; ');

export const SECURITY_HEADERS: Record<string, string> = {
	'X-Frame-Options': 'SAMEORIGIN',
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
	'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
	'Content-Security-Policy': CONTENT_SECURITY_POLICY
};
