<script lang="ts">
	import Icono from './Icono.svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { LL, locale } from '$lib/i18n/i18n-svelte';
	import { importFromCSV, importWithMapping, generateCsvSignature, reduceTransactionsToPositions } from '$lib/importers';
	import type { ImportResult, ParsedPosition, MappingConfig, SkippedDetail } from '$lib/importers';
	import {
		consolidarPorTicker,
		planificarImportacion,
		resueltoDe,
		salidasYaApuntadas,
		tickerDe,
		type PlanDeActivo
	} from '$lib/importers/ledger-import';
	import { FicheroIlegible, leerFichero } from '$lib/importers/fichero';
	import { claveDeGrupo } from '$lib/importers/orden';
	import {
		hayDireccionSupuesta,
		sugerirTraspasos,
		aplicarDireccion,
		resolverCostesHeredados,
		type ParejaSugerida
	} from '$lib/importers/direccion';
	import { formatCurrency, formatNumber, formatShares } from '$lib/utils';
	import { ASSET_ICONS } from '$lib/constants';
	import { nextAssetColor } from '$lib/asset-colors';
	import { resolveInstrumentType, canBeTransferred } from '$lib/instrument-type';
	import type { Asset, AssetCategory, HoldingData, Transaction } from '$lib/types';
	import { resolveAssetIcon } from '$lib/asset-icon';
	import { onMount, onDestroy } from 'svelte';
	import { bloquearScroll, desbloquearScroll } from '$lib/modal-lock';
	import ColumnMapper from './ColumnMapper.svelte';

	interface Props {
		onClose: () => void;
		/** Se ha escrito en la cartera: quien esté detrás no debe deshacerlo al cancelar lo suyo. */
		onImported?: () => void;
	}
	let { onClose, onImported }: Props = $props();

	/**
	 * ⚠️ Quitaba el bloqueo **siempre**, y este modal solo se abre desde dentro de
	 * `ManageAssets`: al cerrarlo, la página de detrás volvía a moverse bajo el
	 * panel de gestión, que seguía abierto. Ver `modal-lock.ts`.
	 */
	onMount(() => bloquearScroll());
	onDestroy(() => desbloquearScroll());

	// --- State Machine ---
	type Step = 'upload' | 'mapping' | 'resolving' | 'direccion' | 'preview' | 'done';
	let step = $state<Step>('upload');
	let isDragging = $state(false);
	let rawFileContent = $state<string>('');
	let importResult = $state<ImportResult | null>(null);
	let resolvedMap = $state<Record<string, { ticker: string; name: string; type: string; exchange: string }>>({});
	let selectedPositions = $state<Set<string>>(new Set());
	let targetCategory = $state<AssetCategory>('stocks');
	let resolveError = $state<string | null>(null);
	/** El fichero del que no ha salido ni una posición, para enseñar por qué. */
	let sinPosiciones = $state<ImportResult | null>(null);
	/** Lo vendido o traspasado del todo entra por su historia, salvo que se diga lo contrario. */
	let incluirCerradas = $state(true);
	/** Lo que se ha hecho, para contarlo al terminar. */
	let hecho = $state<PlanDeActivo[]>([]);
	let activeSignature = $state<string>('');
	let savedMapping = $state<MappingConfig | undefined>(undefined);
	let showSkippedDetails = $state(false);
	const skippedDetails = $derived(importResult?.skippedDetails ?? []);

	/**
	 * ⚠️ **El paso de dirección, que existe porque hay exports donde una salida y una
	 * compra son literalmente la misma fila.** Ver `direccion.ts`: el de Órdenes de
	 * MyInvestor no trae columna de tipo, así que el parser tiene que suponer compra, y
	 * suponerlo en silencio dejaba el fondo con el **doble** de lo que salió sin un solo
	 * aviso. Solo aparece cuando hay algo que suponer.
	 */
	let salidasMarcadas = $state<Set<number>>(new Set());
	let traspasosConfirmados = $state<ParejaSugerida[]>([]);
	let traspasosSugeridos = $state<ParejaSugerida[]>([]);

	const operacionesCrudas = $derived(importResult?.transactions ?? []);

	/**
	 * Lo que se va a escribir, recalculado en cada clic.
	 *
	 * ⚠️ **La previsualización tiene que enseñar el mismo número que se escribe**, así
	 * que las posiciones del paso salen de la misma cadena que usa `confirmImport`:
	 * decidir → resolver el coste que viaja → agregar. Calcularlas por otro camino sería
	 * volver a tener dos aritméticas para la misma cifra.
	 */
	const operacionesDecididas = $derived(
		aplicarDireccion(operacionesCrudas, {
			salidas: salidasMarcadas,
			traspasos: traspasosConfirmados
		})
	);
	const costesHeredados = $derived(resolverCostesHeredados(operacionesDecididas));
	const recalculo = $derived(reduceTransactionsToPositions(operacionesDecididas));
	const posicionesRecalculadas = $derived(recalculo.positions);
	/**
	 * ⚠️ **Los avisos del agregador se enseñan aquí y no solo en la previsualización.**
	 *
	 * Marcar una salida de más deja el fondo a cero, y una posición a cero **desaparece
	 * del listado**: sin el aviso, el usuario ve un fondo esfumarse de «cómo queda cada
	 * fondo» y no tiene nada que mirar — que es exactamente el defecto por el que
	 * `reduceTransactionsToPositions` devuelve avisos. Aquí es más importante que en la
	 * previsualización, porque este es el paso donde el usuario puede deshacerlo.
	 */
	const avisosDelRecalculo = $derived(recalculo.warnings);

	/**
	 * Las operaciones en orden de extracto, conservando su índice original.
	 *
	 * El índice es la identidad en todo este paso —las decisiones se guardan por índice—
	 * así que ordenar sin llevárselo detrás desalinearía cada clic con su fila.
	 */
	const ordenCronologico = $derived(
		operacionesCrudas
			.map((op, idx) => ({ idx, op }))
			.sort((a, b) => a.op.date.getTime() - b.op.date.getTime())
	);

	/** Índice → la pareja confirmada en la que participa, para pintar la fila. */
	const parejaDe = $derived.by(() => {
		const mapa = new Map<number, ParejaSugerida>();
		for (const p of traspasosConfirmados) {
			mapa.set(p.salida, p);
			mapa.set(p.entrada, p);
		}
		return mapa;
	});

	const esSalida = (idx: number) =>
		operacionesDecididas[idx]?.type === 'SELL' || operacionesDecididas[idx]?.type === 'TRANSFER_OUT';

	function alternarDireccion(idx: number) {
		// Una fila dentro de un traspaso confirmado no se voltea suelta: se deshace la pareja.
		if (parejaDe.has(idx)) return;
		const s = new Set(salidasMarcadas);
		s.has(idx) ? s.delete(idx) : s.add(idx);
		salidasMarcadas = s;
		ui.hapticFeedback('light');
	}

	function confirmarTraspaso(pareja: ParejaSugerida) {
		traspasosConfirmados = [...traspasosConfirmados, pareja];
		ui.hapticFeedback('medium');
	}

	function deshacerTraspaso(pareja: ParejaSugerida) {
		traspasosConfirmados = traspasosConfirmados.filter(
			(p) => !(p.salida === pareja.salida && p.entrada === pareja.entrada)
		);
	}

	const estaConfirmada = (pareja: ParejaSugerida) =>
		traspasosConfirmados.some((p) => p.salida === pareja.salida && p.entrada === pareja.entrada);

	/** El nombre de una operación tal y como se puede enseñar: el resuelto si lo hay. */
	function nombreDeOperacion(idx: number): string {
		const op = operacionesCrudas[idx];
		if (!op) return '';
		return resueltoDe(resolvedMap, op)?.name || op.name || op.isin || '';
	}

	/**
	 * Día, mes y año con dos cifras el día y el mes.
	 *
	 * Sin `2-digit` sale «10/1/2026» junto a «15/3/2026»: en una columna de fechas que se
	 * lee de arriba abajo para localizar una operación, la anchura variable obliga a leer
	 * cada línea entera en vez de barrer.
	 */
	const fechaCorta = (d: Date) =>
		d.toLocaleDateString($locale === 'en' ? 'en-GB' : 'es-ES', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric'
		});

	/**
	 * Cierra el paso: lo decidido pasa a ser el resultado de la importación.
	 *
	 * Se rehace la selección entera porque las posiciones se han recalculado y sus
	 * índices no tienen por qué ser los de antes. `resolvedMap` sí sobrevive: va por
	 * ISIN, y los ISIN no cambian por marcar una salida.
	 */
	function cerrarPasoDeDireccion() {
		if (!importResult) return;
		importResult = {
			...importResult,
			positions: posicionesRecalculadas,
			cerradas: recalculo.cerradas,
			transactions: operacionesDecididas,
			// Los del parseo más los que hayan salido de lo decidido, sin duplicar.
			warnings: [...new Set([...importResult.warnings, ...avisosDelRecalculo])]
		};
		abrirVistaPrevia();
	}

	// --- File Handling ---
	function handleDragOver(e: DragEvent) { e.preventDefault(); isDragging = true; }
	function handleDragLeave() { isDragging = false; }

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;
		const file = e.dataTransfer?.files[0];
		if (file) processFile(file);
	}

	function handleFileInput(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		// Sin vaciarlo, volver a elegir el mismo fichero tras un error no hace nada.
		input.value = '';
		if (file) processFile(file);
	}

	async function processFile(file: File) {
		if (!file.name.match(/\.(csv|txt|tsv|xlsx?|html?)$/i)) {
			ui.addToast($LL.toasts.invalid_file_type(), 'error');
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			ui.addToast($LL.toasts.file_too_large(), 'error');
			return;
		}

		sinPosiciones = null;
		let result: ImportResult;
		try {
			rawFileContent = await leerFichero(await file.arrayBuffer());
			// Obtenemos los datos crudos para el mapeo o importación directa
			result = importFromCSV(rawFileContent);
		} catch (e) {
			const antiguo = e instanceof FicheroIlegible && e.motivo === 'xls-antiguo';
			ui.addToast(antiguo ? $LL.toasts.file_old_excel() : $LL.toasts.file_unreadable(), 'error');
			return;
		}
		importResult = result;

		if (result.broker.id !== 'generic' && result.broker.confidence >= 0.7) {
			// Bróker detectado correctamente, saltar el paso de mapeo
			ui.addToast($LL.toasts.broker_detected({ brokerName: result.broker.name }), 'success');
			startResolution(result);
			return;
		}

		// Bróker desconocido, requiere mapeo manual
		if (!result.rawHeaders?.length || !result.rawRows?.length) {
			ui.addToast($LL.toasts.file_unreadable(), 'error');
			return;
		}
		activeSignature = generateCsvSignature(result.rawHeaders, result.rawRows);
		try {
			const saved = localStorage.getItem('csv_mapping_' + activeSignature);
			savedMapping = saved ? JSON.parse(saved) : undefined;
			if (saved) ui.addToast($LL.toasts.mapping_loaded(), 'success');
		} catch {
			savedMapping = undefined;
		}
		step = 'mapping';
	}

	function handleManualMapping(mapping: MappingConfig) {
		if (activeSignature) {
			try {
				localStorage.setItem('csv_mapping_' + activeSignature, JSON.stringify(mapping));
			} catch {
				// Silencioso
			}
		}
		const result = importWithMapping(rawFileContent, mapping);
		importResult = result;
		startResolution(result);
	}

	function startResolution(result: ImportResult) {
		if (result.positions.length === 0 && !result.cerradas?.length) {
			// Con el motivo de cada fila a la vista: el aviso solo decía que no había nada.
			sinPosiciones = result;
			ui.addToast($LL.toasts.no_positions_found(), 'error');
			step = 'upload';
			return;
		}
		resolveISINs([...result.positions, ...(result.cerradas ?? [])]);
	}

	/** Los que admite `/api/resolve` en una petición: lo que pasa de ahí lo descarta sin decirlo. */
	const POR_PETICION = 30;

	// --- ISIN Resolution ---
	async function resolveISINs(positions: ParsedPosition[]) {
		step = 'resolving';
		resolveError = null;

		/*
		 * ⚠️ Lo que ya está en la cartera se reconoce por su ISIN y no se vuelve a buscar. Yahoo no
		 * contesta siempre lo mismo para un ISIN, y con otro ticker el mismo fondo entraba dos veces.
		 */
		const map: typeof resolvedMap = {};
		for (const a of todosLosActivos()) {
			if (a.isin) map[a.isin.toUpperCase()] = { ticker: a.ticker, name: a.name, type: '', exchange: '' };
		}

		const isins = [...new Set(positions.map((p) => p.isin).filter((isin) => isin && !map[isin]))];
		const tickers = [...new Set(positions.filter((p) => !p.isin && p.ticker).map((p) => p.ticker!))];

		try {
			for (let i = 0; i < Math.max(isins.length, tickers.length); i += POR_PETICION) {
				const res = await fetch('/api/resolve', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						isins: isins.slice(i, i + POR_PETICION),
						tickers: tickers.slice(i, i + POR_PETICION)
					})
				});
				if (!res.ok) throw new Error(`HTTP ${res.status}`);

				for (const r of (await res.json()).resolved || []) {
					if (!r.ticker) continue;
					map[r.query] = { ticker: r.ticker, name: r.name || r.ticker, type: r.type || '', exchange: r.exchange || '' };
				}
			}
		} catch (e) {
			// Se sigue con lo que haya: lo que falte se puede escribir a mano.
			resolveError = e instanceof Error ? e.message : $LL.common.error_generic();
		}
		resolvedMap = map;
		siguientePaso();
	}

	/**
	 * El paso de dirección se interpone **solo cuando hay algo que decidir**.
	 *
	 * Un fichero que dice el tipo de cada fila no tiene nada que preguntar, y meter una
	 * pantalla en medio del caso normal para cubrir el raro es cobrarle a todo el mundo
	 * el precio de un export concreto. Las sugerencias se calculan aquí, una vez, y no
	 * en un `$derived`: dependen de las operaciones crudas, que ya no cambian.
	 */
	function siguientePaso() {
		const ops = importResult?.transactions ?? [];
		if (!hayDireccionSupuesta(ops)) {
			abrirVistaPrevia();
			return;
		}
		traspasosSugeridos = sugerirTraspasos(ops, { esTraspasable });
		// Lo que ya se dijo una vez que salía no hay que volver a decirlo cada mes.
		salidasMarcadas = salidasYaApuntadas(ops, getResolvedTicker, portfolio.transactions);
		traspasosConfirmados = [];
		step = 'direccion';
	}

	/**
	 * ⚠️ **Solo un fondo se traspasa, y esto se pregunta con la regla que ya existe.**
	 *
	 * `canBeTransferred()` es `instrumentTypeOf(...) === 'fund'`, que es la misma
	 * condición que `classifyMove()` exige en el origen y en el destino: un fondo que se
	 * reembolsa para comprar un ETF **tributa** aunque el origen sea un fondo. Escribirla
	 * aquí otra vez sería una regla fiscal en dos sitios, que es peor que un color
	 * repetido.
	 *
	 * El tipo de Yahoo (`MUTUALFUND`) es la señal limpia y llega en `resolvedMap`; sin
	 * resolución se cae a `resolveInstrumentType`, que decide por ticker, nombre e ISIN —
	 * y ante la duda devuelve `other`, que aquí significa no proponer nada.
	 */
	function esTraspasable(op: { isin?: string; ticker?: string; name: string }): boolean {
		const resuelto = resueltoDe(resolvedMap, { ...op, isin: op.isin || '' });
		const enCartera = todosLosActivos().find((a) => a.ticker === resuelto?.ticker);
		if (enCartera) return canBeTransferred(enCartera);
		return canBeTransferred({
			ticker: resuelto?.ticker || op.ticker || '',
			name: resuelto?.name || op.name,
			isin: op.isin || '',
			instrumentType: resolveInstrumentType(
				resuelto?.ticker || op.ticker || '',
				resuelto?.name || op.name,
				resuelto?.type || '',
				op.isin || ''
			)
		} as Asset);
	}

	// --- Import Logic ---
	const todosLosActivos = () => [...portfolio.coreAssets, ...portfolio.satelliteAssets, ...portfolio.stockAssets];

	const cerradas = $derived(importResult?.cerradas ?? []);
	const clavesCerradas = $derived(new Set(cerradas.map(claveDeGrupo)));

	/**
	 * El ticker de una posición **y** el de sus operaciones, con la misma regla.
	 *
	 * Lo ya vendido entra aunque no haya cotización, con su ISIN por ticker: no hay que valorarlo
	 * hoy, y sus propias operaciones dicen a cuánto estaba.
	 */
	function getResolvedTicker(pos: { isin?: string; ticker?: string; name: string }): string | null {
		return (
			tickerDe(resolvedMap, pos) ?? (clavesCerradas.has(claveDeGrupo(pos)) ? pos.isin?.toUpperCase() || null : null)
		);
	}

	function getResolvedName(pos: ParsedPosition): string {
		return resueltoDe(resolvedMap, pos)?.name ?? pos.name;
	}

	/** Lo marcado, junto si dos líneas son el mismo activo. */
	const consolidadas = $derived(
		consolidarPorTicker(
			[
				...(importResult?.positions.filter((_, i) => selectedPositions.has(String(i))) ?? []),
				...(incluirCerradas ? cerradas : [])
			],
			getResolvedTicker
		)
	);

	/**
	 * Lo que se va a escribir, activo por activo, **decidido antes de enseñarlo**.
	 *
	 * La vista previa y la confirmación leen el mismo plan, así que «tienes 100 → quedarán 120» no
	 * puede decir una cosa y escribirse otra. Qué entra con libro, qué ya estaba y qué cambia lo
	 * decide `ledger-import.ts`.
	 */
	const plan = $derived(
		planificarImportacion({
			posiciones: consolidadas,
			operaciones: importResult?.transactions ?? [],
			tickerDe: getResolvedTicker,
			costesHeredados: resolverCostesHeredados(importResult?.transactions ?? []),
			libro: portfolio.transactions,
			actual: (ticker) => {
				if (!portfolio.hasAsset(ticker)) return null;
				const { shares = 0, useLedger = false } = portfolio.effectiveHoldings[ticker] ?? {};
				return { shares, useLedger };
			}
		})
	);
	const planPorTicker = $derived(new Map(plan.map((p) => [p.ticker, p])));

	/**
	 * Todo marcado, menos lo que dejaría la cartera peor de lo que está: un activo del que el
	 * fichero solo trae los últimos meses, o uno cuyo libro no cuadra con el fichero y habría que
	 * apagar. Se puede marcar a mano, con el motivo delante.
	 */
	function abrirVistaPrevia() {
		const posiciones = importResult?.positions ?? [];
		// Los fondos y ETF, a la cartera principal: es donde hay objetivos que rebalancear.
		const indexados = posiciones.filter((pos) => {
			const r = resueltoDe(resolvedMap, pos);
			return ['fund', 'etf'].includes(resolveInstrumentType(r?.ticker ?? '', r?.name ?? pos.name, r?.type, pos.isin));
		});
		targetCategory = indexados.length * 2 > posiciones.length ? 'core' : 'stocks';
		selectedPositions = new Set(posiciones.map((_, i) => String(i)));
		const malos = new Set(plan.filter((p) => p.dudosa || p.apagaLibro).map((p) => p.ticker));
		avisoPorTicker = new Map(
			plan
				.filter((p) => malos.has(p.ticker))
				.map((p) => [
					p.ticker,
					p.dudosa
						? $LL.import.row_doubtful({ now: formatShares(p.antes ?? 0) })
						: $LL.import.row_ledger_off({ now: formatShares(p.antes ?? 0), file: formatShares(p.shares) })
				])
		);
		selectedPositions = new Set(
			posiciones.flatMap((pos, i) => (malos.has(getResolvedTicker(pos) ?? '') ? [] : [String(i)]))
		);
		step = 'preview';
	}

	/** Por qué una fila sale sin marcar. */
	let avisoPorTicker = $state<Map<string, string>>(new Map());

	/** Qué le pasa a un activo que ya estaba en la cartera. */
	function cambioDe(p: PlanDeActivo | undefined): string | null {
		if (!p || p.antes === null) return null;
		const iguales = Math.abs(p.antes - p.shares) < 1e-6;
		const partes = [
			iguales
				? $LL.import.row_same({ shares: formatShares(p.antes) })
				: $LL.import.row_change({ now: formatShares(p.antes), after: formatShares(p.shares) })
		];
		if (p.fusion?.repetidas) partes.push($LL.import.row_duplicates({ count: p.fusion.repetidas }));
		if (p.fusion?.soloEnElLibro) partes.push($LL.import.row_kept({ count: p.fusion.soloEnElLibro }));
		return partes.join(' · ');
	}

	function togglePosition(idx: string) {
		const s = new Set(selectedPositions);
		s.has(idx) ? s.delete(idx) : s.add(idx);
		selectedPositions = s;
	}

	function toggleAll() {
		if (!importResult) return;
		if (selectedPositions.size === importResult.positions.length) {
			selectedPositions = new Set();
		} else {
			selectedPositions = new Set(importResult.positions.map((_, i) => String(i)));
		}
	}

	async function confirmImport() {
		if (!importResult) return;

		// --- Validation FIX 5 ---
		const weightsByCategory: Record<AssetCategory, number> = {
			core: portfolio.coreAssets.reduce((sum, a) => sum + (a.targetWeight || 0), 0),
			satellite: portfolio.satelliteAssets.reduce((sum, a) => sum + (a.targetWeight || 0), 0),
			stocks: portfolio.stockAssets.reduce((sum, a) => sum + (a.targetWeight || 0), 0)
		};

		// Calcular pesos de los nuevos activos (siempre entran con targetWeight 0 según lógica actual,
		// pero por seguridad validamos la categoría destino si la lógica cambiara)
		// En este caso, el usuario solo elige UNA categoría para TODOS los nuevos activos.
		let newAssetsWeight = 0;
		// (Actualmente el código asigna targetWeight: 0 a los nuevos, pero validamos por si acaso)
		
		if (weightsByCategory[targetCategory] > 1.0001) {
			const catNames = { core: $LL.manage.option_core_short(), satellite: $LL.manage.option_satellite_short(), stocks: $LL.manage.option_stocks_short() };
			ui.addToast($LL.toasts.category_weight_limit({ catName: catNames[targetCategory], weight: (weightsByCategory[targetCategory] * 100).toFixed(0) }), 'error');
			return;
		}
		// --- End Validation ---

		const porEscribir = plan.filter((p) => p.accion !== 'nada');
		const posicionDe = new Map(consolidadas.map((c) => [c.ticker, c.posicion]));
		const activos: Asset[] = [];
		const libros = new Map<string, Transaction[]>();
		const posiciones = new Map<string, HoldingData>();

		for (const p of porEscribir) {
			posiciones.set(p.ticker, { shares: p.shares, avgCost: p.avgCost, useLedger: p.conLibro });
			if (p.conLibro) libros.set(p.ticker, p.operaciones);
			if (portfolio.hasAsset(p.ticker)) continue;

			const pos = posicionDe.get(p.ticker)!;
			const name = getResolvedName(pos);
			/*
			 * ⚠️ El tipo de Yahoo llega en `resolved.type`, y este es el único sitio de la importación
			 * por el que puede pasar: guardado sin él, un fondo entraba como `other` para siempre y
			 * ningún plan de traspaso lo proponía. Si Yahoo no lo conoce pero el extracto dice que se
			 * traspasó, es un fondo: nada más se traspasa.
			 */
			const tipo =
				resueltoDe(resolvedMap, pos)?.type || (p.operaciones.some((t) => t.transferId) ? 'MUTUALFUND' : '');
			activos.push({
				ticker: p.ticker,
				name,
				isin: pos.isin || '',
				targetWeight: 0,
				color: nextAssetColor([...todosLosActivos(), ...activos]),
				icon: resolveAssetIcon(p.ticker, name, tipo),
				ter: 0,
				category: targetCategory,
				instrumentType: resolveInstrumentType(p.ticker, name, tipo, pos.isin || '')
			});
		}

		hecho = $state.snapshot(plan) as PlanDeActivo[];
		portfolio.aplicarImportacion({ activos, libros, posiciones });
		onImported?.();

		step = 'done';
		ui.hapticFeedback('heavy');

		// Refresh prices for new tickers
		await portfolio.fetchPrices();
	}

	function handleKeydown(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }

	const selectedCount = $derived(selectedPositions.size);
	/** Los que se van a escribir y valen algo; lo ya vendido se cuenta aparte. */
	const resolvableCount = $derived(plan.filter((p) => p.accion !== 'nada' && p.shares > 0).length);
	const cerradasUtiles = $derived(plan.filter((p) => p.accion !== 'nada' && !(p.shares > 0)).length);

	const contar = (cumple: (p: PlanDeActivo) => boolean) => hecho.filter(cumple).length;
	const sumar = (campo: 'nuevas' | 'repetidas') => hecho.reduce((n, p) => n + (p.fusion?.[campo] ?? 0), 0);
	const resumen = $derived({
		importados: contar((p) => p.accion !== 'nada' && p.shares > 0),
		cerradas: contar((p) => p.accion !== 'nada' && !(p.shares > 0)),
		alDia: contar((p) => p.accion === 'nada' && p.shares > 0),
		// Cuántos han entrado con libro de operaciones, y por qué no los que traían alguna.
		// `sin-operaciones` no se cuenta: ese fichero nunca prometió un historial.
		conLibro: contar((p) => p.conLibro),
		porDivisa: contar((p) => p.motivo === 'divisa-no-base'),
		porHistorial: contar((p) => p.motivo === 'historial-incompleto' || p.motivo === 'descuadre'),
		nuevas: sumar('nuevas'),
		repetidas: sumar('repetidas'),
		reimportado: hecho.some((p) => p.conLibro && p.antes !== null)
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="import-overlay" role="dialog" aria-modal="true" aria-label={$LL.import.title()}>
	<button class="import-backdrop" onclick={onClose} aria-label={$LL.common.close()}></button>
	<div class="import-panel" use:focusTrap>
		<!-- Header -->
		<div class="import-header">
			<div>
				<h2 class="import-title">{$LL.import.title()} <span class="beta-badge">Beta</span></h2>
				<p class="import-subtitle">
					{#if step === 'upload'}{$LL.import.subtitle_upload()}
					{:else if step === 'mapping'}{$LL.import.subtitle_mapping()}
					{:else if step === 'resolving'}{$LL.import.subtitle_resolving()}
					{:else if step === 'direccion'}{$LL.import.subtitle_direction()}
					{:else if step === 'preview'}{$LL.import.subtitle_preview()}
					{:else}{$LL.import.subtitle_done()}
					{/if}
				</p>
			</div>
			<button class="close-btn" onclick={onClose} aria-label={$LL.common.close()}>
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12" /></svg>
			</button>
		</div>

		<div class="import-body">
			<!-- STEP 1: Upload -->
			{#if step === 'upload'}
				<div class="upload-zone" class:dragging={isDragging}
					ondragover={handleDragOver} ondragleave={handleDragLeave} ondrop={handleDrop}
					role="button" tabindex="0">
					<div class="upload-icon"><Icono nombre="subir" /></div>
					<p class="upload-title">{$LL.import.upload_title()}</p>
					<p class="upload-hint">{$LL.import.upload_hint()}</p>
					<input type="file" accept=".csv,.tsv,.txt,.xls,.xlsx,.html,.htm" class="file-input" onchange={handleFileInput} />
				</div>
				{#if sinPosiciones}
					<div class="resolve-warning" role="alert">
						<p class="sin-pos-titulo"><Icono nombre="aviso" /> {$LL.import.empty_title({ broker: sinPosiciones.broker.name })}</p>
						{#each [...new Set((sinPosiciones.skippedDetails ?? []).map((d) => d.reason))].slice(0, 4) as motivo}
							<p class="sin-pos-motivo">· {motivo}</p>
						{/each}
					</div>
				{/if}
				<div class="broker-badges">
					<span class="broker-badge">CSV Universal ({$LL.import.subtitle_mapping()})</span>
				</div>

				<div class="import-guide">
					<h3 class="guide-title">{$LL.import.guide_title()}</h3>
					<p class="guide-text">{@html $LL.import.guide_text({ bold: `<strong>${$LL.import.guide_text_bold()}</strong>` })}</p>
					<ul class="guide-list">
						<li><strong>{$LL.import.guide_col_id()}</strong>{$LL.import.guide_col_id_desc()}</li>
						<li><strong>{$LL.import.guide_col_shares()}</strong>{$LL.import.guide_col_shares_desc()}</li>
						<li><strong>{$LL.import.guide_col_cost()}</strong>{$LL.import.guide_col_cost_desc()}</li>
					</ul>
					<p class="guide-note">{$LL.import.guide_note()}</p>
				</div>

				<p class="privacy-note">{$LL.import.privacy_note()}</p>

			<!-- STEP 2: Mapping -->
			{:else if step === 'mapping'}
				{#if importResult}
					<ColumnMapper 
						headers={importResult.rawHeaders || []} 
						rows={importResult.rawRows || []}
						onConfirm={handleManualMapping}
						onBack={() => step = 'upload'}
						initialMapping={savedMapping}
					/>
				{/if}

			<!-- STEP 3: Resolving -->
			{:else if step === 'resolving'}
				<div class="resolving-state">
					<div class="resolving-spinner"></div>
					<p>{$LL.import.resolving_count({ count: (importResult?.positions.length ?? 0) + cerradas.length })}</p>
					<p class="resolving-hint">{$LL.import.resolving_hint()}</p>
				</div>

			<!--
				STEP 3.5: Dirección.

				⚠️ Solo aparece cuando el fichero no puede decir si una orden entra o sale.
				Nada de aquí se aplica solo: lo que hace la pantalla es enseñar la
				suposición que el parser ya estaba haciendo en silencio, y darle al usuario
				la forma de corregirla **antes** de que se escriba nada. Ver `direccion.ts`.
			-->
			{:else if step === 'direccion'}
				<div class="dir-explica">
					<p class="dir-titulo"><Icono nombre="aviso" /> {$LL.import.dir_title()}</p>
					<p class="dir-texto">{$LL.import.dir_explain()}</p>
					<p class="dir-texto dir-doble">{$LL.import.dir_explain_double()}</p>
				</div>

				{#each traspasosSugeridos as pareja (`${pareja.salida}-${pareja.entrada}`)}
					{@const confirmada = estaConfirmada(pareja)}
					{@const idTraspaso = operacionesDecididas[pareja.entrada]?.transferId}
					{@const heredado = idTraspaso ? costesHeredados.get(idTraspaso) : undefined}
					{@const salida = operacionesCrudas[pareja.salida]}
					{@const entrada = operacionesCrudas[pareja.entrada]}
					<div class="dir-sugerencia" class:confirmada>
						<p class="dir-sug-titulo">{$LL.import.dir_suggest_title()}</p>
						<p class="dir-sug-detalle">
							{$LL.import.dir_suggest_detail({
								amountOut: formatCurrency(salida.shares * salida.price, salida.currency),
								from: nombreDeOperacion(pareja.salida),
								dateOut: fechaCorta(salida.date),
								amountIn: formatCurrency(entrada.shares * entrada.price, entrada.currency),
								to: nombreDeOperacion(pareja.entrada),
								days: pareja.dias
							})}
						</p>
						{#if confirmada}
							<!--
								Que el destino herede el coste cambia lo que la app enseña frente a
								lo que enseña el banco, así que se dice aquí y no en una nota al pie:
								la casilla «invertido» del banco es el importe suscrito, y esta es la
								que tributará.
							-->
							{#if heredado?.coste != null}
								<p class="dir-sug-coste">
									{$LL.import.dir_suggest_cost({
										to: nombreDeOperacion(pareja.entrada),
										cost: formatCurrency(heredado.coste, entrada.currency)
									})}
								</p>
							{:else}
								<p class="dir-sug-coste dir-sug-sin-coste">
									{$LL.import.dir_suggest_no_cost({ from: nombreDeOperacion(pareja.salida) })}
								</p>
							{/if}
							<button class="dir-sug-btn deshacer" onclick={() => deshacerTraspaso(pareja)}>
								✓ {$LL.import.dir_suggest_undo()}
							</button>
						{:else}
							<button class="dir-sug-btn" onclick={() => confirmarTraspaso(pareja)}>
								{$LL.import.dir_suggest_confirm()}
							</button>
						{/if}
					</div>
				{/each}

				<div class="dir-lista">
					{#each ordenCronologico as { idx, op } (idx)}
						{@const enPareja = parejaDe.has(idx)}
						{@const fuera = esSalida(idx)}
						<div class="dir-fila" class:es-salida={fuera}>
							<span class="dir-fecha">{fechaCorta(op.date)}</span>
							<span class="dir-nombre">{nombreDeOperacion(idx)}</span>
							<span class="dir-importe">{formatCurrency(op.shares * op.price, op.currency)}</span>
							{#if enPareja}
								<!--
									La flecha no es decoración: las dos patas de un traspaso son dos
									filas idénticas salvo por la dirección, y sin ella el rótulo
									«Traspaso» dice lo mismo en las dos. Misma convención que el
									interruptor de al lado, ↑ sale y ↓ entra.
								-->
								<span class="dir-badge">
									{fuera ? '↑' : '↓'} {$LL.import.dir_transfer_badge()}
								</span>
							{:else}
								<button
									class="dir-toggle"
									class:fuera
									onclick={() => alternarDireccion(idx)}
									aria-pressed={fuera}
								>
									{fuera ? `↑ ${$LL.import.dir_row_out()}` : `↓ ${$LL.import.dir_row_in()}`}
								</button>
							{/if}
						</div>
					{/each}
				</div>

				<!--
					La reconciliación en vivo: es exactamente el gesto con el que se descubrió
					el defecto —mirar la posición de la app al lado de la del banco— así que la
					pantalla lo pone delante en vez de esperar a que alguien lo haga por su
					cuenta después de importar.
				-->
				<div class="dir-resultado">
					<p class="dir-res-titulo">{$LL.import.dir_result_title()}</p>
					{#each avisosDelRecalculo as aviso}
						<p class="dir-res-aviso"><Icono nombre="aviso" /> {aviso}</p>
					{/each}
					{#each posicionesRecalculadas as pos (pos.isin || pos.name)}
						<div class="dir-res-fila">
							<span class="dir-res-nombre">{resolvedMap[pos.isin]?.name || pos.name}</span>
							<span class="dir-res-cifras">
								{$LL.import.dir_result_line({
									shares: formatShares(pos.shares),
									avgCost: formatCurrency(pos.avgCost, pos.currency)
								})}
							</span>
						</div>
					{/each}
					<p class="dir-res-pista">{$LL.import.dir_compare_hint()}</p>
				</div>

			<!-- STEP 3: Preview -->
			{:else if step === 'preview'}
				{#if importResult}
					<div class="preview-header-row">
						<div class="broker-detected">
							<span class="broker-name">{$LL.import.assets_identified()}</span>
						</div>
						<div class="category-picker">
							<label for="import-category">{$LL.import.add_to()}</label>
							<select id="import-category" bind:value={targetCategory}>
								<option value="core">{$LL.manage.title_core()}</option>
								<option value="satellite">{$LL.manage.title_satellite()}</option>
								<option value="stocks">{$LL.manage.title_stocks()}</option>
							</select>
						</div>
					</div>

					{#if resolveError}
						<div class="resolve-warning"><Icono nombre="aviso" /> {resolveError} — {$LL.import.warnings_resolve()}</div>
					{/if}

					{#if importResult.warnings.length > 0}
						{#each importResult.warnings as warning}
							<div class="resolve-warning"><Icono nombre="aviso" /> {warning}</div>
						{/each}
					{/if}

					{#if importResult.skippedRows > 0}
						<div class="import-summary-banner">
							ℹ️ {$LL.import.summary_banner({ positions: importResult.positions.length, skipped: importResult.skippedRows })}
							{#if skippedDetails.length > 0}
								<button class="skipped-toggle" onclick={() => showSkippedDetails = !showSkippedDetails}>
									{showSkippedDetails ? $LL.import.btn_hide_details() : $LL.import.btn_show_details()}
								</button>
							{/if}
						</div>
						{#if showSkippedDetails && skippedDetails.length > 0}
							<div class="skipped-panel">
								{#each skippedDetails.slice(0, 30) as detail}
									<div class="skipped-row">
										<span class="skipped-line">{$LL.import.skipped_line({ row: detail.rowNumber })}</span>
										<span class="skipped-preview">{detail.preview || '—'}</span>
										<span class="skipped-reason">{detail.reason}</span>
									</div>
								{/each}
								{#if skippedDetails.length > 30}
									<p class="skipped-more">{$LL.import.skipped_more({ count: skippedDetails.length - 30 })}</p>
								{/if}
							</div>
						{/if}
					{/if}

					<div class="select-all-row">
						<button class="select-all-btn" onclick={toggleAll}>
							{selectedPositions.size === importResult.positions.length ? '☑' : '☐'} {$LL.import.select_all()}
						</button>
						<span class="selected-count">{$LL.import.selected_count({ selected: selectedCount, total: importResult.positions.length })}</span>
					</div>

					<div class="positions-list">
						{#each importResult.positions as pos, idx (idx)}
							{@const ticker = getResolvedTicker(pos)}
							{@const isSelected = selectedPositions.has(String(idx))}
							{@const alreadyExists = ticker ? portfolio.hasAsset(ticker) : false}
							{@const aviso = ticker ? avisoPorTicker.get(ticker) : undefined}
							{@const cambio = isSelected && ticker ? cambioDe(planPorTicker.get(ticker)) : null}
							<div class="position-row-container">
								<button class="position-row" class:selected={isSelected} class:unresolved={!ticker}
									onclick={() => togglePosition(String(idx))}>
									<span class="pos-check">{isSelected ? '☑' : '☐'}</span>
									<div class="pos-info">
										<span class="pos-name">{getResolvedName(pos)}</span>
										<span class="pos-meta">
											{#if ticker}
												<span class="pos-ticker">{ticker}</span>
											{:else}
												<span class="pos-no-ticker">{$LL.import.not_found()}</span>
											{/if}
											{#if pos.isin}<span class="pos-isin">{pos.isin}</span>{/if}
											{#if alreadyExists}<span class="pos-exists">⟳ {$LL.import.update_badge()}</span>{/if}
										</span>
										{#if cambio}<span class="pos-cambio">{cambio}</span>{/if}
										{#if aviso}<span class="pos-aviso"><Icono nombre="aviso" /> {aviso}</span>{/if}
									</div>
									<div class="pos-numbers">
										<span class="pos-shares">{formatShares(pos.shares)}</span>
										<span class="pos-cost">{pos.avgCost > 0 ? `${formatNumber(pos.avgCost)} ${pos.currency}` : '—'}</span>
									</div>
								</button>
								{#if !ticker || isSelected}
									<div class="manual-ticker-edit">
										<input type="text" 
											placeholder={$LL.import.placeholder_ticker()}
											value={ticker || ''}
											onchange={(e) => {
												const val = (e.target as HTMLInputElement).value.toUpperCase().trim();
												if (val) {
													resolvedMap[pos.isin || pos.ticker || pos.name] = {
														ticker: val,
														name: getResolvedName(pos),
														// Sin tipo: lo decide el ticker. «EQUITY» convertía un fondo en acción.
														type: '',
														exchange: ''
													};
												}
											}}
										/>
									</div>
								{/if}
							</div>
						{/each}
					</div>

					{#if cerradas.length > 0}
						<label class="cerradas-caja">
							<input type="checkbox" bind:checked={incluirCerradas} />
							<span>
								<strong>{$LL.import.closed_title({ count: cerradas.length })}</strong>
								<span class="cerradas-nombres">{cerradas.map(getResolvedName).join(' · ')}</span>
								<span class="cerradas-porque">{$LL.import.closed_why()}</span>
							</span>
						</label>
					{/if}
				{/if}

			<!-- STEP 4: Done -->
			{:else if step === 'done'}
				<div class="done-state">
					<div class="done-icon"><Icono nombre="hecho" /></div>
					<p class="done-title">
						{resumen.importados > 0 || resumen.cerradas === 0
							? $LL.import.done_title({ count: resumen.importados })
							: $LL.import.done_closed({ count: resumen.cerradas })}
					</p>
					<!-- Que el libro se haya activado tiene que verse: cambia de dónde salen las
					     participaciones, enciende el panel fiscal y da historia al patrimonio. -->
					{#if resumen.reimportado}
						<p class="done-ledger">{$LL.import.done_merge({ count: resumen.nuevas })}</p>
					{/if}
					{#if resumen.repetidas > 0}
						<p class="done-ledger">{$LL.import.done_duplicates({ count: resumen.repetidas })}</p>
					{/if}
					{#if resumen.conLibro > 0}
						<p class="done-ledger">{$LL.import.done_ledger({ count: resumen.conLibro })}</p>
					{/if}
					{#if resumen.cerradas > 0 && resumen.importados > 0}
						<p class="done-ledger">{$LL.import.done_closed({ count: resumen.cerradas })}</p>
					{/if}
					{#if resumen.alDia > 0}
						<p class="done-ledger">{$LL.import.done_up_to_date({ count: resumen.alDia })}</p>
					{/if}
					{#if resumen.porDivisa > 0}
						<p class="done-ledger">{$LL.import.done_no_ledger_currency({ count: resumen.porDivisa })}</p>
					{/if}
					{#if resumen.porHistorial > 0}
						<p class="done-ledger">{$LL.import.done_no_ledger_history({ count: resumen.porHistorial })}</p>
					{/if}
					<p class="done-hint">{$LL.import.done_hint()}</p>
				</div>
			{/if}
		</div>

		<!-- Footer -->
		<div class="import-footer">
			{#if step === 'direccion'}
				<button class="btn-import" onclick={cerrarPasoDeDireccion}>
					{$LL.import.btn_continue()}
				</button>
			{:else if step === 'preview'}
				<button class="btn-import" onclick={confirmImport} disabled={resolvableCount + cerradasUtiles === 0}>
					<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
					{resolvableCount > 0
						? $LL.import.btn_import_assets({ count: resolvableCount })
						: $LL.import.btn_import_closed({ count: cerradasUtiles })}
				</button>
			{:else if step === 'done'}
				<button class="btn-import" onclick={onClose}>
					<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
					{$LL.common.close()}
				</button>
			{:else if step === 'upload'}
				<button class="btn-cancel" onclick={onClose}>{$LL.common.cancel()}</button>
			{/if}
		</div>
	</div>
</div>

<style>
	.import-overlay { position:fixed; inset:0; z-index:200; display:flex; align-items:flex-start; justify-content:center; padding-top:5vh; animation:fadeIn .15s ease; }
	@keyframes fadeIn { from{opacity:0} to{opacity:1} }
	.import-backdrop { position:fixed; inset:0; background: var(--bg-scrim); border:none; cursor:default; }
	.import-panel { position:relative; width:92%; max-width:620px; max-height:85vh; background: var(--bg-overlay); border:1px solid color-mix(in srgb, var(--text-primary) 12%, transparent); border-radius:var(--radio-l); overflow:hidden; display:flex; flex-direction:column; box-shadow:0 25px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.05) inset; animation:slideUp .2s cubic-bezier(.34,1.56,.64,1); }
	@keyframes slideUp { from{transform:translateY(20px) scale(.97);opacity:0} to{transform:translateY(0) scale(1);opacity:1} }
	.import-header { display:flex; align-items:center; justify-content:space-between; padding:1.25rem 1.5rem; border-bottom:1px solid color-mix(in srgb, var(--text-primary) 6%, transparent); }
	.import-title { font-size:var(--texto-l); font-weight:700; color:var(--text-primary); margin:0; display:flex; align-items:center; }
	.beta-badge { font-size: var(--text-micro); font-weight: 800; color: var(--accent-blue-ink); background: rgba(59, 130, 246, 0.12); padding: 0.15rem 0.45rem; border-radius: var(--radio-s); margin-left: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid rgba(59, 130, 246, 0.2); }
	.import-subtitle { font-size:var(--texto-xs); color:var(--text-muted); margin:0; }
	.close-btn { width:36px; height:36px; border-radius:var(--radio-m); border:1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); background:color-mix(in srgb, var(--text-primary) 4%, transparent); color:var(--text-muted); cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all .2s; }
	.close-btn:hover { background:color-mix(in srgb, var(--text-primary) 8%, transparent); color:var(--text-primary); }
	.import-body { flex:1; overflow-y:auto; padding:1.25rem 1.5rem; display:flex; flex-direction:column; gap:1rem; }
	/*
	 * ⚠️ **Sin esto el contenido se sale de su propia caja en móvil, y solo en móvil.**
	 * Esto es un flex en columna dentro de un panel con `max-height: 85vh`, así que
	 * sus hijos se encogen por defecto para caber. `.upload-zone` tiene el `overflow`
	 * visible, o sea que al encogerse no recorta ni desplaza: **derrama**. Medido a
	 * 390×844 antes del arreglo, la zona renderizaba 100 px de los 166 que pide y
	 * «Arrastra tu archivo CSV aquí» acababa 68 px **por debajo** del borde punteado,
	 * encima de la insignia y de la guía; a 360 px son 92 px, porque el título parte
	 * en dos líneas. En escritorio da 218 de 214 y cabe: por eso no se veía.
	 *
	 * La regla va sobre todos los hijos y no solo sobre la zona de subida porque el
	 * cuerpo cambia de contenido en cada paso —subir, mapear, resolver, hecho— y el
	 * siguiente que no quepa se derramaría igual sin que nada lo dijera. Lo que tiene
	 * que ceder es el `overflow-y: auto` de arriba, que para eso está.
	 */
	.import-body > * { flex-shrink:0; }
	.import-body::-webkit-scrollbar { width:6px; }
	.import-body::-webkit-scrollbar-thumb { background:color-mix(in srgb, var(--text-primary) 10%, transparent); border-radius:3px; }

	/* Upload Zone */
	.upload-zone { position:relative; padding:3rem 2rem; border:2px dashed rgba(59,130,246,.25); border-radius:var(--radio-l); text-align:center; cursor:pointer; transition:all .2s; background:rgba(59,130,246,.03); }
	.upload-zone:hover,.upload-zone.dragging { border-color:rgba(59,130,246,.5); background:rgba(59,130,246,.08); }
	.upload-icon { font-size:var(--titulo-l); color:var(--text-muted); margin-bottom:.75rem; }
	.upload-title { font-size:var(--texto-base); font-weight:700; color:var(--text-primary); margin:0 0 .25rem; }
	.upload-hint { font-size:var(--texto-s); color:var(--text-faint); margin:0; }
	.file-input { position:absolute; inset:0; opacity:0; cursor:pointer; }
	.broker-badges { display:flex; flex-wrap:wrap; gap:.4rem; justify-content:center; }
	.broker-badge { padding:.3rem .6rem; background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radio-m); font-size:var(--texto-xs); color:var(--text-muted); font-weight:600; }
	.privacy-note { text-align:center; font-size:var(--texto-xs); color:var(--accent-green-ink); margin:0; font-weight:600; }

	/* Guide Section */
	.import-guide { background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radio-l); padding: 1.25rem; margin: 0.5rem 0; }
	.guide-title { font-size: var(--texto-m); font-weight: 700; color: var(--text-primary); margin: 0 0 0.5rem; }
	.guide-text { font-size: var(--texto-s); color: var(--text-secondary); margin: 0 0 0.75rem; line-height: 1.4; }
	.guide-list { margin: 0 0 0.75rem; padding-left: 1.25rem; display: flex; flex-direction: column; gap: 0.35rem; }
	.guide-list li { font-size: var(--texto-xs); color: var(--text-muted); }
	.guide-list li strong { color: var(--text-secondary); }
	.guide-note { font-size: var(--texto-xs); color: var(--accent-blue-ink); margin: 0; font-weight: 600; }

	/* Skipped Rows Panel */
	.skipped-toggle { background: none; border: none; color: var(--accent-orange-ink); font-size: var(--texto-xs); font-weight: 700; cursor: pointer; padding: 0; margin-top: 0.35rem; display: block; }
	.skipped-toggle:hover { color: var(--accent-orange-ink); }
	.skipped-panel { background: var(--bg-card-hover); border: 1px solid color-mix(in srgb, var(--text-primary) 6%, transparent); border-radius: var(--radio-m); padding: 0.5rem; margin-top: 0.4rem; display: flex; flex-direction: column; gap: 0.2rem; max-height: 180px; overflow-y: auto; }
	.skipped-panel::-webkit-scrollbar { width: 4px; }
	.skipped-panel::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius: 2px; }
	.skipped-row { display: grid; grid-template-columns: 3.5rem 1fr auto; gap: 0.4rem; align-items: baseline; padding: 0.2rem 0.3rem; border-radius: var(--radio-s); }
	.skipped-row:hover { background: color-mix(in srgb, var(--text-primary) 3%, transparent); }
	.skipped-line { font-size: var(--text-micro); color: var(--text-faint); font-family: 'Monaco','Menlo',monospace; flex-shrink: 0; }
	.skipped-preview { font-size: var(--text-micro); color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.skipped-reason { font-size: var(--text-micro); color: var(--accent-orange-ink); font-style: italic; flex-shrink: 0; max-width: 130px; text-align: right; }
	.skipped-more { font-size: var(--text-micro); color: var(--text-faint); margin: 0.25rem 0 0; text-align: center; }

	/*
	 * Paso de dirección.
	 *
	 * Todo va por tokens, como el resto del fichero: un literal aquí solo funcionaría en
	 * un tema, y `npm run a11y:contrast` lo rechaza en la hoja y —desde el 16-ago— también
	 * en el `style=` del marcado.
	 */
	.dir-explica { background:rgba(251,191,36,.08); border:1px solid rgba(251,191,36,.15); border-radius:var(--radio-m); padding:.75rem .9rem; }
	.dir-titulo { margin:0 0 .35rem; font-size:var(--texto-s); font-weight:700; color:var(--accent-orange-ink); }
	.dir-texto { margin:0; font-size:var(--texto-xs); line-height:1.5; color:var(--text-secondary); }
	.dir-doble { margin-top:.4rem; font-weight:600; color:var(--text-primary); }

	.dir-sugerencia { background:var(--bg-card-hover); border:1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius:var(--radio-m); padding:.75rem .9rem; display:flex; flex-direction:column; gap:.4rem; }
	.dir-sugerencia.confirmada { border-color:rgba(16,185,129,.35); background:rgba(16,185,129,.06); }
	.dir-sug-titulo { margin:0; font-size:var(--texto-s); font-weight:700; color:var(--text-primary); }
	.dir-sug-detalle { margin:0; font-size:var(--texto-xs); line-height:1.5; color:var(--text-secondary); }
	.dir-sug-coste { margin:0; font-size:var(--texto-xs); line-height:1.5; color:var(--accent-green-ink); }
	.dir-sug-sin-coste { color:var(--accent-orange-ink); }
	.dir-sug-btn { align-self:flex-start; background:var(--accent-blue); color:var(--text-on-accent); border:none; border-radius:var(--radio-m); padding:.35rem .7rem; font-size:var(--texto-xs); font-weight:700; cursor:pointer; }
	.dir-sug-btn.deshacer { background:transparent; color:var(--accent-green-ink); border:1px solid rgba(16,185,129,.3); }

	.dir-lista { display:flex; flex-direction:column; gap:.15rem; max-height:220px; overflow-y:auto; }
	.dir-lista::-webkit-scrollbar { width:4px; }
	.dir-lista::-webkit-scrollbar-thumb { background:color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius:2px; }
	.dir-fila { display:grid; grid-template-columns:5rem 1fr auto auto; gap:.5rem; align-items:center; padding:.3rem .4rem; border-radius:var(--radio-m); }
	.dir-fila:hover { background:color-mix(in srgb, var(--text-primary) 3%, transparent); }
	.dir-fila.es-salida { background:rgba(251,191,36,.06); }
	.dir-fecha { font-size:var(--text-micro); color:var(--text-faint); font-family:'Monaco','Menlo',monospace; }
	.dir-nombre { font-size:var(--texto-xs); color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
	.dir-importe { font-size:var(--texto-xs); font-weight:600; color:var(--text-primary); }
	.dir-badge { font-size:var(--text-micro); font-weight:800; text-transform:uppercase; letter-spacing:.04em; color:var(--accent-green-ink); border:1px solid rgba(16,185,129,.3); border-radius:var(--radio-s); padding:.1rem .35rem; }
	/* 44 px de alto mínimo: es un objetivo táctil, y el barrido móvil mide por debajo de 40. */
	.dir-toggle { min-width:4.5rem; min-height:1.9rem; background:color-mix(in srgb, var(--text-primary) 4%, transparent); border:1px solid color-mix(in srgb, var(--text-primary) 10%, transparent); border-radius:var(--radio-m); color:var(--text-secondary); font-size:var(--texto-xs); font-weight:700; cursor:pointer; padding:.25rem .45rem; }
	.dir-toggle.fuera { background:rgba(251,191,36,.12); border-color:rgba(251,191,36,.3); color:var(--accent-orange-ink); }

	.dir-resultado { background:color-mix(in srgb, var(--text-primary) 3%, transparent); border:1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius:var(--radio-m); padding:.6rem .8rem; display:flex; flex-direction:column; gap:.25rem; }
	.dir-res-titulo { margin:0 0 .2rem; font-size:var(--texto-xs); font-weight:700; color:var(--text-primary); }
	.dir-res-fila { display:flex; justify-content:space-between; align-items:baseline; gap:.6rem; }
	.dir-res-nombre { font-size:var(--texto-xs); color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
	.dir-res-cifras { font-size:var(--texto-xs); font-weight:600; color:var(--text-primary); white-space:nowrap; }
	.dir-res-aviso { margin:0 0 .3rem; font-size:var(--texto-xs); line-height:1.45; color:var(--accent-orange-ink); }
	.dir-res-pista { margin:.35rem 0 0; font-size:var(--texto-xs); line-height:1.45; color:var(--text-muted); }

	/* Resolving */
	.resolving-state { text-align:center; padding:3rem 1rem; }
	.resolving-spinner { width:40px; height:40px; border:3px solid rgba(59,130,246,.15); border-top-color:var(--accent-blue); border-radius:50%; animation:spin .8s linear infinite; margin:0 auto 1rem; }
	@keyframes spin { to{transform:rotate(360deg)} }
	.resolving-state p { margin:0; color:var(--text-primary); font-weight:600; }
	.resolving-hint { font-size:var(--texto-s); color:var(--text-muted) !important; font-weight:400 !important; margin-top:.35rem !important; }

	/* Preview */
	.preview-header-row { display:flex; justify-content:space-between; align-items:center; gap:.75rem; flex-wrap:wrap; }
	.broker-detected { display:flex; align-items:center; gap:.4rem; font-size:var(--texto-s); font-weight:700; color:var(--text-primary); }
	.category-picker { display:flex; align-items:center; gap:.4rem; font-size:var(--texto-xs); color:var(--text-muted); }
	.category-picker select { background: var(--bg-card-hover); border:1px solid color-mix(in srgb, var(--text-primary) 10%, transparent); border-radius:var(--radio-m); color:var(--text-primary); padding:.3rem .5rem; font-size:var(--texto-xs); font-weight:600; outline:none; cursor:pointer; }
	.resolve-warning { font-size:var(--texto-xs); color:var(--accent-orange-ink); background:rgba(251,191,36,.08); border:1px solid rgba(251,191,36,.15); border-radius:var(--radio-m); padding:.5rem .75rem; }
	.import-summary-banner { font-size:var(--texto-xs); color:var(--text-secondary); background:color-mix(in srgb, var(--text-primary) 3%, transparent); border:1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius:var(--radio-m); padding:.5rem .75rem; line-height:1.4; }
	.select-all-row { display:flex; justify-content:space-between; align-items:center; }
	.select-all-btn { background:none; border:none; color:var(--text-secondary); font-size:var(--texto-s); font-weight:600; cursor:pointer; padding:.25rem 0; }
	.selected-count { font-size:var(--texto-xs); color:var(--text-faint); }

	/* Position rows */
	.positions-list { display:flex; flex-direction:column; gap:.3rem; max-height:40vh; overflow-y:auto; }
	.positions-list::-webkit-scrollbar { width:5px; }
	.positions-list::-webkit-scrollbar-thumb { background:color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius:3px; }
	.position-row { display:flex; align-items:center; gap:.6rem; width:100%; padding:.6rem .75rem; background: var(--bg-card-hover); border:1px solid color-mix(in srgb, var(--text-primary) 4%, transparent); border-radius:var(--radio-m); cursor:pointer; transition:all .15s; text-align:left; color:inherit; }
	.position-row:hover { background:rgba(59,130,246,.06); border-color:rgba(59,130,246,.12); }
	.position-row.selected { border-color:rgba(59,130,246,.25); background:rgba(59,130,246,.05); }
	.position-row.unresolved { opacity:.5; }
	.pos-check { font-size:var(--texto-base); flex-shrink:0; width:1.2rem; }
	.pos-info { flex:1; min-width:0; }
	.pos-name { display:block; font-size:var(--texto-s); font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
	.pos-meta { display:flex; align-items:center; gap:.35rem; font-size:var(--text-micro); color:var(--text-faint); margin-top:.1rem; flex-wrap:wrap; }
	.pos-ticker { font-family:'Monaco','Menlo',monospace; font-weight:600; color:var(--text-muted); }
	.pos-isin { font-family:'Monaco','Menlo',monospace; }
	.pos-no-ticker { color:var(--state-negative); font-weight:600; }
	.pos-exists { color:var(--accent-blue-ink); font-weight:600; padding:.05rem .3rem; background:rgba(59,130,246,.1); border-radius:var(--radio-s); }
	.pos-cambio, .pos-aviso { font-size:var(--texto-xs); line-height:1.4; white-space:normal; }
	.pos-cambio { color:var(--text-muted); }
	.pos-aviso { color:var(--accent-orange-ink); }
	.sin-pos-titulo { margin:0; font-weight:700; }
	.sin-pos-motivo { margin:.2rem 0 0; }
	.cerradas-caja { display:flex; gap:.6rem; align-items:flex-start; padding:.7rem .8rem; border-radius:var(--radio-m); background:var(--bg-card-hover); color:var(--text-secondary); font-size:var(--texto-xs); line-height:1.45; cursor:pointer; }
	.cerradas-caja input { margin-top:.15rem; accent-color:var(--accent-blue); }
	.cerradas-nombres, .cerradas-porque { display:block; }
	.cerradas-porque { color:var(--text-muted); }
	
	.manual-ticker-edit { padding: 0.5rem 0.75rem 0.75rem; background: var(--bg-card-hover); border-radius: 0 0 var(--radio-m) var(--radio-m); margin-top: -4px; border: 1px solid var(--border-subtle); border-top: none; }
	.manual-ticker-edit input { width: 100%; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radio-m); color: var(--text-primary); padding: 0.4rem 0.6rem; font-size: var(--texto-s); font-family: 'Monaco', monospace; outline: none; transition: all 0.2s; }
	.manual-ticker-edit input:focus { border-color: var(--accent-blue); background: rgba(59, 130, 246, 0.05); }

	.pos-numbers { text-align:right; flex-shrink:0; }
	.pos-shares { display:block; font-size:var(--texto-s); font-weight:700; color:var(--text-primary); }
	.pos-cost { display:block; font-size:var(--text-micro); color:var(--text-faint); }

	/* Done */
	.done-state { text-align:center; padding:3rem 1rem; }
	.done-icon { font-size:var(--titulo-xl); color:var(--state-positive); margin-bottom:.75rem; }
	.done-title { font-size:var(--texto-l); font-weight:700; color:var(--text-primary); margin:0; }
	.done-hint { font-size:var(--texto-s); color:var(--text-muted); margin:.5rem 0 0; }
	.done-ledger { font-size:var(--texto-s); line-height:1.55; color:var(--text-primary); margin:.6rem auto 0; max-width:46ch; }

	/* Footer */
	.import-footer { padding:1rem 1.5rem; border-top:1px solid color-mix(in srgb, var(--text-primary) 6%, transparent); background: var(--bg-overlay); display:flex; justify-content:center; }
	.btn-import { width:100%; display:flex; align-items:center; justify-content:center; gap:.5rem; padding:.85rem; background:var(--surface-green); border:none; border-radius:var(--radio-m); color:var(--text-on-accent); font-size:var(--texto-base); font-weight:700; cursor:pointer; transition:all .2s cubic-bezier(.4,0,.2,1); box-shadow:0 8px 20px rgba(16,185,129,.3),inset 0 1px 0 rgba(255,255,255,.2); }
	.btn-import:hover:not(:disabled) {box-shadow:0 12px 25px rgba(16,185,129,.4),inset 0 1px 0 rgba(255,255,255,.2); }
	.btn-import:disabled { opacity:.4; cursor:not-allowed; }
	.btn-cancel { width:100%; padding:.85rem; background:color-mix(in srgb, var(--text-primary) 4%, transparent); border:1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius:var(--radio-m); color:var(--text-muted); font-size:var(--texto-m); font-weight:600; cursor:pointer; transition:all .15s; }
	.btn-cancel:hover { background:color-mix(in srgb, var(--text-primary) 8%, transparent); color:var(--text-primary); }
</style>
