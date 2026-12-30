import type { TranslationFunctions } from '$lib/i18n/i18n-types';
import type { Impedimento } from '$lib/stores/portfolio.svelte';

/** Lo que falta para poder escribir en el libro, dicho de forma que se pueda arreglar. */
export function explicarImpedimento(
	LL: TranslationFunctions,
	impedimento: Impedimento,
	nombreDe: (ticker: string) => string
): string {
	if (impedimento.motivo === 'divisa') return LL.toasts.sin_cambio_traspaso({ divisa: impedimento.divisa });
	const nombre = nombreDe(impedimento.ticker);
	if (impedimento.motivo === 'coste') return LL.aportacion.falta_coste({ nombre });
	if (impedimento.motivo === 'libro') return LL.aportacion.libro_distinto({ nombre });
	return LL.aportacion.falta_precio({ nombre });
}
