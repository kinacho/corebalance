import type { Transaction as OperacionCSV, ParsedPosition } from './types';
import { esSalidaDeTraspaso, type Transaction as TransaccionCartera, type TransactionType } from '$lib/types';
import { calculateLedgerHoldings, participacionesQueFaltan } from '$lib/ledger';
import { herenciaDe, type CosteHeredado, type HerenciaDeEntrada } from './direccion';
import { fusionarConLibro, mismaLinea, type Fusion } from './fusion';
import { esSalida, ordenarOperaciones, toleranciaDe } from './orden';

/**
 * Decide qué activos de una importación pueden entrar con **libro de operaciones** y cuáles
 * tienen que quedarse como instantánea.
 *
 * Vive fuera del componente por la razón de siempre aquí: decide algo, y lo que decide es
 * si la cartera muestra el número correcto de participaciones.
 *
 * ## Por qué activar el libro
 *
 * Un CSV con fechas trae todo lo que hace falta para reconstruir la historia, y tirarlo sale
 * caro por dos lados: `fiscal.ts` necesita operaciones para aplicar FIFO —sin ellas el panel
 * de IRPF de una cartera importada está apagado— y la reconstrucción del patrimonio necesita
 * saber cuántas participaciones había en cada fecha, porque sin eso `sharesAt()` asume las de
 * hoy y marca todo el pasado como estimado.
 *
 * ## Por qué no siempre
 *
 * ⚠️ `effectiveHoldings` da **prioridad al libro** sobre las participaciones manuales. Si el
 * libro está incompleto, la cartera muestra menos de lo que hay: se pasaría de *correcto sin
 * historia* a *con historia e incorrecto*, que es peor. De ahí las tres condiciones de abajo.
 */

export type MotivoSinLibro =
	| 'sin-operaciones'
	| 'historial-incompleto'
	| 'divisa-no-base'
	| 'sin-coste'
	| 'descuadre';

/** Lo que hay ahora mismo en la cartera de un activo. */
export interface PosicionActual {
	shares: number;
	useLedger: boolean;
}

export interface PlanDeActivo {
	ticker: string;
	/** Participaciones y coste que van a la instantánea, vengan o no acompañadas de libro. */
	shares: number;
	avgCost: number;
	/** El libro del activo **entero**, ya con lo que había. Vacío si no procede. */
	operaciones: TransaccionCartera[];
	/** `true` si el activo debe quedar con `useLedger`. */
	conLibro: boolean;
	/** Por qué no, cuando no. */
	motivo?: MotivoSinLibro;
	/** Fecha de la primera operación, para poder decírselo al usuario. */
	desde?: number;
	/** Participaciones que tiene ahora en la cartera, o `null` si es un activo nuevo. */
	antes: number | null;
	/**
	 * Qué se escribe:
	 * - `libro`: las operaciones, y el libro manda.
	 * - `instantanea`: solo participaciones y coste. Si llevaba libro, se apaga.
	 * - `nada`: el fichero no aporta nada que no esté ya, o no se puede usar.
	 */
	accion: 'libro' | 'instantanea' | 'nada';
	/** `true` si escribirlo apaga un libro que estaba en marcha y no cuadra con el fichero. */
	apagaLibro: boolean;
	/** `true` si se sabe que las cifras del fichero no son las de verdad: le faltan compras. */
	dudosa: boolean;
	/** Qué ha pasado al juntarlo con el libro que ya había. */
	fusion?: Omit<Fusion, 'operaciones' | 'traspasosPrevios'>;
}

/**
 * ¿Alguna venta se come más participaciones de las que constan compradas hasta ese momento?
 *
 * Es **la señal de que el fichero no trae el histórico completo**, y es la que de verdad
 * importa: comparar el neto contra la posición no sirve de nada cuando la posición se ha
 * calculado a partir de esas mismas operaciones —cuadra por construcción—. Lo que no cuadra
 * es una venta que aparece sin su compra, y eso pasa siempre que alguien descarga sólo los
 * últimos doce meses.
 *
 * ⚠️ **Se mira el libro ya fusionado, no el fichero solo.** Quien importó el histórico entero en
 * enero y sube en marzo el último trimestre trae ventas de cosas compradas antes, y esas compras
 * están en el libro. Mirando solo el fichero se le apagaba el libro.
 */
function faltaHistorial(operaciones: TransaccionCartera[]): boolean {
	const mayorSalida = Math.max(0, ...operaciones.map((t) => t.shares));
	return participacionesQueFaltan(operaciones) > toleranciaDe(mayorSalida);
}

type Identificable = Pick<OperacionCSV, 'isin' | 'ticker' | 'name'>;

/** Lo que el buscador —o quien importa, a mano— ha dicho que es esta línea del fichero. */
export function resueltoDe<T>(mapa: Record<string, T>, de: Identificable): T | undefined {
	return (de.isin && mapa[de.isin]) || (de.ticker && mapa[de.ticker]) || mapa[de.name] || undefined;
}

/**
 * El ticker con el que entra en la cartera, o `null`.
 *
 * ⚠️ **La misma función para una posición y para sus operaciones, y no es por ahorrar.** Cada
 * una tenía la suya: la de las operaciones sólo miraba el ISIN, así que con un bróker que no lo
 * trae —Interactive Brokers— un `ITX` resuelto a `ITX.MC` dejaba las operaciones huérfanas y el
 * activo entraba sin libro, sin un aviso.
 */
export function tickerDe(mapa: Record<string, { ticker: string }>, de: Identificable): string | null {
	return resueltoDe(mapa, de)?.ticker || de.ticker?.toUpperCase() || null;
}

/** Una operación del fichero, como la guarda el libro. */
function alLibro(
	op: OperacionCSV,
	ticker: string,
	divisaBase: string,
	herencia: HerenciaDeEntrada | null,
	nuevoId: () => string
): TransaccionCartera {
	const tipo: TransactionType =
		op.type === 'SELL'
			? 'sell'
			: op.type === 'TRANSFER_OUT'
				? 'transfer_out'
				: op.type === 'TRANSFER_IN'
					? 'transfer_in'
					: 'buy';

	return {
		id: nuevoId(),
		ticker,
		type: tipo,
		date: op.date.getTime(),
		shares: op.shares,
		price: op.price,
		currency: op.currency || divisaBase,
		// El CSV no desglosa comisiones por operación ni el cambio del día.
		fees: 0,
		fxRate: 1,
		...(op.transferId ? { transferId: op.transferId } : {}),
		/*
		 * ⚠️ **El coste heredado solo se escribe en la pata de ENTRADA, y solo cuando se sabe.** Es
		 * lo que hace que el diferimiento signifique «pagas después sobre la misma ganancia» en vez
		 * de «la ganancia desaparece»: sin `carriedCostBase` la entrada crea un lote FIFO al precio
		 * del día y la ficha del destino declara «plusvalía 0 € · impuesto 0 €», que es un número
		 * falso y no una ausencia de número.
		 *
		 * Sin herencia —origen sin libro, o con historial que no llega— el campo se queda fuera a
		 * propósito. Afirmar un coste que nadie ha comprobado es el defecto del importador que metía
		 * activos a coste 0: el problema no era el cero, era afirmarlo.
		 */
		...(herencia ? { carriedCostBase: herencia.coste } : {}),
		...(herencia && herencia.fechaLote !== null ? { carriedLotDate: herencia.fechaLote } : {})
	};
}

export function planificarImportacion(opciones: {
	/**
	 * Posiciones ya consolidadas y con su ticker resuelto. Una con cero participaciones es un fondo
	 * que se vendió o se traspasó entero: entra por su historia, no por lo que vale.
	 */
	posiciones: { ticker: string; shares: number; avgCost: number }[];
	/** Todas las operaciones del fichero. */
	operaciones: OperacionCSV[];
	/** Resuelve el ticker de una operación (por ISIN o por su propio ticker). */
	tickerDe: (op: OperacionCSV) => string | null;
	/** Divisa base de la cartera. */
	divisaBase?: string;
	/**
	 * El coste que viaja en cada traspaso confirmado, por `transferId`. Lo calcula
	 * `resolverCostesHeredados()` en `direccion.ts`; sin él las entradas de traspaso
	 * se escriben sin `carriedCostBase`, que es el comportamiento anterior a la 1.22.0.
	 */
	costesHeredados?: Map<string, CosteHeredado>;
	/** El libro tal y como está, de todos los activos. */
	libro?: TransaccionCartera[];
	/** Lo que hay en la cartera de un ticker, o `null` si no está. */
	actual?: (ticker: string) => PosicionActual | null;
	/** Generador de identificadores, inyectable para poder probar. */
	nuevoId?: () => string;
}): PlanDeActivo[] {
	const { posiciones, operaciones, tickerDe, divisaBase = 'EUR', libro = [] } = opciones;
	const costes = opciones.costesHeredados ?? new Map<string, CosteHeredado>();
	const nuevoId = opciones.nuevoId ?? (() => crypto.randomUUID());

	const porTicker = new Map<string, OperacionCSV[]>();
	for (const op of ordenarOperaciones(operaciones)) {
		const ticker = tickerDe(op);
		if (!ticker) continue;
		const lista = porTicker.get(ticker) ?? [];
		lista.push(op);
		porTicker.set(ticker, lista);
	}

	const traspasosPrevios = new Map<string, string>();

	const planes = posiciones.map(({ ticker, shares, avgCost }): PlanDeActivo => {
		const suyas = porTicker.get(ticker) ?? [];
		const previas = libro.filter((t) => t.ticker === ticker);
		const hay = opciones.actual?.(ticker) ?? null;
		const antes = hay?.shares ?? null;

		/**
		 * Sin libro posible. ⚠️ **Una instantánea que cuadra con el libro no lo toca**: apagarlo
		 * por haber subido el listado de posiciones tiraba el cálculo fiscal y la historia para
		 * escribir el mismo número que ya había.
		 */
		const sinLibro = (motivo: MotivoSinLibro): PlanDeActivo => {
			const llevaLibro = hay?.useLedger === true;
			const cuadra = hay !== null && Math.abs(hay.shares - shares) <= toleranciaDe(shares);
			return {
				ticker,
				shares,
				avgCost,
				operaciones: [],
				conLibro: false,
				motivo,
				antes,
				accion: shares <= 0 || (llevaLibro && cuadra) ? 'nada' : 'instantanea',
				apagaLibro: shares > 0 && llevaLibro && !cuadra,
				dudosa: motivo === 'historial-incompleto' && (antes ?? 0) > 0
			};
		};

		if (suyas.length === 0) return sinLibro('sin-operaciones');

		/**
		 * ⚠️ Sólo la divisa base, y no es una limitación cosmética: el libro guarda un
		 * `fxRate` por operación y lo usa para el coste en euros. El CSV no trae el cambio
		 * **del día de cada compra**, así que escribir `fxRate: 1` en un activo en dólares
		 * no deja el coste «aproximado»: lo deja mal por lo que se haya movido el par desde
		 * entonces. Mejor instantánea correcta que libro inventado.
		 */
		if (suyas.some((op) => (op.currency || divisaBase) !== divisaBase)) return sinLibro('divisa-no-base');

		// Sin un solo precio, el libro afirmaría que todo costó cero y que todo es plusvalía.
		const entradas = suyas.filter((op) => !esSalida(op));
		if (entradas.length > 0 && entradas.every((op) => !(op.price > 0))) return sinLibro('sin-coste');

		const delFichero = suyas.map((op) =>
			alLibro(op, ticker, divisaBase, herenciaDe(op, operaciones, costes), nuevoId)
		);
		const { operaciones: enteras, traspasosPrevios: ids, ...fusion } = fusionarConLibro(previas, delFichero);
		if (faltaHistorial(enteras)) return sinLibro('historial-incompleto');

		// El fichero contra sí mismo, si se basta solo: su neto tiene que ser su posición.
		if (!faltaHistorial(delFichero)) {
			const neto = suyas.reduce((total, op) => total + (esSalida(op) ? -op.shares : op.shares), 0);
			if (Math.abs(neto - shares) > toleranciaDe(Math.max(shares, ...suyas.map((op) => op.shares)))) {
				return sinLibro('descuadre');
			}
		}

		for (const [nuevo, previo] of ids) traspasosPrevios.set(nuevo, previo);
		const queda = calculateLedgerHoldings(enteras, [], enteras[enteras.length - 1].date)[ticker];
		return {
			ticker,
			shares: queda.shares,
			avgCost: queda.avgCost,
			operaciones: enteras,
			conLibro: true,
			desde: enteras[0].date,
			antes,
			accion: 'libro',
			apagaLibro: false,
			dudosa: false,
			fusion
		};
	});

	// Las dos patas de un traspaso ya apuntado conservan su identificador, y si una es nueva lo toma.
	for (const plan of planes) {
		plan.operaciones = plan.operaciones.map((t) => {
			const previo = t.transferId && traspasosPrevios.get(t.transferId);
			return previo ? { ...t, transferId: previo } : t;
		});
	}
	return planes;
}

/**
 * Junta las posiciones que resuelven al mismo ticker.
 *
 * Dos clases de un fondo, o el ISIN viejo y el nuevo de un split, acaban siendo el mismo activo en
 * Yahoo. Escribirlas una detrás de otra se pisaba: sobrevivía la última y el contador decía dos.
 */
export function consolidarPorTicker(
	posiciones: ParsedPosition[],
	tickerDe: (pos: ParsedPosition) => string | null
): { ticker: string; posicion: ParsedPosition; shares: number; avgCost: number }[] {
	const porTicker = new Map<string, { posicion: ParsedPosition; shares: number; coste: number }>();
	for (const posicion of posiciones) {
		const ticker = tickerDe(posicion);
		if (!ticker) continue;
		const previa = porTicker.get(ticker);
		if (previa) {
			previa.shares += posicion.shares;
			previa.coste += posicion.shares * posicion.avgCost;
		} else {
			porTicker.set(ticker, { posicion, shares: posicion.shares, coste: posicion.shares * posicion.avgCost });
		}
	}
	return [...porTicker].map(([ticker, { posicion, shares, coste }]) => ({
		ticker,
		posicion,
		shares,
		avgCost: shares > 0 ? coste / shares : 0
	}));
}

/**
 * Las operaciones del fichero que el libro ya tiene apuntadas como salida, por su índice.
 *
 * Para el paso de dirección: quien ya dijo una vez que aquello fue un reembolso no tiene que
 * volver a decirlo cada vez que sube el extracto, y si se le olvidara se le desharía.
 */
export function salidasYaApuntadas(
	operaciones: OperacionCSV[],
	tickerDe: (op: OperacionCSV) => string | null,
	libro: TransaccionCartera[]
): Set<number> {
	const salidas = libro.filter((t) => t.type === 'sell' || esSalidaDeTraspaso(t.type));
	const indices = new Set<number>();
	for (const [idx, op] of operaciones.entries()) {
		const ticker = tickerDe(op);
		if (!ticker || !op.directionAssumed) continue;
		const suya = alLibro(op, ticker, 'EUR', null, () => '');
		const donde = salidas.findIndex((t) => t.ticker === ticker && mismaLinea(t, suya));
		if (donde === -1) continue;
		indices.add(idx);
		salidas.splice(donde, 1);
	}
	return indices;
}
