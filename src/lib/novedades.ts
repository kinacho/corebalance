/** Las versiones del historial, de la más nueva a la más vieja. */
export const VERSIONES = [
	'v1_26_2',
	'v1_26_1',
	'v1_26_0',
	'v1_25_0',
	'v1_24_2',
	'v1_24_1',
	'v1_24_0',
	'v1_23_2',
	'v1_23_1',
	'v1_23_0',
	'v1_22_0',
	'v1_21_0',
	'v1_20_2',
	'v1_20_1',
	'v1_20_0',
	'v1_19_1',
	'v1_19_0',
	'v1_18_0',
	'v1_17_3',
	'v1_17_2',
	'v1_17_1',
	'v1_17_0',
	'v1_16_0',
	'v1_15_0',
	'v1_14_0',
	'v1_13_0',
	'v1_12_1',
	'v1_12_0',
	'v1_11_0',
	'v1_10_0',
	'v1_9_0',
	'v1_8_1',
	'v1_8_0',
	'v1_7_0',
	'v1_6_1',
	'v1_6_0',
	'v1_5_0',
	'v1_4_0',
	'v1_3_0',
	'v1_2_0',
	'v1_1_0',
	'v1_0_0'
] as const;

/**
 * La versión que se cuenta al volver a entrar. Sus textos son `novedades`, en los dos idiomas.
 *
 * Solo cambia cuando hay algo que contar: una versión de arreglos no interrumpe a nadie.
 */
export const DESTACADA: (typeof VERSIONES)[number] = 'v1_26_0';

export const CLAVE_VERSION_VISTA = 'corebalance_version_vista';

/** `v1_26_0` → `1.26.0` */
export const numeroDe = (version: string) => version.slice(1).replace(/_/g, '.');

function esAnterior(a: string, b: string): boolean {
	const [x, y] = [a, b].map((v) => v.split('.').map((n) => Number(n) || 0));
	for (let i = 0; i < 3; i++) {
		if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0);
	}
	return false;
}

/**
 * Si toca enseñar las novedades.
 *
 * A quien entra por primera vez no: para esa persona todo es nuevo, y ya la recibe el tutorial.
 *
 * @param vista la última que se le contó; `null` si nunca, que es también quien usaba la app antes
 *   de que esto existiera.
 */
export function tocaContarNovedades(vista: string | null, yaUsabaLaApp: boolean): boolean {
	return yaUsabaLaApp && (vista === null || esAnterior(vista, numeroDe(DESTACADA)));
}
