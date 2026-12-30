import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { compartirImagen } from './imagen-compartir';
import { descargar } from './descargar';

vi.mock('./descargar', () => ({ descargar: vi.fn() }));

const imagen = new Blob(['x'], { type: 'image/png' });
const telefono = (share: (d: ShareData) => Promise<void>, puede = true) =>
	Object.assign(navigator, { canShare: vi.fn(() => puede), share: vi.fn(share) });

describe('compartirImagen', () => {
	beforeEach(() => vi.mocked(descargar).mockClear());
	afterEach(() => {
		Reflect.deleteProperty(navigator, 'canShare');
		Reflect.deleteProperty(navigator, 'share');
	});

	it('abre el menú del teléfono con un PNG, y no lo descarga', async () => {
		const n = telefono(async () => {});
		await compartirImagen(imagen, 'corebalance.png');
		const [{ files }] = vi.mocked(n.share).mock.calls[0];
		expect(files).toHaveLength(1);
		expect(files![0]).toBeInstanceOf(File);
		expect([files![0].name, files![0].type]).toEqual(['corebalance.png', 'image/png']);
		expect(descargar).not.toHaveBeenCalled();
	});

	it('⚠️ cerrar el menú sin elegir no la descarga', async () => {
		telefono(async () => {
			throw new DOMException('cancelado', 'AbortError');
		});
		await compartirImagen(imagen, 'corebalance.png');
		expect(descargar).not.toHaveBeenCalled();
	});

	it('si el navegador se niega, la descarga', async () => {
		telefono(async () => {
			throw new DOMException('sin permiso', 'NotAllowedError');
		});
		await compartirImagen(imagen, 'corebalance.png');
		expect(descargar).toHaveBeenCalledExactlyOnceWith('corebalance.png', imagen, 'image/png');
	});

	it('donde no se comparten ficheros, la descarga sin intentarlo', async () => {
		const n = telefono(async () => {}, false);
		await compartirImagen(imagen, 'corebalance.png');
		expect(n.share).not.toHaveBeenCalled();
		expect(descargar).toHaveBeenCalledOnce();
	});
});
