import { buildFifoLots, simulateSale } from '$lib/fiscal';
import type { Transaction as TransaccionCartera } from '$lib/types';
import type { Transaction as OperacionCSV } from './types';
import { claveDeGrupo, esSalida, importeDe, ordenarOperaciones } from './orden';

export { claveDeGrupo };

/**
 * Qué hacer cuando el fichero **no dice** si cada orden entra o sale.
 *
 * ## El problema, medido
 *
 * El export de **Órdenes** de MyInvestor tiene exactamente estas columnas:
 *
 *     Fecha de la orden;ISIN;Importe estimado;Nº de participaciones;Estado
 *
 * No hay columna de tipo y todas las cifras van en positivo, así que **un reembolso
 * y una suscripción son la misma fila**. El parser no puede hacer más que suponer
 * compra — y lo hacía en silencio, con `warnings: []` y `skippedRows: 0`.
 *
 * El daño no es «falta una resta», es el doble: una salida de 58,54 participaciones
 * apuntada como compra deja **117,08 de más**. Medido contra un fichero real de 14
 * órdenes con un traspaso dentro, el fondo quedaba en 1.141,23 participaciones y
 * 12.644,48 € cuando el banco decía 1.024,15 y 11.287,11 €.
 *
 * ## Por qué esto no adivina nada por su cuenta
 *
 * ⚠️ **Nada de lo que hay aquí se aplica solo.** `sugerirTraspasos()` propone y
 * devuelve parejas; quien las confirma es el usuario en la interfaz. La razón está
 * escrita en `CLAUDE.md` y es la que gobierna todo este subsistema: *un importador
 * que se equivoca en una cantidad, una fecha o un signo no levanta ningún error* —
 * se convierte en una plusvalía inventada vía `ledger.ts` y `fiscal.ts`. Una pareja
 * falsa (dos aportaciones a dos fondos la misma semana por importes parecidos) es
 * justo esa forma de fallo, así que el valor por defecto sigue siendo el de siempre,
 * compra, y lo que cambia es que ahora **se ve**.
 *
 * ## Por qué vive fuera del componente
 *
 * El criterio de siempre aquí: decide cifras de dinero. Es el mismo motivo por el
 * que salieron `weights.ts` del panel de gestión, `ledger.ts` del store y
 * `traspaso-libro.ts` del modal del libro. No toca el store ni lee el reloj.
 */

/**
 * Cuántos días puede haber entre las dos patas de un traspaso.
 *
 * No es un número redondo por gusto: en un traspaso español el reembolso en origen y
 * la suscripción en destino los fija la gestora **días después** de la orden, y entre
 * gestoras distintas la liquidación se va a una semana larga. Diez días cubre el caso
 * normal sin llegar a emparejar dos aportaciones mensuales seguidas.
 */
export const VENTANA_TRASPASO_DIAS = 10;

/**
 * Cuánto pueden separarse los dos importes, en tanto por uno.
 *
 * Lo que sale y lo que entra **no coinciden**: entre las dos fechas se mueve el valor
 * liquidativo. En el fichero real medido la diferencia era del 0,8 % (715,07 € salen,
 * 709,38 € entran) sobre cinco días. Un 5 % deja sitio a un mercado movido sin
 * emparejar dos importes que no tienen nada que ver.
 */
export const TOLERANCIA_IMPORTE = 0.05;

/**
 * Lo mismo cuando el fichero ya dice que son traspasos. Más ancha, porque aquí no hay riesgo de
 * confundir dos aportaciones: solo falta saber qué salida va con qué entrada.
 */
export const VENTANA_DECLARADA_DIAS = 21;

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** ¿Queda alguna operación cuya dirección haya tenido que suponer el parser? */
export function hayDireccionSupuesta(ops: OperacionCSV[]): boolean {
	return ops.some((op) => op.directionAssumed);
}

/** Dos operaciones que parecen las dos patas de un mismo traspaso. */
export interface ParejaSugerida {
	/** Índice en el array de operaciones de la pata que sale. */
	salida: number;
	/** Índice de la pata que entra. */
	entrada: number;
	/** Días entre las dos. */
	dias: number;
	/** Importe que entra menos importe que sale, en divisa del fichero. */
	diferencia: number;
}

/** Lo que el usuario ha decidido en el paso de dirección. */
export interface DecisionDeDireccion {
	/** Índices que el usuario ha marcado como salida (reembolso o venta). */
	salidas?: Set<number>;
	/** Parejas de traspaso confirmadas. */
	traspasos?: ParejaSugerida[];
}

/**
 * Cuántas participaciones tiene el grupo de `op` justo **antes** de ella.
 *
 * Sirve de guarda: proponer como salida una orden que se lleva más de lo que hay es
 * proponer una posición negativa, y eso no se ve en pantalla como un error — se ve
 * como una cartera.
 */
function participacionesAntesDe(ops: OperacionCSV[], indice: number): number {
	const clave = claveDeGrupo(ops[indice]);
	const cuando = ops[indice].date.getTime();
	let acumuladas = 0;
	for (const [i, op] of ops.entries()) {
		if (i === indice || claveDeGrupo(op) !== clave) continue;
		if (op.date.getTime() > cuando) continue;
		acumuladas += esSalida(op) ? -op.shares : op.shares;
	}
	return acumuladas;
}

/**
 * Parejas de operaciones que parecen un traspaso, ordenadas de más a menos plausible.
 *
 * Solo mira operaciones cuya dirección se ha **supuesto**: si el fichero dice
 * «Reembolso», se le cree y no hay nada que proponer. Y solo propone — ver la nota de
 * cabecera del módulo.
 *
 * ⚠️ **La pata que sale es siempre la más antigua, y las de la misma fecha no se
 * proponen.** En un traspaso se ordena en el origen y el destino suscribe después, así
 * que la fecha desempata. Con las dos en el mismo día no hay nada que desempate —ni la
 * fecha ni el importe dicen cuál es cuál— y adivinar ahí es exactamente lo que este
 * módulo no hace. El usuario siempre puede marcarlas a mano.
 */
export function sugerirTraspasos(
	ops: OperacionCSV[],
	opciones: {
		/**
		 * ⚠️ **Si el activo es un fondo traspasable, y no es opcional a propósito.**
		 *
		 * Solo **fondo → fondo** difiere el impuesto (art. 94). Un fondo que se reembolsa
		 * para comprar un ETF es un reembolso y **tributa**, aunque el origen sea un
		 * fondo — es la regla que `classifyMove()` lleva escrita y que este repo ya
		 * documenta. Proponer ahí un traspaso sería proponer un diferimiento que no
		 * existe: se escribiría `carriedCostBase`, la plusvalía realizada desaparecería
		 * del panel de IRPF y el usuario declararía de menos.
		 *
		 * Lo comprobó el arnés de navegador antes de que esto existiera: con dos ISIN
		 * cualesquiera el par propuesto tenía un **ETF** de destino y la pantalla ofrecía
		 * traspasarlo igual.
		 *
		 * Es obligatorio y no tiene valor por defecto porque el defecto seguro sería
		 * «todo es un fondo», que es justo el agujero silencioso. Quien no sepa el tipo
		 * debe devolver `false` y no proponer nada.
		 */
		esTraspasable: (op: OperacionCSV) => boolean;
		ventanaDias?: number;
		tolerancia?: number;
	}
): ParejaSugerida[] {
	const { esTraspasable } = opciones;
	const ventana = opciones.ventanaDias ?? VENTANA_TRASPASO_DIAS;
	const tolerancia = opciones.tolerancia ?? TOLERANCIA_IMPORTE;

	const candidatas: (ParejaSugerida & { desviacion: number })[] = [];

	for (const [i, a] of ops.entries()) {
		if (!a.directionAssumed || !esTraspasable(a)) continue;
		for (const [j, b] of ops.entries()) {
			if (j <= i || !b.directionAssumed || !esTraspasable(b)) continue;
			if (claveDeGrupo(a) === claveDeGrupo(b)) continue;

			const ta = a.date.getTime();
			const tb = b.date.getTime();
			if (ta === tb) continue;

			const dias = Math.abs(tb - ta) / MS_POR_DIA;
			if (dias > ventana) continue;

			const importeA = importeDe(a);
			const importeB = importeDe(b);
			const mayor = Math.max(importeA, importeB);
			if (!(mayor > 0)) continue;

			const desviacion = Math.abs(importeB - importeA) / mayor;
			if (desviacion > tolerancia) continue;

			const salida = ta < tb ? i : j;
			const entrada = ta < tb ? j : i;

			// La guarda: el origen tiene que tener de dónde sacarlas.
			if (participacionesAntesDe(ops, salida) + 1e-9 < ops[salida].shares) continue;

			candidatas.push({
				salida,
				entrada,
				dias: Math.round(dias),
				diferencia: importeDe(ops[entrada]) - importeDe(ops[salida]),
				desviacion
			});
		}
	}

	/*
	 * Codicioso sobre la mejor puntuación: primero la pareja cuyos importes más se
	 * parecen, y a igualdad la más junta en el tiempo. Una operación no puede estar en
	 * dos parejas, porque no puede salir e irse dos veces.
	 */
	candidatas.sort((x, y) => x.desviacion - y.desviacion || x.dias - y.dias);

	const usadas = new Set<number>();
	const parejas: ParejaSugerida[] = [];
	for (const c of candidatas) {
		if (usadas.has(c.salida) || usadas.has(c.entrada)) continue;
		usadas.add(c.salida);
		usadas.add(c.entrada);
		parejas.push({ salida: c.salida, entrada: c.entrada, dias: c.dias, diferencia: c.diferencia });
	}

	return parejas;
}

/**
 * Aplica lo que el usuario ha decidido y devuelve las operaciones con su dirección
 * final. No muta la entrada.
 *
 * Los traspasos mandan sobre las salidas sueltas: si un índice está en una pareja
 * confirmada **y** marcado como salida, es traspaso. Marcar una salida es decir «esto
 * se fue»; la pareja dice además a dónde, que es estrictamente más información.
 */
export function aplicarDireccion(
	ops: OperacionCSV[],
	decision: DecisionDeDireccion,
	nuevoId: () => string = () => crypto.randomUUID()
): OperacionCSV[] {
	const salidas = decision.salidas ?? new Set<number>();
	const traspasos = decision.traspasos ?? [];

	const resultado = ops.map((op) => ({ ...op }));

	for (const idx of salidas) {
		if (resultado[idx]) resultado[idx].type = 'SELL';
	}

	for (const pareja of traspasos) {
		const salida = resultado[pareja.salida];
		const entrada = resultado[pareja.entrada];
		if (!salida || !entrada) continue;
		const transferId = nuevoId();
		salida.type = 'TRANSFER_OUT';
		salida.transferId = transferId;
		entrada.type = 'TRANSFER_IN';
		entrada.transferId = transferId;
	}

	return resultado;
}

/** En qué estado está el coste que viaja en un traspaso. Ver `traspaso-libro.ts`. */
export type EstadoCosteHeredado = 'completo' | 'parcial' | 'sin-libro';

export interface CosteHeredado {
	/**
	 * El valor de adquisición que se escribe como `carriedCostBase`, en divisa base.
	 *
	 * ⚠️ **`null` cuando no se sabe, y `parcial` cuenta como no saberlo.** Un coste
	 * calculado sobre lotes que no llegan es un coste *demasiado bajo*, y un coste
	 * demasiado bajo no se lee como incompleto: se lee como una plusvalía futura mayor
	 * de la que hay. Con `null` la entrada se comporta como antes de la 1.22.0, que es
	 * el fallback documentado y seguro.
	 *
	 * Aquí diverge a propósito de `traspaso-libro.ts`, que sí devuelve el coste parcial:
	 * allí el usuario está mirando un fondo cuyo libro conoce y puede completar, y
	 * aquí se están escribiendo carteras enteras de golpe desde un fichero cuyo alcance
	 * nadie ha comprobado. `costeParcial` guarda la cifra para poder enseñarla.
	 */
	coste: number | null;
	/** Fecha del lote más antiguo consumido: sin ella la ventana de recompra se reinicia. */
	fechaLote: number | null;
	estado: EstadoCosteHeredado;
	/** Lo que dicen los lotes que hay, aunque no basten. Para poder decirlo, no para escribirlo. */
	costeParcial: number | null;
}

/** Lo que una entrada de traspaso trae puesto: su valor de adquisición y su antigüedad. */
export interface HerenciaDeEntrada {
	coste: number;
	fechaLote: number | null;
}

/**
 * La parte del coste de un traspaso que le toca a **esta** entrada.
 *
 * Casi siempre es toda: una salida y una entrada. Pero una gestora puede partir un traspaso en
 * dos destinos, y entonces el valor de adquisición se reparte en proporción a lo que entró en
 * cada uno. Asignarlo entero a las dos entradas lo contaría dos veces y borraría plusvalía.
 *
 * `null` si no se sabe, que es distinto de cero: ver `CosteHeredado`.
 */
export function herenciaDe(
	entrada: OperacionCSV,
	ops: OperacionCSV[],
	costes: Map<string, CosteHeredado>
): HerenciaDeEntrada | null {
	if (entrada.type !== 'TRANSFER_IN' || !entrada.transferId) return null;
	const heredado = costes.get(entrada.transferId);
	if (!heredado || heredado.coste === null) return null;

	const total = ops
		.filter((op) => op.type === 'TRANSFER_IN' && op.transferId === entrada.transferId)
		.reduce((suma, op) => suma + importeDe(op), 0);
	const parte = total > 0 ? importeDe(entrada) / total : 1;
	return { coste: heredado.coste * parte, fechaLote: heredado.fechaLote };
}

/** Convierte una operación del importador al `Transaction` del libro, para poder usar FIFO. */
function comoTransaccionDeCartera(
	op: OperacionCSV,
	ticker: string,
	id: string,
	herencia: HerenciaDeEntrada | null
): TransaccionCartera {
	const tipo =
		op.type === 'SELL'
			? 'sell'
			: op.type === 'TRANSFER_OUT'
				? 'transfer_out'
				: op.type === 'TRANSFER_IN'
					? 'transfer_in'
					: 'buy';
	return {
		id,
		ticker,
		type: tipo,
		date: op.date.getTime(),
		shares: op.shares,
		price: op.price,
		currency: op.currency,
		fees: 0,
		/*
		 * El CSV no trae el cambio del día de cada operación. `ledger-import.ts` ya se
		 * niega a montar libro con divisa distinta de la base por ese motivo, así que
		 * aquí un 1 es correcto en todos los casos que llegan a escribirse.
		 */
		fxRate: 1,
		...(herencia ? { carriedCostBase: herencia.coste } : {}),
		...(herencia && herencia.fechaLote !== null ? { carriedLotDate: herencia.fechaLote } : {})
	};
}

/**
 * El coste de adquisición y la fecha que viajan en cada traspaso confirmado.
 *
 * ⚠️ **Reusa `buildFifoLots` y `simulateSale` de `fiscal.ts` en vez de reimplementar
 * FIFO.** El art. 37.2 obliga a consumir las participaciones más antiguas, y una regla
 * fiscal escrita dos veces diverge en algo peor que un color. Es la misma reutilización
 * que hace `traspaso-libro.ts`.
 *
 * Se calcula sobre las operaciones **anteriores a la salida**, no sobre el fichero
 * entero: los lotes que existen en ese momento son los únicos que se pueden consumir.
 * Y se agrupa por ISIN, no por ticker, para no depender de que la resolución contra
 * Yahoo haya funcionado.
 *
 * ⚠️ **Encadena.** El dinero que va de A a B y luego de B a C lleva hasta C el coste de A. Antes
 * la entrada en B se convertía sin su coste heredado, así que al salir de B viajaba lo suscrito
 * en B: la plusvalía de A desaparecía en el segundo salto, sin aviso.
 */
export function resolverCostesHeredados(ops: OperacionCSV[]): Map<string, CosteHeredado> {
	const resultado = new Map<string, CosteHeredado>();
	const enOrden = ordenarOperaciones(ops);
	const salidas = enOrden.flatMap((op) => (op.type === 'TRANSFER_OUT' && op.transferId ? [op.transferId] : []));

	// Por orden de salida: cuando se llega a B → C, lo que B heredó de A ya está resuelto.
	for (const transferId of new Set(salidas)) {
		let coste = 0;
		let fechaLote: number | null = null;
		let conLotes = false;
		let completo = true;

		for (const [posicion, op] of enOrden.entries()) {
			if (op.type !== 'TRANSFER_OUT' || op.transferId !== transferId) continue;

			const clave = claveDeGrupo(op);
			const previas = enOrden.slice(0, posicion).filter((o) => claveDeGrupo(o) === clave);
			const lotes = buildFifoLots(
				previas.map((o, i) =>
					comoTransaccionDeCartera(o, clave, `prev-${i}`, herenciaDe(o, enOrden, resultado))
				),
				clave
			);
			if (lotes.length === 0) {
				completo = false;
				continue;
			}

			const salida = simulateSale(lotes, op.shares, op.price);
			conLotes = true;
			if (salida.incomplete) completo = false;
			coste += salida.acquisitionCost;
			if (salida.oldestLotDate !== null) {
				fechaLote = fechaLote === null ? salida.oldestLotDate : Math.min(fechaLote, salida.oldestLotDate);
			}
		}

		resultado.set(transferId, {
			coste: conLotes && completo ? coste : null,
			fechaLote,
			estado: !conLotes ? 'sin-libro' : completo ? 'completo' : 'parcial',
			costeParcial: conLotes ? coste : null
		});
	}

	return resultado;
}

/**
 * Enlaza las dos patas de los traspasos que el fichero **sí** declara.
 *
 * Aquí la dirección no se adivina: el bróker ha escrito «traspaso salida» y «traspaso entrada».
 * Lo que falta es saber cuál va con cuál, y sin eso el coste de adquisición no viaja —la ficha del
 * destino declara plusvalía cero— ni se puede borrar un traspaso entero desde el libro.
 *
 * Primero una a una, por importe parecido. Lo que sobra se junta por tandas, porque una gestora
 * puede partir un traspaso en dos destinos, o servir dos salidas en tres entradas: si en unos días
 * salió lo mismo que entró, es el mismo dinero. Lo que no cuadra se queda suelto, que es un
 * traspaso sin coste heredado y no uno inventado.
 */
export function enlazarTraspasos(
	ops: OperacionCSV[],
	nuevoId: () => string = () => crypto.randomUUID()
): OperacionCSV[] {
	const resultado = ops.map((op) => ({ ...op }));
	const sueltas = (tipo: OperacionCSV['type']) =>
		resultado.filter((op) => op.type === tipo && !op.transferId);
	const parecidos = (a: number, b: number) =>
		Math.max(a, b) > 0 && Math.abs(a - b) / Math.max(a, b) <= TOLERANCIA_IMPORTE;
	const suma = (lista: OperacionCSV[]) => lista.reduce((t, op) => t + importeDe(op), 0);

	const parejas = sueltas('TRANSFER_OUT').flatMap((salida) =>
		sueltas('TRANSFER_IN')
			.filter((entrada) => claveDeGrupo(entrada) !== claveDeGrupo(salida))
			.map((entrada) => {
				const [sale, entra] = [importeDe(salida), importeDe(entrada)];
				const dias = (entrada.date.getTime() - salida.date.getTime()) / MS_POR_DIA;
				return { salida, entrada, dias, sale, entra };
			})
			.filter(({ dias, sale, entra }) => dias > -1 && dias <= VENTANA_DECLARADA_DIAS && parecidos(sale, entra))
			.map((p) => ({ ...p, desviacion: Math.abs(p.sale - p.entra) / Math.max(p.sale, p.entra) }))
	);
	parejas.sort((x, y) => x.desviacion - y.desviacion || x.dias - y.dias);
	for (const { salida, entrada } of parejas) {
		if (salida.transferId || entrada.transferId) continue;
		salida.transferId = entrada.transferId = nuevoId();
	}

	// Lo que queda, por tandas: patas seguidas sin un hueco mayor que la ventana.
	const resto = [...sueltas('TRANSFER_OUT'), ...sueltas('TRANSFER_IN')].sort(
		(a, b) => a.date.getTime() - b.date.getTime()
	);
	let tanda: OperacionCSV[] = [];
	const cerrarTanda = () => {
		const salen = tanda.filter((op) => op.type === 'TRANSFER_OUT');
		const entran = tanda.filter((op) => op.type === 'TRANSFER_IN');
		// Un fondo a los dos lados es una cadena (A→B→C), y juntarla mezclaría sus costes.
		const cadena = salen.some((s) => entran.some((e) => claveDeGrupo(e) === claveDeGrupo(s)));
		if (salen.length > 0 && entran.length > 0 && !cadena && parecidos(suma(salen), suma(entran))) {
			const transferId = nuevoId();
			for (const op of tanda) op.transferId = transferId;
		}
		tanda = [];
	};
	for (const op of resto) {
		const inicio = tanda[0]?.date.getTime();
		if (inicio !== undefined && op.date.getTime() - inicio > VENTANA_DECLARADA_DIAS * MS_POR_DIA) {
			cerrarTanda();
		}
		tanda.push(op);
	}
	cerrarTanda();

	return resultado;
}
