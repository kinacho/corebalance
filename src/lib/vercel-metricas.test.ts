import { beforeEach, describe, expect, it } from 'vitest';
import { iniciarMetricas } from './vercel-metricas';

/**
 * Si esto se rompe no hay error en ninguna parte: la web funciona igual y el panel de Vercel
 * deja de contar visitas. Se comprueba contra los paquetes de verdad, no contra un simulacro.
 */
const cola = () => (window as unknown as { vaq?: [string, unknown][] }).vaq ?? [];
const script = (que: string) => document.head.querySelector<HTMLScriptElement>(`script[src*="${que}"]`);

describe('métricas de Vercel', () => {
	beforeEach(() => {
		document.head.innerHTML = '';
		for (const k of ['va', 'vaq', 'vam', 'si', 'siq']) delete (window as unknown as Record<string, unknown>)[k];
	});

	it('carga los dos scripts identificándose como sveltekit y con el seguimiento manual', () => {
		iniciarMetricas({ desarrollo: false, beforeSend: (e) => e, ruta: '/blog/[slug]' });

		expect(script('/_vercel/insights/')?.dataset).toMatchObject({
			sdkn: '@vercel/analytics/sveltekit',
			disableAutoTrack: '1'
		});
		expect(script('speed-insights')?.dataset).toMatchObject({
			sdkn: '@vercel/speed-insights/sveltekit',
			route: '/blog/[slug]'
		});
	});

	it('cada página cuenta con su ruta, y la velocidad se apunta a la nueva', () => {
		const seguir = iniciarMetricas({ desarrollo: false, beforeSend: (e) => e, ruta: '/' });
		seguir('/', '/');
		seguir('/blog/[slug]', '/blog/hola');

		expect(cola().filter(([tipo]) => tipo === 'pageview')).toEqual([
			['pageview', { route: '/', path: '/' }],
			['pageview', { route: '/blog/[slug]', path: '/blog/hola' }]
		]);
		expect(script('speed-insights')?.dataset.route).toBe('/blog/[slug]');
	});

	it('una URL sin ruta (un 404) no cuenta como visita', () => {
		iniciarMetricas({ desarrollo: false, beforeSend: (e) => e, ruta: '/' })(null, '/no-existe');
		expect(cola().some(([tipo]) => tipo === 'pageview')).toBe(false);
	});

	it('el filtro de las visitas propias llega a los dos scripts', () => {
		const beforeSend = <E>(): E | null => null;
		iniciarMetricas({ desarrollo: false, beforeSend, ruta: '/' });
		expect(cola()).toContainEqual(['beforeSend', beforeSend]);
		expect((window as unknown as { siq: unknown[] }).siq).toContainEqual(['beforeSend', beforeSend]);
	});
});
