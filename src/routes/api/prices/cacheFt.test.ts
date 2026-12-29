import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FT_TTL_MS, precioFTConMemoria, vaciarMemoriaFT } from './cacheFt';

const AHORA = Date.UTC(2026, 11, 29, 12, 0, 0);
const PRECIO = { price: 463.15, change: -0.18 };

beforeEach(() => vaciarMemoriaFT());

describe('precioFTConMemoria', () => {
	it('no vuelve a descargar la ficha dentro de la ventana, y sí al pasarla', async () => {
		const pedir = vi.fn().mockResolvedValue(PRECIO);

		expect(await precioFTConMemoria('X', pedir, AHORA)).toEqual(PRECIO);
		expect(await precioFTConMemoria('X', pedir, AHORA + FT_TTL_MS - 1)).toEqual(PRECIO);
		expect(pedir).toHaveBeenCalledTimes(1);

		await precioFTConMemoria('X', pedir, AHORA + FT_TTL_MS);
		expect(pedir).toHaveBeenCalledTimes(2);
	});

	it('dos llamadas simultáneas comparten la descarga', async () => {
		let soltar!: (v: typeof PRECIO) => void;
		const pedir = vi.fn(() => new Promise<typeof PRECIO>((r) => (soltar = r)));

		const juntas = Promise.all([
			precioFTConMemoria('X', pedir, AHORA),
			precioFTConMemoria('X', pedir, AHORA)
		]);
		soltar(PRECIO);

		expect(await juntas).toEqual([PRECIO, PRECIO]);
		expect(pedir).toHaveBeenCalledTimes(1);
	});

	it('cada ISIN lleva su precio', async () => {
		const pedir = vi.fn(async (isin: string) => ({ price: isin === 'A' ? 1 : 2, change: 0 }));
		expect((await precioFTConMemoria('A', pedir, AHORA))?.price).toBe(1);
		expect((await precioFTConMemoria('B', pedir, AHORA))?.price).toBe(2);
	});

	/**
	 * Un fallo recordado dejaría un fondo sin precio un minuto entero por un blip de red, y los
	 * que sólo existen en FT no tienen a nadie debajo.
	 */
	it('un fallo no se recuerda: la siguiente llamada vuelve a intentarlo', async () => {
		const pedir = vi
			.fn()
			.mockResolvedValueOnce(null)
			.mockRejectedValueOnce(new Error('red'))
			.mockResolvedValue(PRECIO);

		expect(await precioFTConMemoria('X', pedir, AHORA)).toBeNull();
		await expect(precioFTConMemoria('X', pedir, AHORA)).rejects.toThrow('red');
		expect(await precioFTConMemoria('X', pedir, AHORA)).toEqual(PRECIO);
	});

	it('el fallo tardío de una petición caducada no borra la que la sustituyó', async () => {
		let fallarLaVieja!: () => void;
		const vieja = precioFTConMemoria(
			'IE1',
			() => new Promise((_, rechazar) => (fallarLaVieja = () => rechazar(new Error('tarde')))),
			0
		);
		const pedir = vi.fn(async () => ({ price: 12, change: 0 }));
		await precioFTConMemoria('IE1', pedir, FT_TTL_MS + 1);

		fallarLaVieja();
		await expect(vieja).rejects.toThrow('tarde');

		await precioFTConMemoria('IE1', pedir, FT_TTL_MS + 2);
		expect(pedir).toHaveBeenCalledTimes(1);
	});
});
