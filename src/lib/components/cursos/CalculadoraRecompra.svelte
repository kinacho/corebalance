<script lang="ts">
	import { consultarAntiaplicacion, type TipoAntiaplicacion } from '$lib/antiaplicacion';
	import Respuesta from './Respuesta.svelte';

	/**
	 * La regla de antiaplicación, embebible dentro de una lección.
	 *
	 * Mismo criterio que la de acumulación vs distribución: un solo componente para la
	 * página de la herramienta y para la lección, porque la aritmética fiscal no puede
	 * existir dos veces. Ver `CalculadoraAccDist.svelte`.
	 */
	let { compacta = false }: { compacta?: boolean } = $props();

	let tipo = $state<TipoAntiaplicacion>('fondo');
	let fechaVenta = $state('');
	let fechaRecompra = $state('');

	const r = $derived(consultarAntiaplicacion({ tipo, fechaVenta, fechaRecompra }));

	const fecha = (iso: string) =>
		new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
</script>

<div class="calc" class:compacta>
	<div class="tipos" role="radiogroup" aria-label="Qué vendiste">
		<button
			type="button"
			class:activo={tipo === 'fondo'}
			role="radio"
			aria-checked={tipo === 'fondo'}
			onclick={() => (tipo = 'fondo')}>Fondo de inversión</button
		>
		<button
			type="button"
			class:activo={tipo === 'etf'}
			role="radio"
			aria-checked={tipo === 'etf'}
			onclick={() => (tipo = 'etf')}>ETF o acciones</button
		>
	</div>

	<div class="campos">
		<label>
			<span>Venta con pérdidas</span>
			<input type="date" bind:value={fechaVenta} />
		</label>
		<label>
			<span>Recompra (opcional)</span>
			<input type="date" bind:value={fechaRecompra} />
		</label>
	</div>

	{#if !r}
		<p class="espera">Pon la fecha de la venta para ver la respuesta.</p>
	{:else}
		<Respuesta
			etiqueta={`Ventana de ${r.ventanaMeses} meses · puedes recomprar desde`}
			valor={fecha(r.seguroDesde)}
		>
			<p>{r.diasDeEspera} días desde la venta.</p>
			{#if r.conRecompra}
				<p class="veredicto">
					{#if r.bloqueada}
						Con esa recompra la pérdida <strong>queda bloqueada</strong> este ejercicio.
					{:else}
						Con esa recompra la pérdida <strong>sí se puede compensar</strong>.
					{/if}
				</p>
			{/if}
		</Respuesta>
	{/if}
</div>

<style>
	.calc {
		margin: 2.5rem 0;
		padding-top: 1.25rem;
		border-top: 2px solid var(--text-primary);
	}
	.campos {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: 0.8rem;
		margin-bottom: 1.25rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	label > span {
		font-size: var(--texto-m);
		color: var(--text-secondary);
	}
	input {
		width: 100%;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font-size: var(--texto-base);
		font-variant-numeric: tabular-nums;
	}
	.tipos {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}
	.tipos button {
		flex: 1;
		min-width: 140px;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-secondary);
		font-family: inherit;
		font-size: var(--texto-m);
		font-weight: 600;
		cursor: pointer;
	}
	.tipos button:hover {
		background: var(--bg-card-hover);
	}
	.tipos button.activo {
		border-color: var(--accent-blue-ink);
		background: var(--tint-info);
		color: var(--text-primary);
	}
	.espera {
		margin: 0;
		color: var(--text-muted);
	}
</style>
