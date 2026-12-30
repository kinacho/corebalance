<script lang="ts">
	import type { MappingConfig } from '$lib/importers';
	import { normalizeHeader, analyzeColumns, cabeceraInventada, suggestMappingFromAnalysis } from '$lib/importers/csv-utils';
	import { LL } from '$lib/i18n/i18n-svelte';

	interface Props {
		headers: string[];
		rows: string[][];
		onConfirm: (mapping: MappingConfig) => void;
		onBack: () => void;
		initialMapping?: Partial<MappingConfig>;
		mappingScore?: number;      // 0..1, score global
	}

	let { headers, rows, onConfirm, onBack, initialMapping, mappingScore }: Props = $props();

	/** Una columna sin título propio se nombra por su posición, en el idioma de la pantalla. */
	const rotulo = (header: string, i: number) =>
		!header.trim() || header === cabeceraInventada(i) ? $LL.import.col_unnamed({ n: i + 1 }) : header;

	/**
	 * El análisis de columnas se calculaba **dos veces** —aquí y dentro de
	 * `calculatedScore`— sobre las mismas cabeceras y las mismas filas.
	 */
	const analysis = $derived(analyzeColumns(headers, rows));

	/**
	 * ⚠️ **Esto era un `$effect`, y por serlo el usuario no podía desasignar una
	 * columna.** El efecto leía los ocho campos que él mismo escribía
	 * (`if (mapping.shares === -1) mapping.shares = …`), así que `mapping` era su
	 * propia dependencia. Y `-1` no es un estado transitorio: es una **opción
	 * elegible** en los ocho desplegables («No disponible», «Auto-generar»,
	 * «Auto (EUR)», «No disponible (Posición simple)»…). En cuanto elegías una de
	 * ellas en un campo para el que el analizador tenía sugerencia, el efecto se
	 * auto-disparaba, veía `=== -1` y te volvía a meter la sugerencia: el
	 * desplegable rebotaba solo. En el importador, que es por donde entra la
	 * mayoría de las carteras reales.
	 *
	 * No era un efecto, era una **inicialización**. `ColumnMapper` se monta dentro
	 * de `{:else if step === 'mapping'}` en `ImportModal` y volver atrás lo
	 * desmonta, así que `headers`/`rows` no cambian mientras vive: calcularlo una
	 * vez al construir el estado es exactamente equivalente, y ya no hay nada que
	 * pueda pisar lo que el usuario elija después.
	 */
	function mapeoInicial(): MappingConfig {
		const sugerencia = suggestMappingFromAnalysis(analysis);
		const de = (campo: keyof MappingConfig) => initialMapping?.[campo] ?? sugerencia[campo] ?? -1;
		return {
			shares: de('shares'),
			isin: de('isin'),
			ticker: de('ticker'),
			name: de('name'),
			avgCost: de('avgCost'),
			currency: de('currency'),
			date: de('date'),
			type: de('type')
		};
	}

	let mapping = $state<MappingConfig>(mapeoInicial());

	const calculatedScore = $derived.by(() => {
		if (mappingScore !== undefined) return mappingScore;

		let totalScore = 0;
		let count = 0;

		const checkScore = (role: 'quantity' | 'isin' | 'ticker' | 'name' | 'price' | 'currency' | 'date' | 'type', colIdx: number | undefined) => {
			if (colIdx !== undefined && colIdx !== -1 && colIdx < analysis.length) {
				totalScore += analysis[colIdx].roleScores[role] || 0;
				count++;
			}
		};

		checkScore('quantity', mapping.shares);
		checkScore('isin', mapping.isin);
		checkScore('ticker', mapping.ticker);
		checkScore('name', mapping.name);
		checkScore('price', mapping.avgCost);
		checkScore('currency', mapping.currency);
		checkScore('date', mapping.date);
		checkScore('type', mapping.type);

		return count > 0 ? totalScore / count : 0;
	});

	const isValid = $derived(mapping.shares !== -1 && (mapping.isin !== -1 || mapping.ticker !== -1));

	function handleConfirm() {
		if (isValid) {
			// Convertir -1 a undefined para el parser
			const finalMapping: MappingConfig = {
				shares: mapping.shares,
				isin: mapping.isin === -1 ? undefined : mapping.isin,
				ticker: mapping.ticker === -1 ? undefined : mapping.ticker,
				name: mapping.name === -1 ? undefined : mapping.name,
				avgCost: mapping.avgCost === -1 ? undefined : mapping.avgCost,
				currency: mapping.currency === -1 ? undefined : mapping.currency,
				date: mapping.date === -1 ? undefined : mapping.date,
				type: mapping.type === -1 ? undefined : mapping.type
			};
			onConfirm(finalMapping);
		}
	}
</script>

<div class="mapper-container">
	<div class="mapper-info">
		<p class="mapper-hint">{$LL.import.mapper_hint()}</p>
		
		{#if calculatedScore > 0}
			<div class="score-indicator" class:low={calculatedScore < 0.6} class:high={calculatedScore >= 0.8}>
				{@html $LL.import.mapper_coverage({ score: Math.round(calculatedScore * 100) })} 
				{#if calculatedScore < 0.6}
					{$LL.import.mapper_warning()}
				{:else}
					{$LL.import.mapper_success()}
				{/if}
			</div>
		{/if}
	</div>

	<div class="mapping-grid">
		<div class="mapping-field" class:required={true} class:active={mapping.isin !== -1}>
			<label for="col-isin">{$LL.import.col_isin()}</label>
			<select id="col-isin" bind:value={mapping.isin}>
				<option value={-1}>{$LL.import.col_not_available()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:active={mapping.ticker !== -1}>
			<label for="col-ticker">{$LL.import.col_ticker()}</label>
			<select id="col-ticker" bind:value={mapping.ticker}>
				<option value={-1}>{$LL.import.col_not_available()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:required={true} class:active={mapping.shares !== -1}>
			<label for="col-shares">{$LL.import.col_shares()}</label>
			<select id="col-shares" bind:value={mapping.shares}>
				<option value={-1}>{$LL.import.col_select()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:active={mapping.name !== -1}>
			<label for="col-name">{$LL.import.col_name()}</label>
			<select id="col-name" bind:value={mapping.name}>
				<option value={-1}>{$LL.import.col_auto_generate()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:active={mapping.avgCost !== -1}>
			<label for="col-cost">{$LL.import.col_cost()}</label>
			<select id="col-cost" bind:value={mapping.avgCost}>
				<option value={-1}>{$LL.import.col_not_available_zero()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:active={mapping.currency !== -1}>
			<label for="col-currency">{$LL.import.col_currency()}</label>
			<select id="col-currency" bind:value={mapping.currency}>
				<option value={-1}>{$LL.import.col_auto_eur()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:active={mapping.date !== -1}>
			<label for="col-date">{$LL.import.col_date()}</label>
			<select id="col-date" bind:value={mapping.date}>
				<option value={-1}>{$LL.import.col_not_available_simple()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>

		<div class="mapping-field" class:active={mapping.type !== -1}>
			<label for="col-type">{$LL.import.col_type()}</label>
			<select id="col-type" bind:value={mapping.type}>
				<option value={-1}>{$LL.import.col_auto_buy()}</option>
				{#each headers as header, i}
					<option value={i}>{rotulo(header, i)}</option>
				{/each}
			</select>
		</div>
	</div>

	<div class="preview-table-container">
		<p class="preview-title">{$LL.import.preview_title()}</p>
		<div class="preview-scroll">
			<table class="preview-table">
				<thead>
					<tr>
						{#each headers as header, i}
							<th>{rotulo(header, i)}</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each rows.slice(0, 3) as row}
						<tr>
							{#each row as cell}
								<td>{cell}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	<div class="mapper-actions">
		<button class="btn-secondary" onclick={onBack}>{$LL.import.btn_back()}</button>
		<button class="btn-primary" onclick={handleConfirm} disabled={!isValid}>
			{$LL.import.btn_continue()}
		</button>
	</div>
</div>

<style>
	.mapper-container {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.mapper-hint {
		margin: 0;
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-secondary);
	}

	.score-indicator {
		margin-top: 0.75rem;
		padding: 0.6rem 0.9rem;
		border-top: 2px solid var(--accent-orange-ink);
		background: var(--tint-warn);
		font-size: var(--texto-s);
		color: var(--accent-orange-ink);
	}

	.score-indicator.high {
		border-color: var(--accent-green-ink);
		background: var(--tint-ok);
		color: var(--accent-green-ink);
	}

	.score-indicator.low {
		border-color: var(--state-negative);
		background: var(--state-negative-soft);
		color: var(--state-negative);
	}

	/* Dos columnas si caben y una si no: un `select` mide lo que su opción más larga, y a 390 px
	   la segunda columna —ticker, nombre, divisa y tipo— quedaba fuera de la pantalla. */
	.mapping-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
		gap: 1rem;
	}

	.mapping-field {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.mapping-field.required label::after {
		content: ' *';
		color: var(--state-negative);
	}

	label {
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--text-secondary);
	}

	select {
		width: 100%;
		min-width: 0;
		min-height: 2.5rem;
		padding: 0 0.6rem;
		background: var(--bg-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		color: var(--text-muted);
		font-size: var(--texto-s);
		cursor: pointer;
	}

	.active select {
		color: var(--text-primary);
		font-weight: 600;
	}

	option {
		background: var(--bg-overlay);
	}

	.preview-table-container {
		padding-top: 1rem;
		border-top: 2px solid var(--text-primary);
	}

	.preview-title {
		margin: 0 0 0.5rem;
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--text-primary);
	}

	.preview-scroll {
		overflow-x: auto;
	}

	.preview-table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--texto-xs);
		color: var(--text-secondary);
	}

	.preview-table th,
	.preview-table td {
		padding: 0.45rem 0.8rem 0.45rem 0;
		border-bottom: 1px solid var(--border-subtle);
		text-align: left;
	}

	.preview-table th {
		color: var(--text-muted);
	}

	.preview-table td {
		max-width: 150px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.mapper-actions {
		display: flex;
		gap: 0.75rem;
	}

	.btn-primary,
	.btn-secondary {
		min-height: 2.75rem;
		padding: 0 1.4rem;
		border: 1px solid transparent;
		border-radius: var(--radio-full);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.btn-primary {
		flex: 1;
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.btn-primary:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.btn-secondary {
		border-color: var(--border-strong);
		background: none;
		color: var(--text-primary);
	}

	.btn-secondary:hover {
		background: var(--bg-card-hover);
	}
</style>
