export type PrecioFT = { price: number; change: number };

/**
 * Cuánto se da por bueno un precio de Financial Times.
 *
 * Son valores liquidativos de fondos: cambian **una vez al día**. El cliente sondea cada 30
 * segundos, así que sin memoria cada pestaña abierta descargaba la misma ficha HTML de FT 120
 * veces por hora — y si FT acaba bloqueando la IP del servidor, los fondos que sólo existen
 * allí se quedan sin precio y sin nadie debajo.
 */
export const FT_TTL_MS = 60_000;

const memoria = new Map<string, { caduca: number; datos: Promise<PrecioFT | null> }>();

/**
 * Precio de FT con memoria corta y **una sola petición en vuelo por ISIN**.
 *
 * Se guarda la promesa y no el resultado: es lo que hace que dos llamadas simultáneas compartan
 * la descarga en vez de lanzar dos. Los fallos no se recuerdan —un blip de FT no puede dejar un
 * fondo sin precio un minuto entero—, y el mapa no crece sin límite porque los ISIN sólo salen
 * de los dos registros escritos en el código, nunca de la petición.
 */
export async function precioFTConMemoria(
	isin: string,
	pedir: (isin: string) => Promise<PrecioFT | null>,
	ahora: number
): Promise<PrecioFT | null> {
	const guardado = memoria.get(isin);
	if (guardado && guardado.caduca > ahora) return guardado.datos;

	const datos = pedir(isin);
	const entrada = { caduca: ahora + FT_TTL_MS, datos };
	memoria.set(isin, entrada);
	const olvidar = () => {
		if (memoria.get(isin) === entrada) memoria.delete(isin);
	};
	try {
		const resultado = await datos;
		if (!resultado) olvidar();
		return resultado;
	} catch (e) {
		olvidar();
		throw e;
	}
}

/** Sólo para los tests: la memoria es de módulo y contaminaría un caso con el anterior. */
export function vaciarMemoriaFT(): void {
	memoria.clear();
}
