import { inject, pageview, type BeforeSendEvent } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';

/**
 * Las métricas de Vercel (visitas y velocidad), por la entrada genérica de sus paquetes.
 *
 * ⚠️ No se usa `@vercel/analytics/sveltekit` ni `@vercel/speed-insights/sveltekit` porque los dos
 * importan `$app/stores`, que SvelteKit 3 ha quitado: el build se cae. Lo único que aportan esas
 * entradas es seguir la ruta, y eso son estas líneas; el resto (`framework`, `disableAutoTrack`,
 * las dos variables que Vercel inyecta en el build) va igual que allí para que el panel siga
 * recibiendo exactamente lo mismo. Cuando publiquen una versión compatible, este módulo sobra, y
 * con él la excepción de `overrides` en `package.json`.
 */
export interface OpcionesMetricas {
	desarrollo: boolean;
	/** Devolver `null` cancela el evento. */
	beforeSend: <E extends BeforeSendEvent | { type: 'vital'; url: string; route?: string }>(evento: E) => E | null;
	/** La ruta de SvelteKit (`/blog/[slug]`), no la URL. */
	ruta: string | null;
}

/** Carga los dos scripts y devuelve la función a la que avisar en cada cambio de página. */
export function iniciarMetricas({ desarrollo, beforeSend, ruta }: OpcionesMetricas) {
	const basePath = import.meta.env.VITE_VERCEL_OBSERVABILITY_BASEPATH;
	const config = import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG;

	inject(
		{
			mode: desarrollo ? 'development' : 'production',
			beforeSend,
			basePath,
			disableAutoTrack: true,
			framework: 'sveltekit'
		},
		config
	);
	const velocidad = injectSpeedInsights({ route: ruta, beforeSend, basePath, framework: 'sveltekit' }, config);

	return (rutaNueva: string | null, path: string) => {
		if (!rutaNueva) return;
		pageview({ route: rutaNueva, path });
		velocidad?.setRoute(rutaNueva);
	};
}
