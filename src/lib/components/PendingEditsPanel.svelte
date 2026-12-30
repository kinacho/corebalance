<script lang="ts">
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import EditReasonPrompt from './EditReasonPrompt.svelte';
	import { LL } from '$lib/i18n/i18n-svelte';

	/**
	 * Lista de cambios que nadie clasificó: importaciones de CSV, sincronizaciones
	 * desde otro dispositivo o preguntas que el usuario ignoró. Mientras estén
	 * aquí cuentan como correcciones, así que el gráfico no inventa pérdidas, pero
	 * conviene poder repasarlos.
	 */
	let expanded = $state(false);

	const pending = $derived(portfolio.unclassifiedEdits);
</script>

{#if pending.length > 0}
	<div class="pending-panel">
		<div class="panel-head">
			<div class="head-text">
				<span class="count">
					{pending.length === 1
						? $LL.edits.pending_one()
						: $LL.edits.pending_many({ count: pending.length })}
				</span>
				<span class="hint">{$LL.edits.pending_hint()}</span>
			</div>
			<button class="toggle" onclick={() => (expanded = !expanded)}>
				{expanded ? $LL.edits.pending_close() : $LL.edits.pending_open()}
			</button>
		</div>

		{#if expanded}
			<div class="panel-list">
				{#each pending as edit (edit.id)}
					<EditReasonPrompt {edit} compact />
				{/each}
			</div>
		{/if}
	</div>
{/if}

<style>
	.pending-panel {
		border-radius: var(--radio-l);
		padding: 0.9rem 1rem;
		background: var(--tint-warn);
		border: 1px solid var(--tint-warn-line);
	}

	.panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.head-text {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.count {
		font-size: var(--texto-s);
		font-weight: 800;
		color: var(--text-primary);
	}

	.hint {
		font-size: var(--texto-xs);
		line-height: 1.4;
		color: var(--text-muted);
	}

	.toggle {
		flex-shrink: 0;
		padding: 0.45rem 1rem;
		background: none;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		color: var(--text-primary);
		font-size: var(--texto-s);
		font-weight: 600;
		cursor: pointer;
	}

	.toggle:hover {
		background: var(--bg-card-hover);
	}

	.panel-list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}
</style>
