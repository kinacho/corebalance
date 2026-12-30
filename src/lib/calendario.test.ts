import { describe, it, expect } from 'vitest';
import { citaMensual, diaDeRevision } from './calendario';

const TEXTOS = { titulo: 'Revisar mi cartera', detalle: 'Abre CoreBalance, mira la respuesta del mes; y ya está.' };
const campo = (ics: string, nombre: string) =>
	ics.replace(/\r\n /g, '').split('\r\n').find((l) => l.startsWith(nombre))?.slice(nombre.length + 1);

describe('la cita mensual', () => {
	it('empieza el mes que viene, el mismo día, y se repite', () => {
		const ics = citaMensual(new Date(2026, 8, 15, 10), TEXTOS);
		expect(campo(ics, 'DTSTART;VALUE=DATE')).toBe('20261015');
		expect(campo(ics, 'RRULE')).toBe('FREQ=MONTHLY');
	});

	it('⚠️ a final de mes se queda en el 28: con el 31, febrero no avisa', () => {
		expect(diaDeRevision(new Date(2026, 11, 31))).toBe(28);
		expect(campo(citaMensual(new Date(2026, 11, 31), TEXTOS), 'DTSTART;VALUE=DATE')).toBe('20270128');
	});

	it('⚠️ el día es el del reloj de quien mira, también a medianoche', () => {
		expect(campo(citaMensual(new Date(2026, 5, 10, 0, 5), TEXTOS), 'DTSTART;VALUE=DATE')).toBe('20260710');
		expect(campo(citaMensual(new Date(2026, 5, 10, 23, 55), TEXTOS), 'DTSTART;VALUE=DATE')).toBe('20260710');
	});

	it('añadirla dos veces es la misma cita, y la segunda manda', () => {
		const a = citaMensual(new Date(2026, 5, 10, 9), TEXTOS);
		const b = citaMensual(new Date(2026, 5, 20, 9), TEXTOS);
		expect(campo(a, 'UID')).toBe(campo(b, 'UID'));
		expect(Number(campo(b, 'SEQUENCE'))).toBeGreaterThan(Number(campo(a, 'SEQUENCE')));
	});

	it('comas y puntos y coma van escapados: sin eso el calendario corta la frase', () => {
		expect(campo(citaMensual(new Date(2026, 5, 10), TEXTOS), 'DESCRIPTION')).toBe(
			'Abre CoreBalance\\, mira la respuesta del mes\\; y ya está.'
		);
	});

	it('⚠️ ninguna línea pasa de 75 bytes, y al desplegarla no se ha perdido nada', () => {
		const detalle = 'ñandú '.repeat(40);
		const ics = citaMensual(new Date(2026, 5, 10), { titulo: 'x', detalle });
		for (const linea of ics.split('\r\n')) expect(new TextEncoder().encode(linea).length).toBeLessThanOrEqual(75);
		expect(campo(ics, 'DESCRIPTION')).toBe(detalle);
		expect(ics).not.toMatch(/[^\r]\n/);
		expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
	});
});
