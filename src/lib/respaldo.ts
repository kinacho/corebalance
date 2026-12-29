import type { HistoryPoint } from '$lib/db/types';
import { SYNC_PAYLOAD_VERSION, isSyncPayload, type SyncPayload } from '$lib/sync-payload';

/** Un respaldo es un traspaso más el historial, que en un fichero sí cabe. */
export interface Respaldo extends SyncPayload {
	history?: HistoryPoint[];
	exportedAt?: string;
}

const objeto = (v: unknown): Record<string, unknown> =>
	v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const primera = (v: unknown) => objeto(Array.isArray(v) ? v[0] : undefined);

function historial(v: unknown): HistoryPoint[] | undefined {
	if (!Array.isArray(v)) return undefined;
	return v.filter((p) => typeof p?.date === 'string' && Number.isFinite(p?.value));
}

/**
 * Lee un respaldo en cualquiera de los tres formatos que la app ha escrito. `null` si no lo es.
 *
 * ⚠️ **Había dos botones de exportar con dos formatos y uno solo de restaurar, que aceptaba el
 * otro.** Quien guardaba su copia con «Exportar JSON» del menú tenía un fichero que la propia
 * app rechazaba, y sólo se enteraba el día que lo necesitaba. Ahora los dos escriben lo mismo,
 * pero esos ficheros siguen en el disco de la gente: por eso se leen los tres.
 *
 * Los formatos viejos se llevan al actual y pasan **la misma validación**: aquí no se escribe
 * nada, y quien escribe puede dar por bueno lo que sale.
 */
export function leerRespaldo(datos: unknown): Respaldo | null {
	const d = objeto(datos);
	if (d.v !== undefined) {
		return isSyncPayload(datos) ? { ...datos, history: historial(d.history) } : null;
	}

	// El de «Sincronización»: las tablas tal cual, cada una como lista de una fila por usuario.
	const deTablas = Array.isArray(d.userData);
	const u = deTablas ? primera(d.userData) : d;
	const candidato = {
		v: SYNC_PAYLOAD_VERSION,
		assets: {
			coreAssets: u.coreAssets,
			satelliteAssets: u.satelliteAssets ?? [],
			stockAssets: u.stockAssets ?? []
		},
		holdings: u.holdings,
		contribution: u.contribution ?? 0,
		transactions: (deTablas ? primera(d.transactions).items : d.transactions) ?? [],
		holdingEdits: (deTablas ? primera(d.holdingEdits).items : undefined) ?? []
	};
	if (!isSyncPayload(candidato)) return null;
	return { ...candidato, history: deTablas ? historial(primera(d.history).points) : undefined };
}
