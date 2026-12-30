import { describe, it, expect } from 'vitest';
import { calculatePortfolioState, calculateRebalance } from './rebalance';
import { calculateTaxAwareRebalance } from './traspaso';
import { hayCuentas, respuestaDelMes, type RespuestaDelMes } from './respuesta-del-mes';
import type { Asset, HoldingData, InstrumentType, PriceData, Transaction } from './types';

/**
 * Se monta con los motores de verdad y no con resultados inventados: lo que hay que comprobar es que
 * la frase dice lo mismo que las cuentas de debajo.
 */
interface Fila {
	ticker: string;
	tipo?: InstrumentType;
	valor: number;
	objetivo?: number;
	/** `null`: la API no lo ha cotizado. */
	precio?: number | null;
	/** Fuera del núcleo. */
	suelta?: boolean;
}

const AHORA = Date.UTC(2026, 11, 30);

function montar(
	filas: Fila[],
	{ aportacion = 0, aportadoEsteMes = 0, hayPrecios = true, libro = [] as Transaction[] } = {}
): RespuestaDelMes {
	const activo = (f: Fila): Asset => ({
		ticker: f.ticker, name: f.ticker, isin: '', targetWeight: f.objetivo ?? 0, color: '#000', icon: '',
		ter: 0, category: f.suelta ? 'stocks' : 'core', instrumentType: f.tipo ?? 'fund'
	});
	const holdings: Record<string, HoldingData> = {};
	const precios: Record<string, PriceData> = {};
	for (const f of filas) {
		holdings[f.ticker] = { shares: f.valor / 10, avgCost: 10 };
		if (f.precio !== null) precios[f.ticker] = { price: f.precio ?? 10, currency: 'EUR', name: f.ticker, change: 0 };
	}
	const nucleo = filas.filter((f) => !f.suelta).map(activo);
	const sueltas = filas.filter((f) => f.suelta).map(activo);
	const estado = calculatePortfolioState(nucleo, holdings, precios);
	const resto = calculatePortfolioState(sueltas, holdings, precios);
	return respuestaDelMes({
		nucleo: estado.positions,
		resto: resto.positions,
		hayPrecios,
		aportacion: aportacion > 0 ? calculateRebalance(nucleo, holdings, precios, aportacion) : null,
		plan: calculateTaxAwareRebalance(
			[{ category: 'core', positions: estado.positions }, { category: 'stocks', positions: resto.positions }],
			libro,
			{ contribution: aportacion, now: AHORA }
		),
		aportadoEsteMes
	});
}

const DESVIADOS: Fila[] = [
	{ ticker: 'MUNDO', valor: 9000, objetivo: 0.8 },
	{ ticker: 'EMERG', valor: 1000, objetivo: 0.2 }
];
const EN_BANDA: Fila[] = [
	{ ticker: 'MUNDO', valor: 8300, objetivo: 0.8 },
	{ ticker: 'EMERG', valor: 1700, objetivo: 0.2 }
];
const comoETF = (filas: Fila[]) => filas.map((f) => ({ ...f, tipo: 'etf' as const }));

describe('lo que falta se dice antes que lo que toca', () => {
	it('sin activos', () => expect(montar([])).toEqual({ tipo: 'sin-activos' }));

	it('sin participaciones, aunque ya haya objetivos y aportación', () => {
		const vacios = DESVIADOS.map((f) => ({ ...f, valor: 0 }));
		expect(montar(vacios, { aportacion: 500 })).toEqual({ tipo: 'sin-participaciones' });
	});

	it('sin precios todavía', () => expect(montar(DESVIADOS, { hayPrecios: false })).toEqual({ tipo: 'sin-precios' }));

	it('sin objetivos', () => {
		const importados = DESVIADOS.map((f) => ({ ...f, objetivo: 0 }));
		expect(montar(importados, { aportacion: 500 })).toEqual({ tipo: 'sin-objetivos' });
	});

	it('⚠️ con un activo sin precio no recomienda nada: nombra cuál es', () => {
		const r = montar([DESVIADOS[0], { ...DESVIADOS[1], precio: null }], { aportacion: 500 });
		expect(r).toMatchObject({ tipo: 'falta-precio', activos: [{ ticker: 'EMERG' }] });
	});

	it('uno que aún no se tiene y no cotiza también cuenta: habría que comprarlo a ciegas', () => {
		const r = montar([DESVIADOS[0], { ticker: 'NUEVO', valor: 0, objetivo: 0.2, precio: null }]);
		expect(r).toMatchObject({ tipo: 'falta-precio', activos: [{ ticker: 'NUEVO' }] });
	});

	it('pero uno sin objetivo y sin precio no bloquea la respuesta', () => {
		const r = montar([...DESVIADOS, { ticker: 'SUELTA', valor: 50, precio: null, suelta: true }]);
		expect(r.tipo).toBe('traspasa');
	});

	it('⚠️ con unos objetivos que no suman 100 no da instrucciones', () => {
		const r = montar([DESVIADOS[0], { ...DESVIADOS[1], objetivo: 0.1 }], { aportacion: 500 });
		expect(r.tipo).toBe('objetivos-no-suman');
		expect(r).toHaveProperty('suma', expect.closeTo(0.9, 6));
	});

	it('los decimales de unos pesos que sí suman 100 no son un error', () => {
		const tres = ['A', 'B', 'C'].map((ticker) => ({ ticker, valor: 1000, objetivo: 0.3333 }));
		expect(montar(tres).tipo).toBe('en-su-sitio');
	});

	it('el 100 % se le exige al núcleo, no a las acciones sueltas', () => {
		const r = montar([...EN_BANDA, { ticker: 'APPLE', tipo: 'equity', valor: 500, objetivo: 0.98, suelta: true }]);
		expect(r.tipo).toBe('en-su-sitio');
	});
});

describe('fuera de su sitio', () => {
	it('⚠️ primero, lo que se arregla sin tributar, y con el importe del plan', () => {
		const r = montar(DESVIADOS, { aportacion: 500 });
		expect(r).toMatchObject({
			tipo: 'traspasa',
			importe: 1000,
			movimientos: [{ from: { ticker: 'MUNDO' }, to: { ticker: 'EMERG' }, taxFree: true }]
		});
		expect(r).toHaveProperty('peor.pp', expect.closeTo(10, 6));
	});

	it('mezclado con ventas, cuenta solo lo que sale gratis', () => {
		const r = montar([
			{ ticker: 'FONDO', valor: 4000, objetivo: 0.2 },
			{ ticker: 'ETF', tipo: 'etf', valor: 4000, objetivo: 0.2 },
			{ ticker: 'BONOS', valor: 2000, objetivo: 0.6 }
		]);
		expect(r).toMatchObject({ tipo: 'traspasa', importe: 2000 });
		expect((r as { movimientos: unknown[] }).movimientos).toHaveLength(1);
	});

	it('si hay que vender, la aportación va delante, con los meses que tarda', () => {
		const r = montar(comoETF(DESVIADOS), { aportacion: 500 });
		expect(r).toMatchObject({ tipo: 'aporta', importe: 500, enBanda: false, compras: [{ asset: { ticker: 'EMERG' }, importe: 500 }] });
		expect((r as { meses: number }).meses).toBeGreaterThan(1);
	});

	it('con una aportación que no llega nunca lo dice, no da un número', () => {
		expect(montar(comoETF(DESVIADOS), { aportacion: 2 })).toMatchObject({ tipo: 'aporta', meses: null });
	});

	it('⚠️ sin aportación, vender: y sin libro el impuesto no es 0 €, es que no se sabe', () => {
		expect(montar(comoETF(DESVIADOS))).toMatchObject({ tipo: 'vende', importe: 1000, impuesto: null });
	});

	it('con libro, dice lo que se pagaría', () => {
		// 900 participaciones a 5 €, que hoy valen 10: vender 100 gana 500 € y tributa el 19 %.
		const compra: Transaction = {
			id: 'c1', ticker: 'MUNDO', type: 'buy', date: Date.UTC(2024, 0, 15), shares: 900, price: 5,
			currency: 'EUR', fees: 0, fxRate: 1
		};
		expect(montar(comoETF(DESVIADOS), { libro: [compra] })).toMatchObject({
			tipo: 'vende', importe: 1000, impuesto: expect.closeTo(95, 6)
		});
	});

	it('si la app no sabe cómo tributa, no propone venderlo', () => {
		const raros = DESVIADOS.map((f) => ({ ...f, tipo: 'other' as const }));
		expect(montar(raros)).toMatchObject({ tipo: 'fuera', peor: { asset: { ticker: 'MUNDO' } } });
	});
});

describe('en su sitio', () => {
	it('sin aportación, no toques nada', () => {
		const r = montar(EN_BANDA);
		expect(r.tipo).toBe('en-su-sitio');
		expect(r).toHaveProperty('peor.pp', expect.closeTo(3, 6));
	});

	it('⚠️ con aportación, el reparto; no un traspaso por tres puntos', () => {
		expect(montar(EN_BANDA, { aportacion: 500 })).toMatchObject({ tipo: 'aporta', enBanda: true, importe: 500 });
	});

	it('las compras van de mayor a menor y las de céntimos no son una instrucción', () => {
		const r = montar(
			[
				{ ticker: 'A', valor: 3332, objetivo: 1 / 3 },
				{ ticker: 'B', valor: 3000, objetivo: 1 / 3 },
				{ ticker: 'C', valor: 3332.5, objetivo: 1 / 3 }
			],
			{ aportacion: 332.8 }
		);
		expect((r as { compras: { asset: Asset }[] }).compras.map((c) => c.asset.ticker)).toEqual(['B']);
		const dos = montar(EN_BANDA, { aportacion: 5000 }) as { compras: { importe: number }[] };
		expect(dos.compras.map((c) => Math.round(c.importe))).toEqual([3700, 1300]);
	});
});

describe('cuándo hay cuentas que enseñar', () => {
	it('las hay en cuanto se puede calcular, toque hacer algo o no', () => {
		expect(hayCuentas(montar(DESVIADOS))).toBe(true);
		expect(hayCuentas(montar(EN_BANDA))).toBe(true);
	});

	it('⚠️ no las hay mientras falte algo: el tutorial explicaría una pantalla a medias', () => {
		expect(hayCuentas(montar([]))).toBe(false);
		expect(hayCuentas(montar(DESVIADOS, { hayPrecios: false }))).toBe(false);
		expect(hayCuentas(montar(DESVIADOS.map((f, i) => (i ? f : { ...f, precio: null }))))).toBe(false);
		expect(hayCuentas(montar(DESVIADOS.map((f) => ({ ...f, objetivo: 0 }))))).toBe(false);
	});
});

describe('ya está hecho', () => {
	it('con lo del mes apuntado deja de pedirlo', () => {
		expect(montar(EN_BANDA, { aportacion: 500, aportadoEsteMes: 500 })).toMatchObject({
			tipo: 'hecho', aportado: 500, enBanda: true
		});
	});

	it('495 de 500 es haber aportado; 300 no', () => {
		expect(montar(EN_BANDA, { aportacion: 500, aportadoEsteMes: 495 }).tipo).toBe('hecho');
		expect(montar(EN_BANDA, { aportacion: 500, aportadoEsteMes: 300 }).tipo).toBe('aporta');
	});

	it('sin aportación puesta, unas compras sueltas no son «lo del mes»', () => {
		expect(montar(EN_BANDA, { aportadoEsteMes: 500 }).tipo).toBe('en-su-sitio');
	});

	it('⚠️ un traspaso pendiente sigue diciéndose aunque ya se haya aportado', () => {
		expect(montar(DESVIADOS, { aportacion: 500, aportadoEsteMes: 500 }).tipo).toBe('traspasa');
	});
});

it('⚠️ con dos fondos la desviación empata, y se nombra al que pesa de más estén en el orden que estén', () => {
	for (const filas of [EN_BANDA, [...EN_BANDA].reverse()]) {
		expect(montar(filas)).toMatchObject({ peor: { asset: { ticker: 'MUNDO' }, pp: expect.closeTo(3, 6) } });
	}
});

it('la peor desviación no mira a quien no tiene objetivo', () => {
	const r = montar([...EN_BANDA, { ticker: 'APPLE', tipo: 'equity', valor: 9000, suelta: true }]);
	expect(r).toMatchObject({ tipo: 'en-su-sitio', peor: { asset: { ticker: 'MUNDO' } } });
});
