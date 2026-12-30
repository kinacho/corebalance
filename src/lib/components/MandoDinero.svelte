<script lang="ts">
	import { ui } from '$lib/stores/ui.svelte';
	import { simboloDivisa } from '$lib/utils';

	/**
	 * Una cantidad de dinero que se puede teclear o arrastrar.
	 *
	 * Solo con el deslizador, una aportación de 50 € en una pista de 0 a 10.000 eran unos dos
	 * píxeles: no se podía elegir. La pista queda para tantear y el campo para decir la cifra, que
	 * puede pasarse del máximo del deslizador.
	 */
	let {
		id,
		etiqueta,
		valor = $bindable(),
		max,
		paso,
		onEditar
	}: {
		id: string;
		etiqueta: string;
		/** `null` mientras el campo está vacío, para no escribir un 0 delante de lo que se teclea. */
		valor: number | null;
		max: number;
		paso: number;
		onEditar?: () => void;
	} = $props();

</script>

<div class="mando">
	<div class="cabeza">
		<label for={id}>{etiqueta}</label>
		<span class="campo">
			<input {id} type="number" inputmode="decimal" min="0" step="any" bind:value={valor} oninput={onEditar} />
			<span aria-hidden="true">{simboloDivisa(ui.baseCurrency)}</span>
		</span>
	</div>
	<input
		type="range"
		class="de-dinero"
		aria-label={etiqueta}
		min="0"
		{max}
		step={paso}
		value={Math.min(valor ?? 0, max)}
		oninput={(e) => {
			valor = e.currentTarget.valueAsNumber;
			onEditar?.();
		}}
	/>
</div>

<style>
	.mando {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.cabeza {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	label {
		font-size: var(--texto-xs);
		font-weight: 700;
		color: var(--text-faint);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.campo {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--text-primary);
	}

	.campo:focus-within {
		border-color: var(--accent-blue-ink);
	}

	.campo input {
		width: 6.5rem;
		min-height: 1.75rem;
		border: none;
		outline: none;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: right;
		font-variant-numeric: tabular-nums;
		appearance: textfield;
	}

	.campo input:focus-visible {
		outline: none;
	}

	.campo input::-webkit-inner-spin-button {
		display: none;
	}

	input[type='range'] {
		appearance: none;
		width: 100%;
		height: 4px;
		background: var(--track);
		border-radius: var(--radio-m);
		touch-action: pan-y pinch-zoom;
	}

	input[type='range']::-webkit-slider-thumb {
		appearance: none;
		width: 16px;
		height: 16px;
		background: var(--accent-blue);
		border-radius: 50%;
		cursor: pointer;
	}
</style>
