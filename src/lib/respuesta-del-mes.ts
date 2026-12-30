import { isWithinBand, TOLERANCE_BAND_PP } from './composition';
import type { TaxAwareRebalanceResult, TransferMove } from './traspaso';
import type { Asset, PortfolioPosition, RebalanceResult } from './types';

/**
 * **La respuesta del mes: una sola frase con lo que toca hacer.**
 *
 * La app calculaba dos respuestas —cómo repartir la aportación y qué traspasar— en dos paneles
 * plegados, y elegir entre ellas quedaba para el usuario. Esto no recalcula nada: lee los dos
 * motores y decide cuál se dice arriba. Los importes salen de ellos tal cual, así que la frase no
 * puede llevar la contraria al detalle que hay debajo.
 *
 * ⚠️ **Lo que falta se dice antes que lo que toca.** Con un activo sin precio, sin participaciones o
 * sin objetivos, cualquier cifra sería inventada, y una respuesta inventada arriba del todo hace más
 * daño que en un panel plegado.
 */
export type RespuestaDelMes =
	| { tipo: 'sin-activos' }
	| { tipo: 'sin-participaciones' }
	| { tipo: 'sin-precios' }
	| { tipo: 'falta-precio'; activos: Asset[] }
	| { tipo: 'sin-objetivos' }
	/** `suma` de los objetivos del núcleo, en tanto por uno. */
	| { tipo: 'objetivos-no-suman'; suma: number }
	/** Todo lo que se puede mover sin tributar. En euros. */
	| { tipo: 'traspasa'; movimientos: TransferMove[]; importe: number; peor: Desviacion }
	/** En la divisa en la que se mira la cartera. `meses` hasta cuadrarla; `null` si no llega. */
	| {
			tipo: 'aporta';
			compras: { asset: Asset; importe: number }[];
			importe: number;
			enBanda: boolean;
			meses: number | null;
	  }
	/** Ya se ha apuntado lo de este mes. En euros. */
	| { tipo: 'hecho'; aportado: number; enBanda: boolean; meses: number | null }
	/** `impuesto` es `null` cuando no se sabe: un 0 € ahí sería una afirmación falsa. */
	| { tipo: 'vende'; importe: number; impuesto: number | null; peor: Desviacion }
	| { tipo: 'fuera'; peor: Desviacion }
	| { tipo: 'en-su-sitio'; peor: Desviacion };

/**
 * Si hay una respuesta con sus cuentas debajo, o todavía falta algo por poner. Es también cuándo el
 * tutorial tiene algo que explicar.
 */
export const hayCuentas = (r: RespuestaDelMes): boolean =>
	!['sin-activos', 'sin-participaciones', 'sin-precios', 'falta-precio', 'sin-objetivos'].includes(r.tipo);

export interface Desviacion {
	asset: Asset;
	/** Puntos porcentuales, con signo: positivo es que pesa de más. */
	pp: number;
}

export interface DatosDelMes {
	/** Las tres carteras, cada una con sus posiciones. El núcleo es el que recibe la aportación. */
	nucleo: PortfolioPosition[];
	resto: PortfolioPosition[];
	hayPrecios: boolean;
	aportacion: RebalanceResult | null;
	plan: TaxAwareRebalanceResult;
	/** Euros apuntados como compra en lo que va de mes. */
	aportadoEsteMes: number;
}

/** Los decimales de unos pesos que suman 100 dejan 0,9999 o 1,0001. */
const HOLGURA_SUMA = 0.001;
/** Una compra de céntimos no es una instrucción. */
const COMPRA_MINIMA = 1;
/** El valor liquidativo baila entre la orden y el apunte: 495 € de 500 € es haber aportado. */
const PARTE_QUE_CUENTA_COMO_HECHO = 0.9;

/** En puntos: por debajo, la diferencia es ruido de coma flotante. */
const EMPATE = 1e-6;

const conObjetivo = (p: PortfolioPosition) => p.asset.targetWeight > 0;

/**
 * La que más se ha separado de su objetivo. Solo recibe posiciones que tienen uno.
 *
 * Con dos fondos, lo que le sobra a uno le falta al otro y empatan siempre: gana el que pesa de más.
 * Sin decidirlo, lo decidía el último decimal y la frase podía cambiar de fondo en cada sondeo.
 */
function peorDesviacion(posiciones: PortfolioPosition[]): Desviacion | null {
	let peor: Desviacion | null = null;
	for (const p of posiciones) {
		const pp = p.deviation * 100;
		const ventaja = peor ? Math.abs(pp) - Math.abs(peor.pp) : Infinity;
		if (ventaja > EMPATE || (ventaja > -EMPATE && pp > 0)) peor = { asset: p.asset, pp };
	}
	return peor;
}

export function respuestaDelMes(datos: DatosDelMes): RespuestaDelMes {
	const { nucleo, resto, hayPrecios, aportacion, plan, aportadoEsteMes } = datos;
	const todas = [...nucleo, ...resto];

	if (todas.length === 0) return { tipo: 'sin-activos' };
	if (!todas.some((p) => p.holdings > 0)) return { tipo: 'sin-participaciones' };
	if (!hayPrecios) return { tipo: 'sin-precios' };

	const medidas = todas.filter(conObjetivo);
	const peor = peorDesviacion(medidas);
	if (!peor) return { tipo: 'sin-objetivos' };

	// Sin precio no pesa nada, así que su desviación —y la de todos los demás— sería falsa. Uno que
	// aún no se tiene tampoco sirve: habría que comprarlo sin saber a cuánto.
	const sinPrecio = medidas.filter((p) => p.priceMissing || !(p.unitPrice > 0));
	if (sinPrecio.length > 0) return { tipo: 'falta-precio', activos: sinPrecio.map((p) => p.asset) };

	const suma = nucleo.reduce((s, p) => s + p.asset.targetWeight, 0);
	if (suma > 0 && Math.abs(suma - 1) > HOLGURA_SUMA) return { tipo: 'objetivos-no-suman', suma };

	const enBanda = isWithinBand(peor.pp, TOLERANCE_BAND_PP);
	const meses = plan.monthsToConvergeByContribution;

	const gratis = plan.plans.flatMap((p) => p.moves).filter((m) => m.taxFree);
	if (!enBanda && gratis.length > 0) {
		return { tipo: 'traspasa', movimientos: gratis, importe: plan.taxFreeAmount, peor };
	}

	if (plan.contributionUsed > 0 && aportadoEsteMes >= plan.contributionUsed * PARTE_QUE_CUENTA_COMO_HECHO) {
		return { tipo: 'hecho', aportado: aportadoEsteMes, enBanda, meses };
	}

	const compras = (aportacion?.allocations ?? [])
		.filter((a) => a.amountToInvest >= COMPRA_MINIMA)
		.map((a) => ({ asset: a.asset, importe: a.amountToInvest }))
		.sort((a, b) => b.importe - a.importe);
	if (compras.length > 0) {
		return {
			tipo: 'aporta',
			compras,
			importe: compras.reduce((s, c) => s + c.importe, 0),
			enBanda,
			meses
		};
	}

	if (enBanda) return { tipo: 'en-su-sitio', peor };
	if (plan.taxableAmount > 0) {
		return {
			tipo: 'vende',
			importe: plan.taxableAmount,
			impuesto: plan.taxIsIncomplete ? null : plan.totalEstimatedTax,
			peor
		};
	}
	return { tipo: 'fuera', peor };
}
