import { describe, expect, it } from 'vitest';
import {
	choques,
	componer,
	inclinaciones,
	INCLINACION_MAXIMA,
	MAX_PIEZAS,
	montar,
	ocupa,
	posturas,
	radios,
	silueta,
	type PiezaDelMovil
} from './movil';

const cartera = (objetivos: number[], pesos = objetivos): PiezaDelMovil[] =>
	objetivos.map((objetivo, i) => ({ clave: `F${i}`, objetivo, peso: pesos[i] }));

const REPARTOS = [
	[80, 20],
	[95, 5],
	[50, 50],
	[70, 20, 10],
	[34, 33, 33],
	[45, 45, 10],
	[90, 5, 5],
	[60, 20, 10, 10],
	[25, 25, 25, 25],
	[40, 30, 15, 10, 5],
	[20, 20, 20, 20, 20],
	[96, 1, 1, 1, 1]
];

describe('inclinaciones', () => {
	it.each(REPARTOS.map((r) => [r]))('en el objetivo todo queda plano · %j', (reparto) => {
		for (const g of inclinaciones(cartera(reparto))) expect(g).toBeCloseTo(0, 10);
	});

	it('baja el lado de lo que pesa de más, y al revés', () => {
		expect(inclinaciones(cartera([80, 20], [90, 10]))[0]).toBeGreaterThan(0);
		expect(inclinaciones(cartera([80, 20], [70, 30]))[0]).toBeLessThan(0);
	});

	it('no depende de la moneda ni de cuánto dinero haya', () => {
		const [euros] = inclinaciones(cartera([80, 20], [9000, 1000]));
		const [centimos] = inclinaciones(cartera([0.8, 0.2], [0.9, 0.1]));
		expect(euros).toBeCloseTo(centimos, 10);
	});

	it('a más desviación, más inclinación, y nunca pasa del tope', () => {
		const grados = [81, 85, 90, 100].map((p) => inclinaciones(cartera([80, 20], [p, 100 - p]))[0]);
		expect([...grados].sort((a, b) => a - b)).toEqual(grados);
		expect(new Set(grados.map((g) => g.toFixed(3))).size).toBe(4);
		expect(Math.max(...grados)).toBeLessThan(INCLINACION_MAXIMA);
	});

	it('⚠️ cada barra mira lo que cuelga de ella: cuadrado abajo, plano abajo', () => {
		// La primera pesa de más; las otras dos guardan entre sí la proporción que se quiere.
		const [arriba, abajo] = inclinaciones(cartera([70, 20, 10], [85, 10, 5]));
		expect(arriba).toBeGreaterThan(1);
		expect(abajo).toBeCloseTo(0, 10);
	});

	it('una rama sin nada colgado no se inclina', () => {
		expect(inclinaciones(cartera([70, 20, 10], [100, 0, 0]))[1]).toBe(0);
	});
});

describe('montar', () => {
	it.each(REPARTOS.map((r) => [r]))('nada se toca en ninguna postura · %j', (reparto) => {
		const m = montar(cartera(reparto))!;
		for (const pose of posturas(reparto.length - 1)) {
			expect(choques(componer(m.piezas, m.hilos, pose, radios(m.piezas))), `${pose}`).toBe(0);
		}
	});

	it('y tampoco mientras una pieza crece hasta su objetivo', () => {
		const m = montar(cartera([40, 30, 15, 10, 5], [10, 10, 10, 10, 60]))!;
		for (const pose of posturas(4)) {
			const enObjetivo = radios(m.piezas.map((p) => ({ ...p, peso: p.objetivo })));
			expect(choques(componer(m.piezas, m.hilos, pose, enObjetivo))).toBe(0);
			expect(choques(componer(m.piezas, m.hilos, pose, radios(m.piezas)))).toBe(0);
		}
	});

	describe.each([0, 2])('con %i renglones de nombre', (renglones) => {
		it.each(REPARTOS.map((r) => [r]))('tampoco se toca nada · %j', (reparto) => {
			const m = montar(cartera(reparto), renglones)!;
			for (const pose of posturas(reparto.length - 1)) {
				const c = componer(m.piezas, m.hilos, pose, radios(m.piezas));
				expect(choques(c, 0, renglones), `${pose}`).toBe(0);
				for (const p of c.piezas) expect(ocupa(p, renglones).y2).toBeLessThan(m.caja.y + m.caja.alto + 1e-6);
			}
		});
	});

	it('cuantos menos renglones, más bajo', () => {
		const alto = (n: number) => montar(cartera([40, 30, 15, 10, 5]), n)!.caja.alto;
		expect(alto(0)).toBeLessThan(alto(1));
		expect(alto(1)).toBeLessThan(alto(2));
	});

	it.each([[[60, 20, 10, 10]], [[80, 20]], [[95, 5]]])(
		'⚠️ la caja contiene el móvil entero en cualquier postura, barras incluidas · %j',
		(reparto) => {
			const m = montar(cartera(reparto))!;
			const { x, y, ancho, alto } = m.caja;
			for (const pose of posturas(reparto.length - 1)) {
				const c = componer(m.piezas, m.hilos, pose, radios(m.piezas));
				for (const p of c.piezas) {
					expect(p.x - p.radio).toBeGreaterThanOrEqual(x);
					expect(p.x + p.radio).toBeLessThanOrEqual(x + ancho);
					expect(p.y - p.radio).toBeGreaterThanOrEqual(y);
					expect(p.y + p.radio).toBeLessThanOrEqual(y + alto);
				}
				for (const punta of c.barras.flatMap((b) => [b.izquierda, b.derecha])) {
					expect(punta.y, `${pose}`).toBeGreaterThan(y);
				}
			}
		}
	);

	it('la más grande cuelga arriba, venga en el orden que venga', () => {
		expect(montar(cartera([10, 70, 20]))!.piezas.map((p) => p.objetivo)).toEqual([70, 20, 10]);
	});

	it('sin objetivos, con uno solo, con demasiados o sin valor no hay móvil', () => {
		expect(montar(cartera([0, 0]))).toBeNull();
		expect(montar(cartera([100]))).toBeNull();
		expect(montar(cartera([100, 0]))).toBeNull();
		expect(montar(cartera(Array(MAX_PIEZAS + 1).fill(10)))).toBeNull();
		expect(montar(cartera([80, 20], [0, 0]))).toBeNull();
		expect(montar(cartera(Array(MAX_PIEZAS).fill(10)))).not.toBeNull();
	});
});

describe('componer', () => {
	it('cumple la ley de la palanca con los objetivos', () => {
		const m = montar(cartera([70, 20, 10]))!;
		const { barras } = componer(m.piezas, m.hilos, [0, 0], radios(m.piezas));
		const [arriba, abajo] = barras;
		const brazo = (b: typeof arriba, lado: 'izquierda' | 'derecha') =>
			Math.abs(b[lado].x - b.pivote.x);
		expect(brazo(arriba, 'izquierda') * 70).toBeCloseTo(brazo(arriba, 'derecha') * 30, 6);
		expect(brazo(abajo, 'derecha') * 20).toBeCloseTo(brazo(abajo, 'izquierda') * 10, 6);
	});

	it('inclinada, la barra mide lo mismo y la que pesa queda más abajo', () => {
		const m = montar(cartera([80, 20], [90, 10]))!;
		const largo = (grados: number) => {
			const [b] = componer(m.piezas, m.hilos, [grados], radios(m.piezas)).barras;
			return Math.hypot(b.derecha.x - b.izquierda.x, b.derecha.y - b.izquierda.y);
		};
		expect(largo(12)).toBeCloseTo(largo(0), 6);
		const [b] = componer(m.piezas, m.hilos, inclinaciones(m.piezas), radios(m.piezas)).barras;
		expect(b.izquierda.y).toBeGreaterThan(b.derecha.y);
	});
});

it('la superficie de cada pieza es su peso', () => {
	const [a, b] = radios(cartera([80, 20], [75, 25]));
	expect((a * a) / (b * b)).toBeCloseTo(3, 10);
	expect(radios(cartera([80, 20], [0, 0]))).toEqual([0, 0]);
});

it.each([0, 1, 2, 3, 4])('la silueta %i tiene la superficie de un círculo', (i) => {
	const { d, arriba } = silueta(i);
	const puntos = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=C|Z)/g)].map((m) => [+m[1], +m[2]]);
	expect(puntos.length).toBeGreaterThanOrEqual(16);
	const area = puntos.reduce((s, [x, y], k) => {
		const [x2, y2] = puntos[(k + 1) % puntos.length];
		return s + (x * y2 - x2 * y) / 2;
	}, 0);
	// El polígono de los puntos queda un poco por dentro de la curva.
	expect(area / Math.PI).toBeGreaterThan(0.93);
	expect(area / Math.PI).toBeLessThan(1.01);
	expect(arriba).toBeGreaterThan(0.6);
	expect(arriba).toBeLessThan(1.4);
});
