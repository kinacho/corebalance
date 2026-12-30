import type { TranslationFunctions } from '../i18n/i18n-types';
import { formatShares } from '../utils';
import type { Aviso, Motivo } from './types';

/**
 * Lo que el importador le dice a la persona, en su idioma.
 *
 * Los parsers son código puro y no saben de idiomas: devuelven un código con sus datos y aquí se
 * convierte en una frase. Cada código es una clave de `import.motivos` o de `import.avisos`, así
 * que uno nuevo sin texto no compila.
 *
 * ⚠️ Los valores son celdas del fichero de quien importa: se pintan como texto, nunca con `{@html}`.
 */
export function textoDeMotivo(LL: TranslationFunctions, motivo: Motivo): string {
	const t = LL.import.motivos;
	if (!('valor' in motivo)) return t[motivo.codigo]();

	const vacio = { fecha: t.vacia(), operacion: t.sin_accion() } as Partial<Record<Motivo['codigo'], string>>;
	return t[motivo.codigo]({ valor: motivo.valor.trim() || (vacio[motivo.codigo] ?? t.vacio()) });
}

export function textoDeAviso(LL: TranslationFunctions, aviso: Aviso): string {
	const t = LL.import.avisos;
	switch (aviso.codigo) {
		case 'archivo_vacio':
		case 'sin_operaciones':
			return t[aviso.codigo]();
		case 'sin_posiciones':
			return t.sin_posiciones({ filas: aviso.filas });
		case 'respaldo':
			return t.respaldo({ broker: aviso.broker });
		default:
			return t[aviso.codigo]({ nombre: aviso.nombre, titulos: formatShares(aviso.titulos) });
	}
}
