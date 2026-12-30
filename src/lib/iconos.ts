import { descriptiveAssetLabel } from './asset-label';

/**
 * Los iconos de la app, dibujados aquí. Un emoji lo pinta la fuente de cada sistema: el mismo fondo
 * tenía una cara en Windows y otra en el iPhone, y las banderas salían como dos letras.
 *
 * Trazo de 1,8 sobre una rejilla de 24, con el color del texto.
 */
const GLOBO =
	'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.5 3.8 5.3 3.8 8.5s-1.2 6-3.8 8.5c-2.6-2.5-3.8-5.3-3.8-8.5S9.4 6 12 3.5Z"/>';
/** El mismo globo con una celda rellena: la parte del mundo de la que habla el fondo. */
const conRegion = (celda: string) => `${GLOBO}<path d="${celda}" fill="currentColor" stroke="none"/>`;

export const TRAZOS = {
	mundo: GLOBO,
	america: conRegion('M3.5 12A8.5 8.5 0 0 1 12 3.5C9.4 6 8.2 8.8 8.2 12Z'),
	europa: conRegion('M8.2 12c0-3.2 1.2-6 3.8-8.5 2.6 2.5 3.8 5.3 3.8 8.5Z'),
	asia: conRegion('M20.5 12A8.5 8.5 0 0 0 12 3.5c2.6 2.5 3.8 5.3 3.8 8.5Z'),
	efectivo: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 12h.01M17.5 12h.01"/>',
	bono: '<path d="M6 3.5h12v17H6zM9 7.5h6M9 10.5h4"/><path d="M6 14.5h12" stroke-dasharray="2 2.2"/>',
	oro: '<path d="M8 8h8l4 9H4ZM9.5 11.5h5"/>',
	materias: '<path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8ZM4.5 8l7.5 4.5L19.5 8M12 12.5v8"/>',
	edificio: '<path d="M5 20.5v-15l8-2v17M13 8.5l6 2v10M3 20.5h18M8 9h2M8 12.5h2M8 16h2"/>',
	escudo: '<path d="M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6Z"/>',
	salud: '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5Z"/>',
	agua: '<path d="M12 3.5c3.6 4.2 5.8 7.3 5.8 10.3a5.8 5.8 0 0 1-11.6 0c0-3 2.2-6.1 5.8-10.3Z"/>',
	energia: '<path d="M13 3 5 13.5h6L10.5 21 19 10.5h-6.2Z"/>',
	dividendo: '<circle cx="12" cy="12" r="8.5"/><path d="m9 15 6-6M9.3 9.3h.01M14.7 14.7h.01"/>',
	chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5"/>',
	fondo: '<path d="M5.5 20v-8M12 20V4.5M18.5 20v-5" stroke-width="3"/>',
	bitcoin: '<path d="M8 5.5h5.2a3.1 3.1 0 0 1 0 6.3H8Zm0 6.3h6a3.35 3.35 0 0 1 0 6.7H8ZM10.5 3v2.5M13.5 3v2.5M10.5 18.5V21M13.5 18.5V21"/>',
	ether: '<path d="m12 3 6 9.3L12 21l-6-8.7ZM6 12.3l6 2.7 6-2.7"/>',
	cripto: '<path d="m12 3.5 7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5Z"/><circle cx="12" cy="12" r="2.5"/>',

	libro: '<path d="M5 5.5a2 2 0 0 1 2-2h12v17H7a2 2 0 0 1-2-2ZM5 18.5a2 2 0 0 1 2-2h12M9 8h6"/>',
	buscar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
	subir: '<path d="M12 16V4M7 8.5 12 4l5 4.5M4 15.5v5h16v-5"/>',
	aviso: '<path d="M12 4 21 19.5H3ZM12 10v4.5M12 17h.01"/>',
	hecho: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.8 2.7L16 9.5"/>'
} as const;

export type NombreDeIcono = keyof typeof TRAZOS;

/** `Asset.icon` guarda el glifo que decide `resolveAssetIcon()`; aquí se le pone dibujo. */
const DIBUJO: Record<string, NombreDeIcono> = {
	'🌐': 'mundo',
	'🌎': 'america',
	'🌍': 'europa',
	'🌏': 'asia',
	'🏦': 'efectivo',
	'🧾': 'bono',
	'🥇': 'oro',
	'⛏️': 'materias',
	'🏢': 'edificio',
	'🛡️': 'escudo',
	'🏥': 'salud',
	'💧': 'agua',
	'⚡': 'energia',
	'💰': 'dividendo',
	'💻': 'chip',
	'📊': 'fondo',
	'₿': 'bitcoin',
	'Ξ': 'ether',
	'🪙': 'cripto'
};

/**
 * Una acción suelta lleva su inicial: es una empresa concreta, y una manzana o un cochecito solo
 * servían para ocho de ellas.
 */
export function iconoDelActivo(asset: {
	icon?: string;
	name?: string;
	ticker: string;
	instrumentType?: string;
}): { trazo: NombreDeIcono } | { letra: string } {
	const trazo = asset.instrumentType === 'equity' ? undefined : DIBUJO[asset.icon ?? ''];
	if (trazo) return { trazo };
	const letra = descriptiveAssetLabel(asset).match(/[\p{L}\p{N}]/u)?.[0];
	return letra ? { letra: letra.toUpperCase() } : { trazo: 'fondo' };
}
