import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diaDeOperacion, hoyDeCalendario, startOfUTCDay } from './dias';

/**
 * ⚠️ Con el huso fijado: CI corre en UTC, donde las dos medianoches son la misma y ninguno de estos
 * casos podría fallar.
 */
describe('el día de una operación, visto desde Madrid', () => {
	beforeEach(() => vi.stubEnv('TZ', 'Europe/Madrid'));
	afterEach(() => vi.unstubAllEnvs());

	const enMadrid = Date.UTC(2026, 8, 17, 22);
	const dia18 = Date.UTC(2026, 8, 18);

	it('el huso está puesto de verdad', () => {
		expect(new Date(2026, 8, 18).getTime()).toBe(enMadrid);
	});

	it('⚠️ una fecha importada es la medianoche de aquí, no la víspera en Londres', () => {
		expect(diaDeOperacion(enMadrid)).toBe(dia18);
		expect(startOfUTCDay(new Date(enMadrid))).not.toBe(dia18);
	});

	it('la del formulario ya viene en medianoche UTC y se respeta', () => {
		expect(diaDeOperacion(dia18)).toBe(dia18);
	});

	it('a la una de la madrugada ya es el día siguiente para quien mira', () => {
		expect(hoyDeCalendario(new Date(Date.UTC(2026, 8, 17, 23)))).toBe(dia18);
	});
});
