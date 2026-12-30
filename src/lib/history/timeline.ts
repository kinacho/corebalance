import { esEntradaDeTraspaso, esSalidaDeTraspaso, type Transaction } from '$lib/types';
import type { Flow, HoldingEdit, PositionTimeline, TimelineSegment } from './types';
import { isFlowReason } from './types';
import { diaDeOperacion } from './dias';

const EPS = 1e-6;

/** Ordena ediciones por fecha atribuida y, a igualdad, por orden de registro. */
function byEditOrder(a: HoldingEdit, b: HoldingEdit): number {
	return a.date - b.date || a.createdAt - b.createdAt;
}

/**
 * Construye la línea temporal de un activo a partir del log de ediciones.
 *
 * Dos semánticas distintas:
 *
 * - **Flujo** (`sale` / `purchase` / `transfer`): cierra el tramo vigente y abre
 *   uno nuevo. El pasado no se toca y se registra un movimiento de dinero.
 * - **Corrección** (`correction`, y `unclassified` por defecto): el dato que
 *   había registrado era erróneo, así que desplaza *todos* los tramos anteriores
 *   por el mismo delta. Eso preserva los flujos legítimos que hubiera en medio y
 *   no genera ningún movimiento de dinero.
 *
 * Ejemplo del segundo caso: semilla 500 → compra de 100 (tramo 600) → el usuario
 * corrige 600 a 300. El delta −300 se propaga hacia atrás: la semilla pasa a 200
 * y el tramo posterior a 300, conservando la compra de +100.
 *
 * `currentShares` manda sobre el último tramo: si alguien cambió las
 * participaciones por una vía que no dejó registro, la línea temporal se
 * autocorrige en lugar de arrastrar el desajuste.
 */
export function buildTimelineFromEdits(
	ticker: string,
	currentShares: number,
	edits: HoldingEdit[]
): PositionTimeline {
	const sorted = edits.filter((e) => e.ticker === ticker).sort(byEditOrder);

	const initialShares = sorted.length > 0 ? sorted[0].sharesBefore : currentShares;
	const segments: TimelineSegment[] = [
		{ from: null, to: null, shares: initialShares, source: 'seed' }
	];
	const flows: Flow[] = [];

	for (const edit of sorted) {
		const delta = edit.sharesAfter - edit.sharesBefore;
		if (Math.abs(delta) < EPS) continue;

		if (!isFlowReason(edit.reason)) {
			// Restatement: reescribe el pasado, no mueve dinero.
			for (const segment of segments) {
				segment.shares = Math.max(0, segment.shares + delta);
			}
			continue;
		}

		const open = segments[segments.length - 1];
		if (open.from !== null && open.from >= edit.date) {
			// Dos flujos el mismo instante: fusiona en lugar de crear un tramo vacío.
			open.shares = edit.sharesAfter;
		} else {
			open.to = edit.date;
			segments.push({ from: edit.date, to: null, shares: edit.sharesAfter, source: 'edit' });
		}

		const price = edit.priceBase ?? 0;
		flows.push({
			date: edit.date,
			ticker,
			shares: delta,
			amount: delta * price,
			kind: edit.reason
		});
	}

	const last = segments[segments.length - 1];
	if (Math.abs(last.shares - currentShares) > EPS) last.shares = currentShares;

	return { ticker, segments, flows };
}

/**
 * Los traspasos que tienen sus dos patas en el libro, y el día en que el dinero llegó.
 *
 * Entre la salida y la entrada pasan días —cinco en el extracto real que se midió— y el dinero no
 * está en ninguno de los dos fondos. Sin esto el patrimonio se hundía esos días, y la salida y la
 * entrada contaban como una retirada y una aportación que nunca hubo.
 *
 * Una salida que su fondo no puede pagar no cuenta: faltan compras por apuntar, y darla por
 * cubierta haría aparecer en el destino un dinero sin origen que se leería como rentabilidad.
 */
export function traspasosCompletos(transactions: Transaction[]): Map<string, number> {
	const llegada = new Map<string, number>();
	for (const t of transactions) {
		if (t.transferId && esEntradaDeTraspaso(t.type)) llegada.set(t.transferId, diaDeOperacion(t.date));
	}
	const saldo: Record<string, number> = {};
	const completos = new Map<string, number>();
	for (const t of [...transactions].sort((a, b) => a.date - b.date)) {
		if (t.type === 'dividend') continue;
		const antes = saldo[t.ticker] ?? 0;
		if (t.type !== 'sell' && !esSalidaDeTraspaso(t.type)) {
			saldo[t.ticker] = antes + t.shares;
			continue;
		}
		saldo[t.ticker] = Math.max(0, antes - t.shares);
		const dia = t.transferId ? llegada.get(t.transferId) : undefined;
		if (dia !== undefined && esSalidaDeTraspaso(t.type) && t.shares <= antes * 1.001 + EPS) {
			completos.set(t.transferId!, dia);
		}
	}
	return completos;
}

/**
 * Construye la línea temporal de un activo a partir del libro de transacciones.
 *
 * Es la misma estructura que produce `buildTimelineFromEdits`, solo con más
 * resolución: el resto del módulo no distingue de dónde vino.
 *
 * Los dividendos no cambian las participaciones pero sí sacan dinero de la
 * cartera medida (la app no lleva cuenta de efectivo), así que se registran como
 * flujo de salida. Eso devuelve a la rentabilidad la caída de precio del día
 * ex-dividendo; el desfase entre fecha ex y fecha de pago introduce un error de
 * unos días que el gráfico no distingue.
 */
export function buildTimelineFromLedger(
	ticker: string,
	transactions: Transaction[],
	traspasos: Map<string, number> = new Map()
): PositionTimeline {
	const llegadaDe = (t: Transaction) => (t.transferId ? traspasos.get(t.transferId) : undefined);
	const sorted = transactions
		.filter((t) => t.ticker === ticker)
		.map((t) => ({ ...t, date: llegadaDe(t) ?? diaDeOperacion(t.date) }))
		.sort((a, b) => a.date - b.date);

	if (sorted.length === 0) {
		return {
			ticker,
			segments: [{ from: null, to: null, shares: 0, source: 'ledger' }],
			flows: []
		};
	}

	const segments: TimelineSegment[] = [
		{ from: null, to: sorted[0].date, shares: 0, source: 'ledger' }
	];
	const flows: Flow[] = [];
	let running = 0;

	for (const tx of sorted) {
		const fx = tx.fxRate || 1;

		if (tx.type === 'dividend') {
			const amount = (tx.shares * tx.price - (tx.fees || 0)) * fx;
			if (amount > 0) {
				flows.push({ date: tx.date, ticker, shares: 0, amount: -amount, kind: 'sale' });
			}
			continue;
		}

		/*
		 * ⚠️ **Una salida de traspaso RESTA, y hasta la 1.23.1 caía en el `else` y
		 * sumaba.** El `transfer_out` nació en la 1.22.0 y este `if` no se enteró: se
		 * escribió cuando los únicos tipos que quitaban participaciones eran `sell`.
		 *
		 * El daño es el mismo «error al doble» que este subsistema ya documenta en el
		 * importador, y aquí sale por dos sitios: `sharesAt()` devuelve de más, así que
		 * **todo el patrimonio pasado se dibuja inflado**, y el flujo se apunta como
		 * `purchase`, así que la línea de «lo que has aportado» da un escalón hacia
		 * arriba el día del traspaso — dinero que nunca entró. Medido: 100 compradas y
		 * 40 traspasadas fuera daban **140**.
		 *
		 * Se lee por `esSalidaDeTraspaso` y no comparando la cadena, que es la regla que
		 * `types.ts` fija precisamente porque este predicado vive en varios sitios.
		 */
		let delta = 0;
		if (tx.type === 'sell' || esSalidaDeTraspaso(tx.type)) {
			delta = -Math.min(tx.shares, running);
		} else {
			delta = tx.shares;
		}
		if (Math.abs(delta) < EPS) continue;

		running = Math.max(0, running + delta);

		const open = segments[segments.length - 1];
		if (open.from !== null && open.from >= tx.date) {
			open.shares = running;
		} else {
			open.to = tx.date;
			segments.push({ from: tx.date, to: null, shares: running, source: 'ledger' });
		}

		// Un traspaso no mete ni saca dinero de la cartera: sólo lo cambia de fondo.
		if (llegadaDe(tx) !== undefined) continue;

		// Las comisiones suman en los dos sentidos: comprar cuesta más y al vender llega menos.
		const amount = (delta * tx.price + (tx.fees || 0)) * fx;
		flows.push({
			date: tx.date,
			ticker,
			shares: delta,
			amount,
			kind: delta > 0 ? 'purchase' : 'sale'
		});
	}

	return { ticker, segments, flows };
}

/** Participaciones vigentes en un instante dado. */
export function sharesAt(timeline: PositionTimeline, at: number): number {
	for (const segment of timeline.segments) {
		const startsBefore = segment.from === null || at >= segment.from;
		const endsAfter = segment.to === null || at < segment.to;
		if (startsBefore && endsAfter) return segment.shares;
	}
	return 0;
}

/**
 * `true` si el instante cae en un tramo cuyas participaciones no fueron
 * observadas por la app, solo asumidas. Esos días se pintan como estimados.
 */
export function isEstimatedAt(timeline: PositionTimeline, at: number): boolean {
	for (const segment of timeline.segments) {
		const startsBefore = segment.from === null || at >= segment.from;
		const endsAfter = segment.to === null || at < segment.to;
		if (startsBefore && endsAfter) return segment.source === 'seed';
	}
	return false;
}
