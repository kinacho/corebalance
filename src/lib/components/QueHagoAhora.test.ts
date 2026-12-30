import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { loadLocale } from '$lib/i18n/i18n-util.sync';
import { setLocale } from '$lib/i18n/i18n-svelte';
import { portfolio } from '$lib/stores/portfolio.svelte';
import { ui } from '$lib/stores/ui.svelte';
import type { Asset } from '$lib/types';
import QueHagoAhora from './QueHagoAhora.svelte';

loadLocale('es');
setLocale('es');

vi.mock('$lib/db', () => ({ storageProvider: { isLocal: true, onAuthStateChanged: vi.fn() } }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

/**
 * El panel entero con el almacén de verdad: la frase de arriba, el reparto de la aportación y lo que
 * se escribe al confirmarla. Con cada pieza simulada por su lado no se vería que una dice una cosa y
 * otra hace otra.
 */
const fondo = (ticker: string, name: string, targetWeight: number): Asset => ({
	ticker, name, isin: '', targetWeight, color: '#000', icon: '', ter: 0, category: 'core', instrumentType: 'fund'
});
const precio = (price: number) => ({ name: 'x', price, currency: 'EUR', change: 0 });
const texto = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** Mundo al 83 % y emergentes al 17 %: en su sitio. */
function enSuSitio() {
	portfolio.transactions = [];
	portfolio.coreAssets = [fondo('A', 'Mundo', 0.8), fondo('B', 'Emergentes', 0.2)];
	portfolio.satelliteAssets = [];
	portfolio.stockAssets = [];
	portfolio.holdings = {
		A: { shares: 830, avgCost: 8, useLedger: false },
		B: { shares: 170, avgCost: 9, useLedger: false }
	};
	portfolio.prices = { A: precio(10), B: precio(10) };
	portfolio.contribution = 300;
}

let avisos: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
	vi.spyOn(portfolio as unknown as { saveToStorage(): void }, 'saveToStorage').mockImplementation(() => {});
	avisos = vi.spyOn(ui, 'addToast').mockImplementation(() => {});
	enSuSitio();
});
afterEach(() => vi.restoreAllMocks());

const panel = () => render(QueHagoAhora).container;
const titular = (c: Element) => texto(c.querySelector('.titular'));

describe('la respuesta', () => {
	it('dice cuánto y dónde, con los importes difuminables', () => {
		const c = panel();
		expect(titular(c)).toBe('Pon 300 € en Emergentes');
		expect(c.querySelector('.titular .privacy-blur')?.textContent).toMatch(/^300\s€$/);
		expect(texto(c.querySelector('.porque'))).toContain('en su sitio');
	});

	it('el reparto de abajo suma lo mismo que la frase', () => {
		portfolio.contribution = 5000;
		const c = panel();
		expect(titular(c)).toBe('Pon 3700 € en Mundo y 1300 € en Emergentes');
		expect([...c.querySelectorAll('.alloc-value')].map(texto)).toEqual(['3700,00 €', '1300,00 €']);
	});

	it('⚠️ dentro de la banda, cuadrarla del todo se ofrece plegado y no como tarea', () => {
		const plegado = panel().querySelector('details.cuadrar');
		expect(plegado).not.toBeNull();
		expect((plegado as HTMLDetailsElement).open).toBe(false);
		expect(plegado!.querySelector('#tour-tax')).not.toBeNull();
	});

	it('fuera de su sitio, el traspaso va delante de la aportación', () => {
		portfolio.holdings = { ...portfolio.holdings, A: { shares: 1530, avgCost: 8, useLedger: false } };
		const c = panel();
		expect(titular(c)).toBe('Traspasa 1700 € de Mundo a Emergentes. Cero impuestos.');
		expect([...c.querySelectorAll('.camino')].map((s) => s.id)).toEqual(['tour-tax', 'tour-rebalance']);
	});

	it('con todo clavado no habla de «0,0 puntos»', () => {
		portfolio.contribution = 0;
		expect(texto(panel().querySelector('.porque'))).toContain('a 3,0 puntos');
		portfolio.holdings = { A: { shares: 800, avgCost: 8, useLedger: false }, B: { shares: 200, avgCost: 9, useLedger: false } };
		expect(texto(panel().querySelector('.porque'))).toBe('Cada fondo pesa justo lo que querías.');
	});

	it('⚠️ el recordatorio sale cuando no queda nada por hacer, y nunca en lugar de lo que toca', async () => {
		expect(panel().querySelector('.accion')).toBeNull();

		portfolio.contribution = 0;
		const entregado = vi.fn();
		URL.createObjectURL = (fichero) => (entregado(fichero), 'blob:x');
		URL.revokeObjectURL = () => {};
		const pulsado = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
		await fireEvent.click(panel().querySelector('.accion')!);

		expect(pulsado).toHaveBeenCalledOnce();
		const fichero = entregado.mock.calls[0][0] as Blob;
		expect(fichero.type).toBe('text/calendar');
		const ics = await new Promise<string>((listo) => {
			const lector = new FileReader();
			lector.onload = () => listo(lector.result as string);
			lector.readAsText(fichero);
		});
		expect(ics).toContain('SUMMARY:Revisar mi cartera');
		// Un calendario se comparte: ni fondos ni importes.
		expect(ics).not.toMatch(/Mundo|Emergentes|€/);
	});

	it.each([
		['es', /Hasta enero/],
		['en', /until January/]
	] as const)('en %s el mes que viene se escribe como toca en ese idioma', (idioma, esperado) => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date(2026, 11, 15, 12));
		loadLocale(idioma);
		setLocale(idioma);
		try {
			portfolio.transactions = [
				{ id: 'x', ticker: 'B', type: 'buy', date: Date.UTC(2026, 11, 10), shares: 30, price: 10, currency: 'EUR', fees: 0, fxRate: 1 }
			];
			expect(texto(panel().querySelector('.porque'))).toMatch(esperado);
		} finally {
			setLocale('es');
			vi.useRealTimers();
		}
	});

	it('sin objetivos pide ponerlos y abre dónde, sin enseñar un reparto de ceros', async () => {
		portfolio.coreAssets = portfolio.coreAssets.map((a) => ({ ...a, targetWeight: 0 }));
		const c = panel();
		expect(c.querySelector('.camino')).toBeNull();
		const abierto = vi.fn();
		window.addEventListener('tour-step', (e) => abierto((e as CustomEvent).detail.target), { once: true });
		await fireEvent.click(c.querySelector('.accion')!);
		expect(abierto).toHaveBeenCalledWith('manage');
	});

	it('⚠️ con objetivos que no suman 100 no propone traspasos', () => {
		portfolio.coreAssets = [fondo('A', 'Mundo', 0.3), fondo('B', 'Emergentes', 0.37)];
		// Las cuentas sí darían un traspaso: por eso hay que callarlo.
		expect(portfolio.taxAwareRebalance.hasAnythingToDo).toBe(true);
		const c = panel();
		expect(titular(c)).toBe('Tus objetivos suman 67,00 %');
		expect(c.querySelector('#tour-tax')).toBeNull();
	});

	it('y dice qué parte de la aportación se queda sin sitio', () => {
		portfolio.coreAssets = [fondo('A', 'Mundo', 0.5), fondo('B', 'Emergentes', 0.17)];
		expect(texto(panel().querySelector('#tour-rebalance'))).toContain('sin repartir');
	});
});

describe('la aportación', () => {
	it('lo que no es una cantidad positiva no deja el reparto anterior en pantalla', async () => {
		const c = panel();
		await fireEvent.input(c.querySelector('#contribution-input')!, { target: { value: '-500' } });
		expect(portfolio.contribution).toBe(0);
		expect(c.querySelector('.alloc-row')).toBeNull();
	});

	it('si va para largo, dice cuánto haría falta para tenerla en seis meses', () => {
		portfolio.holdings = { ...portfolio.holdings, A: { shares: 8300, avgCost: 8, useLedger: false } };
		const cifra = portfolio.aportacionParaCuadrarEn(6)!;
		const c = texto(panel().querySelector('#tour-rebalance')).replace(/[.\s]/g, '');
		expect(c).toContain(`haríanfalta${cifra}€almes`.replace(/[.\s]/g, ''));
	});
});

describe('apuntarla', () => {
	const abrir = async () => {
		const c = panel();
		await fireEvent.click(c.querySelector('.btn-apuntar')!);
		const [importe, participaciones] = c.querySelectorAll<HTMLInputElement>('.fila input');
		return { c, importe, participaciones, confirmar: () => c.querySelector<HTMLButtonElement>('.confirmar')! };
	};

	it('⚠️ escribe lo que hay en las casillas y no lo que se sugería', async () => {
		const { c, importe, participaciones, confirmar } = await abrir();
		expect([importe.value, participaciones.value]).toEqual(['300', '30']);
		await fireEvent.input(importe, { target: { value: '290' } });
		expect(participaciones.value).toBe('29');
		await fireEvent.input(participaciones, { target: { value: '28.5' } });
		await fireEvent.input(importe, { target: { value: '295' } });
		expect(participaciones.value).toBe('28.5');

		await fireEvent.click(confirmar());
		expect(portfolio.effectiveHoldings.B.shares).toBe(198.5);
		expect(portfolio.globalInvested).toBeCloseTo(830 * 8 + 170 * 9 + 295, 6);
		expect(avisos).toHaveBeenCalledWith('Aportación apuntada en el libro.', 'success');
		// Se cierra sola, así que una segunda pulsación no tiene botón al que ir.
		expect(c.querySelector('.confirmar')).toBeNull();
		expect(titular(c)).toMatch(/ya está hecho$/);
		expect(texto(c.querySelector('.btn-apuntar'))).toBe('Apuntar otra aportación');
	});

	it('⚠️ un sondeo de precios a mitad no borra lo tecleado', async () => {
		const { importe } = await abrir();
		await fireEvent.input(importe, { target: { value: '321' } });
		portfolio.prices = { A: precio(10.5), B: precio(9.8) };
		await Promise.resolve();
		expect(importe.value).toBe('321');
	});

	it('avisa de un precio que no se parece al de hoy, y con un dato a medias no deja seguir', async () => {
		const { c, participaciones, confirmar } = await abrir();
		await fireEvent.input(participaciones, { target: { value: '5' } });
		expect(texto(c.querySelector('.aviso'))).toContain('Sale a 60,00 €');
		expect(confirmar().disabled).toBe(false);
		await fireEvent.input(participaciones, { target: { value: '' } });
		expect(texto(c.querySelector('.aviso'))).toContain('Falta uno de los dos datos');
		expect(confirmar().disabled).toBe(true);
	});

	it('⚠️ con un fondo entero y otro a medias tampoco sigue: se perdería el segundo', async () => {
		portfolio.contribution = 5000;
		const { c, participaciones, confirmar } = await abrir();
		expect(c.querySelectorAll('.fila')).toHaveLength(2);
		expect(confirmar().disabled).toBe(false);
		await fireEvent.input(participaciones, { target: { value: '' } });
		expect(confirmar().disabled).toBe(true);
	});

	it('no deja apuntarla en el futuro', async () => {
		const { c, confirmar } = await abrir();
		await fireEvent.input(c.querySelector('input[type=date]')!, { target: { value: '2999-01-01' } });
		expect(confirmar().disabled).toBe(true);
	});

	it('⚠️ sin el coste de lo que ya había, no escribe nada y dice de qué fondo falta', async () => {
		portfolio.holdings = { ...portfolio.holdings, B: { shares: 170, avgCost: 0, useLedger: false } };
		const { c, confirmar } = await abrir();
		await fireEvent.click(confirmar());
		expect(portfolio.transactions).toEqual([]);
		expect(avisos).toHaveBeenCalledWith(expect.stringContaining('coste medio de Emergentes'), 'error');
		expect(c.querySelector('.confirmar')).not.toBeNull();
	});
});
