import { describe, expect, it } from 'vitest';
import { mismoDineroEn, variacionDesdeElInicio } from './comparacion';

const dia = (total: number, netFlow = 0) => ({ total, netFlow });

describe('mismoDineroEn', () => {
	it('sin movimientos sigue al índice desde lo que había el primer día', () => {
		expect(mismoDineroEn([dia(1000), dia(900), dia(1100)], [50, 55, 60])).toEqual([1000, 1100, 1200]);
	});

	it('⚠️ cada aportación compra al precio de su día, no al del principio', () => {
		// Mil euros a 50 y otros mil a 100: veinte y diez participaciones.
		expect(mismoDineroEn([dia(1000), dia(2000, 1000), dia(1500)], [50, 100, 50])).toEqual([1000, 3000, 1500]);
	});

	it('lo que entró el primer día no se cuenta dos veces', () => {
		expect(mismoDineroEn([dia(1000, 1000), dia(1000)], [10, 10])).toEqual([1000, 1000]);
	});

	it('quien empieza de cero empieza cuando aporta', () => {
		expect(mismoDineroEn([dia(0), dia(500, 500), dia(500)], [10, 20, 40])).toEqual([0, 500, 1000]);
	});

	it('una retirada mayor de lo que habría dado lo deja en cero, y puede volver a empezar', () => {
		const puntos = [dia(1000), dia(100, -1500), dia(100), dia(300, 200)];
		expect(mismoDineroEn(puntos, [10, 10, 20, 20])).toEqual([1000, 0, 0, 200]);
	});

	it('sin precio del primer día no hay comparación', () => {
		expect(mismoDineroEn([dia(1000), dia(1000)], [0, 10])).toBeNull();
		expect(mismoDineroEn([dia(1000)], [])).toBeNull();
		expect(mismoDineroEn([], [10])).toBeNull();
	});
});

describe('variacionDesdeElInicio', () => {
	it('mide desde el primer día que se ve', () => {
		expect(variacionDesdeElInicio([200, 210, 190])!.map((v) => Math.round(v * 100) / 100)).toEqual([0, 5, -5]);
	});

	it('y sin ese día no inventa la base', () => {
		expect(variacionDesdeElInicio([0, 210])).toBeNull();
		expect(variacionDesdeElInicio([])).toBeNull();
	});
});
