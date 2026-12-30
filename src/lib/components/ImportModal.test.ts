import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import { loadLocale } from '$lib/i18n/i18n-util.sync';
import { setLocale } from '$lib/i18n/i18n-svelte';

loadLocale('es');
setLocale('es');

/**
 * ⚠️ **Prueba de render con el store de verdad, y es la excepción a la norma por un motivo.**
 *
 * `fusion.ts` y `ledger-import.ts` se prueban solos y estaban bien probados cuando la cartera se
 * doblaba: el defecto estaba en quien los juntaba. Reproducido el 30-dic-2026 con este mismo
 * modal: 20 participaciones, se sube el mismo fichero, 40. Sin un aviso.
 */
vi.mock('$lib/db', () => ({
	storageProvider: {
		isLocal: true,
		onAuthStateChanged: vi.fn(),
		savePortfolio: vi.fn(async () => {}),
		saveHistory: vi.fn(async () => {})
	}
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

const { portfolio } = await import('$lib/stores/portfolio.svelte');
const { default: ImportModal } = await import('./ImportModal.svelte');

const A = 'IE00B4L5Y983';
const B = 'IE00B3RBWM25';
const TICKERS: Record<string, string> = { [A]: 'IWDA.AS', [B]: 'VWRL.AS' };

/** Un export de Movimientos de MyInvestor, que sí dice el tipo de cada fila. Cifras inventadas. */
const movimientos = (...filas: string[]) =>
	['Fecha de la orden;ISIN;Tipo operación;Importe estimado;Nº de participaciones;Estado', ...filas].join('\n');
const compra = (fecha: string, isin: string, n: number, importe: number) => `${fecha};${isin};Suscripción;${importe};${n};Finalizada`;

let resueltos: string[][];

async function subir(texto: string, nombre = 'extracto.csv') {
	const { container, unmount } = render(ImportModal, { props: { onClose: () => {} } });
	const file = new File([texto], nombre);
	// jsdom no implementa `Blob.arrayBuffer`.
	Object.defineProperty(file, 'arrayBuffer', { value: async () => new TextEncoder().encode(texto).buffer });
	const input = container.querySelector('input[type=file]') as HTMLInputElement;
	Object.defineProperty(input, 'files', { value: [file], configurable: true });
	await fireEvent.change(input);
	return { container, unmount };
}

/** Sube, confirma lo que venga marcado y cierra. */
async function importar(texto: string) {
	const { container, unmount } = await subir(texto);
	await waitFor(() => expect(container.querySelector('.position-row, .cerradas-caja')).not.toBeNull());
	const filas = [...container.querySelectorAll('.position-row')].map((f) => f.textContent!.replace(/\s+/g, ' ').trim());
	await fireEvent.click(container.querySelector('.btn-import')!);
	await waitFor(() => expect(container.querySelector('.done-state')).not.toBeNull());
	const final = container.querySelector('.done-state')!.textContent!.replace(/\s+/g, ' ');
	unmount();
	return { filas, final };
}

const participaciones = (ticker: string) => portfolio.effectiveHoldings[ticker]?.shares ?? 0;

beforeEach(() => {
	portfolio.coreAssets = [];
	portfolio.satelliteAssets = [];
	portfolio.stockAssets = [];
	portfolio.holdings = {};
	portfolio.transactions = [];
	resueltos = [];
	vi.stubGlobal(
		'fetch',
		vi.fn(async (url: string, init?: RequestInit) => {
			if (!String(url).includes('/api/resolve')) return new Response('{}', { status: 500 });
			const { isins } = JSON.parse(String(init!.body)) as { isins: string[] };
			resueltos.push(isins);
			return new Response(
				JSON.stringify({
					resolved: isins
						.filter((i) => TICKERS[i])
						.map((i) => ({ query: i, ticker: TICKERS[i], name: `Fondo ${i}`, type: 'MUTUALFUND', exchange: '' }))
				})
			);
		})
	);
});
afterEach(() => vi.unstubAllGlobals());

const DOS_COMPRAS = movimientos(compra('10/01/2025', A, 10, 1000), compra('10/02/2025', A, 10, 1100));

describe('ImportModal', () => {
	describe('lo que cuenta del fichero, en el idioma de quien lo lee', () => {
		afterEach(() => setLocale('es'));

		const CON_FALLOS = movimientos(
			compra('10/01/2025', A, 10, 1000),
			`10/02/2025;${A};Canje;100;1;Finalizada`,
			`10/02/2025;${B};Reembolso;500;4;Finalizada`
		);

		it.each([
			['es', 'Tipo de operación no reconocido: "canje"', 'ninguna compra previa', 'Se importará 1 posición y se ha omitido 1 fila,'],
			['en', 'Operation type not recognised: "canje"', 'no earlier purchase', 'We will import 1 position and skipped 1 row,']
		] as const)('en %s, la fila omitida y el aviso', async (idioma, motivo, aviso, resumen) => {
			loadLocale(idioma);
			setLocale(idioma);
			const { container } = await subir(CON_FALLOS);
			await waitFor(() => expect(container.querySelector('.skipped-toggle')).not.toBeNull());
			await fireEvent.click(container.querySelector('.skipped-toggle')!);
			expect(container.querySelector('.import-summary-banner')!.textContent).toContain(resumen);
			expect(container.querySelector('.skipped-reason')!.textContent).toBe(motivo);
			expect(container.querySelector('.resolve-warning')!.textContent).toContain(aviso);
		});

		it('si no sale ninguna posición, dice por qué y sin repetirse', async () => {
			loadLocale('en');
			setLocale('en');
			const { container } = await subir(movimientos(...['10', '11'].map((d) => `${d}/01/2025;${A};Suscripción;1000;10;Rechazada`)));
			await waitFor(() => expect(container.querySelector('.sin-pos-motivo')).not.toBeNull());
			expect([...container.querySelectorAll('.sin-pos-motivo')].map((m) => m.textContent)).toEqual([
				'· Orders with this status are not imported: "rechazada"'
			]);
		});

		it('tras elegir la dirección, el mismo aviso no sale dos veces', async () => {
			const { container } = await subir(
				movimientos(`10/01/2025;${A};;1000;10;Finalizada`, `10/02/2025;${B};Reembolso;500;4;Finalizada`)
			);
			await waitFor(() => expect(container.querySelector('.dir-resultado')).not.toBeNull());
			await fireEvent.click(container.querySelector('.btn-import')!);
			await waitFor(() => expect(container.querySelector('.position-row')).not.toBeNull());
			expect(container.querySelectorAll('.resolve-warning')).toHaveLength(1);
		});
	});

	it('subir dos veces el mismo extracto no dobla la cartera', async () => {
		await importar(DOS_COMPRAS);
		expect(participaciones('IWDA.AS')).toBe(20);

		const { filas, final } = await importar(DOS_COMPRAS);
		expect(participaciones('IWDA.AS')).toBe(20);
		expect(portfolio.transactions).toHaveLength(2);
		// Y lo dice antes de escribir y después.
		expect(filas[0]).toContain('Tienes 20 y no cambia');
		expect(final).toContain('0 operaciones nuevas');
	});

	it('el extracto del mes siguiente suma solo lo nuevo', async () => {
		await importar(DOS_COMPRAS);
		const { filas } = await importar(movimientos(compra('10/02/2025', A, 10, 1100), compra('10/03/2025', A, 5, 600)));
		expect(filas[0]).toContain('Tienes 20 → quedarán 25');
		expect(participaciones('IWDA.AS')).toBe(25);
	});

	it('un fondo traspasado del todo entra como historia, no como posición', async () => {
		await importar(
			movimientos(
				compra('10/01/2025', A, 10, 1000),
				`10/03/2025;${A};Traspaso salida;1200;10;Finalizada`,
				`13/03/2025;${B};Traspaso entrada;1200;8;Finalizada`
			)
		);
		expect(portfolio.activosCerrados.map((a) => a.ticker)).toEqual(['IWDA.AS']);
		expect(portfolio.coreActivos.map((a) => a.ticker)).toEqual(['VWRL.AS']);
		expect(portfolio.transactions.filter((t) => t.ticker === 'IWDA.AS')).toHaveLength(2);
		// El valor de adquisición viaja con el dinero: 1.000 y no 1.200.
		expect(portfolio.transactions.find((t) => t.type === 'transfer_in')?.carriedCostBase).toBe(1000);
	});

	it('no cambia lo que tienes por un fichero al que le faltan compras', async () => {
		portfolio.coreAssets = [
			{ ticker: 'IWDA.AS', name: 'World', isin: A, targetWeight: 1, color: '#000', icon: '', ter: 0, category: 'core' }
		];
		portfolio.holdings = { 'IWDA.AS': { shares: 100, avgCost: 90, useLedger: false } };
		const { container } = await subir(
			movimientos(`10/03/2025;${A};Reembolso;5000;50;Finalizada`, compra('10/04/2025', A, 5, 600), compra('10/04/2025', B, 5, 600))
		);
		await waitFor(() => expect(container.querySelectorAll('.position-row')).toHaveLength(2));
		const fila = [...container.querySelectorAll('.position-row')].find((f) => f.textContent!.includes('IWDA.AS'))!;
		expect(fila.classList.contains('selected')).toBe(false);
		expect(fila.textContent).toContain('Conservamos tus 100');

		await fireEvent.click(container.querySelector('.btn-import')!);
		await waitFor(() => expect(participaciones('VWRL.AS')).toBe(5));
		expect(participaciones('IWDA.AS')).toBe(100);
	});

	it('reconoce por su ISIN lo que ya tienes, y no vuelve a preguntar qué es', async () => {
		portfolio.coreAssets = [
			{ ticker: 'EUNL.DE', name: 'World', isin: A, targetWeight: 1, color: '#000', icon: '', ter: 0, category: 'core' }
		];
		portfolio.holdings = { 'EUNL.DE': { shares: 0, avgCost: 0, useLedger: false } };
		await importar(DOS_COMPRAS);
		expect(resueltos.flat()).not.toContain(A);
		expect(portfolio.coreAssets.map((a) => a.ticker)).toEqual(['EUNL.DE']);
		expect(participaciones('EUNL.DE')).toBe(20);
	});

	it('pregunta por los activos en tandas de treinta, que es lo que contesta el servidor', async () => {
		// ISIN de mentira con su dígito de control bien calculado.
		const isin = (n: number) => {
			const base = `IE00${String(n).padStart(7, '0')}`;
			const cifras = [...base].map((c) => (/\d/.test(c) ? c : String(c.charCodeAt(0) - 55))).join('');
			const suma = [...cifras].reverse().reduce((s, c, i) => {
				const v = Number(c) * (i % 2 === 0 ? 2 : 1);
				return s + (v > 9 ? v - 9 : v);
			}, 0);
			return `${base}${(10 - (suma % 10)) % 10}`;
		};
		const isins = Array.from({ length: 45 }, (_, i) => isin(i + 1));
		for (const i of isins) TICKERS[i] = `T${i}`;
		const { container } = await subir(movimientos(...isins.map((i) => compra('10/01/2025', i, 1, 10))));
		await waitFor(() => expect(container.querySelectorAll('.position-row')).toHaveLength(45));
		expect(resueltos.map((r) => r.length)).toEqual([30, 15]);
		expect(container.querySelectorAll('.pos-no-ticker')).toHaveLength(0);
	});

	it('si no sale ninguna posición, dice por qué en vez de solo que no hay', async () => {
		const { container } = await subir(movimientos(`10/01/2025;${A};Suscripción;100;10;Rechazada`));
		await waitFor(() => expect(container.querySelector('.sin-pos-motivo')).not.toBeNull());
	});
});
