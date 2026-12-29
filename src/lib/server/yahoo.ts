import YahooFinance from 'yahoo-finance2';

/** Tope por petición a Yahoo, cuerpo incluido. Una respuesta sana tarda menos de dos segundos. */
export const YAHOO_TIMEOUT_MS = 10_000;

/**
 * `fetch` con caducidad.
 *
 * ⚠️ La librería no pone ninguna —su opción `timeout` está comentada en el código— y todas las
 * llamadas de una instancia comparten **una cola de cuatro carriles**. Sin esto, cuatro
 * conexiones colgadas dejan sin precios a todos los usuarios que caigan en esa instancia, no
 * sólo a quien hizo la petición. `AbortSignal.timeout` cubre también la lectura del cuerpo.
 */
export const fetchConCaducidad: typeof fetch = (input, init) =>
	fetch(input, { ...init, signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) });

export const yahooFinance = new YahooFinance({ 
	suppressNotices: ['yahooSurvey', 'ripHistorical'],
	validation: { logErrors: false },
	fetch: fetchConCaducidad
});
