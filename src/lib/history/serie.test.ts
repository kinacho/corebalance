import { describe, it, expect } from 'vitest';
import type { Transaction } from '$lib/types';
import { DAY_MS } from './dias';
import { buildTimelineFromLedger } from './timeline';
import { alinearPorFecha, anclasDelLibro, desfaseDePrecio, serieDePrecios, serieRemunerada, unirCierres } from './serie';

/** Miércoles 30 de septiembre de 2026. */
const HOY = Date.UTC(2026, 8, 30);
const dia = (n: number) => (HOY - n * DAY_MS) / DAY_MS;

/** Cierres fechados por «hace cuántos días». */
const cierres = (...pares: [haceDias: number, precio: number][]) => ({
	dias: pares.map(([n]) => dia(n)),
	precios: pares.map(([, p]) => p)
});

const op = (haceDias: number, extra: Partial<Transaction> = {}): Transaction => ({
	id: `t${haceDias}`,
	ticker: 'F',
	type: 'buy',
	date: HOY - haceDias * DAY_MS,
	shares: 10,
	price: 10,
	currency: 'EUR',
	fees: 0,
	fxRate: 1,
	...extra
});

describe('alinearPorFecha', () => {
	it('⚠️ el fin de semana lleva el precio del viernes, y no el del jueves', () => {
		// De jueves 24 a miércoles 30, con sábado y domingo en medio.
		const serie = cierres([6, 1], [5, 2], [2, 3], [1, 4], [0, 5]);
		expect(alinearPorFecha(serie, 7, HOY)).toEqual({ series: [1, 2, 2, 2, 3, 4, 5], paddedBefore: 0 });
	});

	it('una ventana que empieza en domingo no tiene nada que estimar: vale el viernes', () => {
		const serie = cierres([6, 1], [5, 2], [2, 3], [0, 5]);
		expect(alinearPorFecha(serie, 4, HOY)).toEqual({ series: [2, 3, 3, 5], paddedBefore: 0 });
	});

	it('de lo anterior a la ventana se queda con el más reciente, venga en el orden que venga', () => {
		expect(alinearPorFecha(cierres([8, 9], [5, 2], [6, 1], [0, 5]), 3, HOY).series).toEqual([2, 2, 5]);
	});

	it('antes del primer cierre no hay dato, y lo dice', () => {
		expect(alinearPorFecha(cierres([2, 7], [0, 8]), 5, HOY)).toEqual({ series: [7, 7, 7, 7, 8], paddedBefore: 2 });
	});

	it('un cierre ilegible se salta sin mover a los demás', () => {
		const serie = cierres([4, 1], [3, NaN], [2, 0], [1, 4]);
		expect(alinearPorFecha(serie, 5, HOY).series).toEqual([1, 1, 1, 4, 4]);
	});

	it('sin fechas, o con fechas que no casan, reparte uno por día como antes', () => {
		expect(alinearPorFecha({ precios: [1, 2, 3] }, 2, HOY).series).toEqual([2, 3]);
		expect(alinearPorFecha({ precios: [1, 2, 3], dias: [dia(0)] }, 2, HOY).series).toEqual([2, 3]);
		expect(alinearPorFecha(undefined, 2, HOY)).toEqual({ series: [0, 0], paddedBefore: 2 });
	});
});

describe('unirCierres', () => {
	it('une por día, y en los que coinciden manda la tanda nueva', () => {
		const largo = cierres([5, 1], [3, 2], [1, 3]);
		const corto = cierres([1, 30], [0, 40]);
		expect(unirCierres(largo, corto)).toEqual(cierres([5, 1], [3, 2], [1, 30], [0, 40]));
	});

	it('si a una le faltan las fechas se queda con la más larga', () => {
		const largo = { precios: [1, 2, 3] };
		const corto = cierres([0, 4]);
		expect(unirCierres(largo, corto)).toBe(largo);
		expect(unirCierres(corto, largo)).toBe(largo);
	});
});

describe('serieDePrecios', () => {
	const pedir = (o: Partial<Parameters<typeof serieDePrecios>[0]>) =>
		serieDePrecios({ precioHoy: 0, days: 5, hoy: HOY, ...o });

	it('hoy vale el precio en vivo, que es con el que valora la cabecera', () => {
		const { series } = pedir({ cierres: cierres([4, 10], [1, 11]), precioHoy: 12 });
		expect(series).toEqual([10, 10, 10, 11, 12]);
	});

	it('un precio en vivo que no puede ser del mismo activo no rompe la serie', () => {
		expect(pedir({ cierres: cierres([4, 10]), precioHoy: 1000 }).series[4]).toBe(10);
		expect(pedir({ cierres: cierres([4, 10]), precioHoy: 0.1 }).series[4]).toBe(10);
	});

	describe('el hueco del principio, con el índice', () => {
		const indice = cierres([4, 50], [3, 60], [2, 70], [1, 75], [0, 80]);

		it('lleva la forma del índice y empalma sin escalón', () => {
			const r = pedir({ cierres: cierres([1, 100], [0, 110]), precioHoy: 110, proxy: indice });
			expect(r.series[3]).toBe(100);
			expect(r.series[4]).toBe(110);
			[50, 60, 70].forEach((p, i) => expect(r.series[i]).toBeCloseTo((100 * p) / 75, 9));
			expect(r.estimadoConProxy).toBe(3);
			// Mejor estimado sigue siendo estimado.
			expect(r.paddedBefore).toBe(3);
		});

		it('sólo toma la variación, nunca el nivel', () => {
			const caro = { ...indice, precios: indice.precios.map((p) => p * 100) };
			const con = (proxy: typeof indice) => pedir({ cierres: cierres([1, 12]), precioHoy: 12, proxy }).series;
			con(caro).forEach((p, i) => expect(p).toBeCloseTo(con(indice)[i], 9));
		});

		it('un índice que no llega más atrás no aporta nada', () => {
			const r = pedir({ cierres: cierres([1, 10], [0, 20]), precioHoy: 20, proxy: cierres([1, 7], [0, 8]) });
			expect(r.series).toEqual([10, 10, 10, 10, 20]);
			expect(r.estimadoConProxy).toBe(0);
		});

		it('uno que cubre una parte rellena esa parte', () => {
			const r = pedir({ cierres: cierres([0, 100]), precioHoy: 100, proxy: cierres([2, 60], [1, 70], [0, 75]) });
			expect(r.estimadoConProxy).toBe(2);
			expect(r.series[1]).toBeCloseTo(80, 9);
			expect(r.series[0]).toBeCloseTo(80, 9);
		});

		it('sin un solo precio del activo no hay de dónde colgarlo', () => {
			const r = pedir({ proxy: indice });
			expect(r.series).toEqual([0, 0, 0, 0, 0]);
			expect(r.estimadoConProxy).toBe(0);
		});

		it('un fondo sin serie cuelga la forma del índice de su precio de hoy', () => {
			const r = pedir({ precioHoy: 160, proxy: indice });
			expect(r.series).toEqual([100, 120, 140, 150, 160]);
			expect(r.paddedBefore).toBe(5);
		});
	});

	describe('el hueco del principio, con los precios de las operaciones', () => {
		const ancla = (n: number, precio: number) => ({ dia: HOY - n * DAY_MS, precio });

		it('⚠️ pasa por el valor liquidativo de cada compra, y en línea entre ellas', () => {
			const r = pedir({ cierres: cierres([0, 16]), precioHoy: 16, anclas: [ancla(4, 1), ancla(2, 4)] });
			// De 1 a 4 en dos días, y de 4 a 16 en otros dos: el mismo factor cada día.
			r.series.forEach((p, i) => expect(p).toBeCloseTo([4, 4, 4, 8, 16][i], 9));
			expect(r.conOperaciones).toBe(true);
			expect(r.paddedBefore).toBe(4);
		});

		it('con índice, su forma se corrige para acertar en las dos puntas', () => {
			const r = pedir({
				cierres: cierres([0, 40]),
				precioHoy: 40,
				anclas: [ancla(4, 10)],
				proxy: cierres([4, 100], [3, 150], [2, 100], [1, 100], [0, 100])
			});
			expect(r.series[0]).toBeCloseTo(10, 9);
			expect(r.series[1]).toBeCloseTo(15 * 4 ** 0.25, 9);
			expect(r.series[2]).toBeCloseTo(20, 9);
			expect(r.series[4]).toBe(40);
		});

		it('una operación anterior a la ventana también orienta la línea', () => {
			const r = pedir({ cierres: cierres([0, 16]), precioHoy: 16, anclas: [ancla(8, 4)] });
			expect(r.series[0]).toBeCloseTo(8, 9);
		});

		it('un precio imposible no tuerce la línea', () => {
			const r = pedir({ cierres: cierres([0, 10]), precioHoy: 10, anclas: [ancla(3, 1000)] });
			expect(r.series).toEqual([10, 10, 10, 10, 10]);
			expect(r.conOperaciones).toBe(false);
		});

		it('donde hay cierre manda el cierre', () => {
			const r = pedir({ cierres: cierres([2, 10], [0, 12]), precioHoy: 12, anclas: [ancla(2, 11), ancla(1, 11)] });
			expect(r.series).toEqual([10, 10, 10, 10, 12]);
		});

		it('lo vendido que ya no cotiza vive de sus propias operaciones', () => {
			const r = pedir({ anclas: [ancla(3, 10), ancla(1, 40)] });
			r.series.forEach((p, i) => expect(p).toBeCloseTo([10, 10, 20, 40, 40][i], 9));
		});
	});
});

describe('anclasDelLibro', () => {
	it('en euros, ordenadas y sólo de las operaciones que tienen precio de mercado', () => {
		const libro = [
			op(2, { price: 20, fxRate: 0.5 }),
			op(9, { type: 'initial_balance', price: 5 }),
			op(5, { price: 12 }),
			op(4, { type: 'dividend', price: 1 }),
			op(3, { price: 0 }),
			op(1, { ticker: 'OTRO', price: 99 })
		];
		expect(anclasDelLibro('F', libro)).toEqual([
			{ dia: HOY - 5 * DAY_MS, precio: 12 },
			{ dia: HOY - 2 * DAY_MS, precio: 10 }
		]);
	});
});

describe('serieRemunerada', () => {
	it('⚠️ el interés crece día a día en vez de aparecer entero el primero', () => {
		const linea = buildTimelineFromLedger('F', [op(4, { shares: 1000, price: 1 })]);
		const serie = serieRemunerada(linea, 0.365, 6, HOY);
		// Mil euros al 36,5 % son un euro al día.
		serie.forEach((p, i) => expect(p).toBeCloseTo([1, 1, 1.001, 1.002, 1.003, 1.004][i], 9));
	});

	it('lo devengado antes de la ventana también cuenta', () => {
		const linea = buildTimelineFromLedger('F', [op(10, { shares: 1000, price: 1 })]);
		expect(serieRemunerada(linea, 0.365, 3, HOY)[0]).toBeCloseTo(1.008, 9);
	});

	it('devuelve un valor por día aunque ya no quede saldo', () => {
		const linea = buildTimelineFromLedger('F', [op(4), op(2, { type: 'sell' })]);
		expect(serieRemunerada(linea, 0.05, 6, HOY)).toHaveLength(6);
		expect(serieRemunerada(linea, 0.05, 6, HOY).at(-1)).toBe(1);
	});
});

describe('desfaseDePrecio', () => {
	const ancla = (n: number, precio: number) => ({ dia: HOY - n * DAY_MS, precio });
	const plano = cierres([40, 100], [30, 100], [20, 100], [12, 100], [0, 100]);

	it('⚠️ una diferencia pequeña pero siempre igual es otra clase del mismo fondo', () => {
		expect(desfaseDePrecio(plano, [ancla(40, 95), ancla(30, 95), ancla(20, 95)])).toBeCloseTo(100 / 95 - 1, 9);
	});

	it('la misma diferencia, unas veces por arriba y otras por abajo, es el mercado', () => {
		expect(desfaseDePrecio(plano, [ancla(40, 94), ancla(30, 95), ancla(20, 104)])).toBeNull();
	});

	it('con una o dos operaciones sólo se acusa lo que no tiene otra explicación', () => {
		expect(desfaseDePrecio(plano, [ancla(40, 92)])).toBeNull();
		expect(desfaseDePrecio(plano, [ancla(40, 80)])).toBeCloseTo(0.25, 9);
	});

	it('un precio mal apuntado no acusa al activo', () => {
		expect(desfaseDePrecio(plano, [ancla(40, 100), ancla(30, 1000), ancla(20, 101)])).toBeNull();
		expect(desfaseDePrecio(plano, [ancla(40, 100), ancla(30, 10), ancla(20, 101)])).toBeNull();
	});

	it('no compara con un cierre de otra semana, ni con uno posterior, ni sin fechas', () => {
		expect(desfaseDePrecio(plano, [ancla(3, 50)])).toBeNull();
		expect(desfaseDePrecio(plano, [ancla(50, 50)])).toBeNull();
		expect(desfaseDePrecio({ precios: [100] }, [ancla(0, 50)])).toBeNull();
		expect(desfaseDePrecio({}, [ancla(0, 50)])).toBeNull();
	});

	it('la orden del domingo se compara con el cierre del viernes', () => {
		expect(desfaseDePrecio(plano, [ancla(18, 50)])).toBeCloseTo(1, 9);
	});
});
