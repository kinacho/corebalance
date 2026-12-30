<script lang="ts">
	import { ui } from '$lib/stores/ui.svelte';
	import { fly } from 'svelte/transition';
	import { LL } from '$lib/i18n/i18n-svelte';

	/**
	 * Aviso de versión nueva.
	 *
	 * ⚠️ Existe porque el service worker estaba en `registerType: 'autoUpdate'`, y eso
	 * **recarga la pestaña sin preguntar** en cuanto se despliega: el módulo virtual
	 * escucha `controlling` y llama a `location.reload()`. En una app cuyos datos viven
	 * en el navegador eso es pérdida de trabajo silenciosa —un import de CSV a medias,
	 * una edición sin guardar— provocada por algo que el usuario no ha pedido.
	 *
	 * En modo `prompt` el worker nuevo se queda esperando y aquí se decide. Si se
	 * descarta, no se insiste: el worker entrará solo la próxima vez que se abra la app
	 * desde cero, que es el comportamiento estándar y no interrumpe nada.
	 */
	let dismissed = $state(false);
	let show = $derived(ui.swUpdateReady && !dismissed);

	function reload() {
		ui.applySwUpdate?.();
	}
</script>

{#if show}
	<div class="update-popup" transition:fly={{ y: 20, duration: 400 }} role="status">
		<div class="cabeza">
			<h3>{$LL.db.pwa_update_title()}</h3>
			<button class="cerrar" onclick={() => (dismissed = true)} aria-label={$LL.common.close()}>
				<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>
		</div>
		<p>{$LL.db.pwa_update_desc()}</p>
		<div class="botones">
			<button class="principal" onclick={reload}>{$LL.db.pwa_update_btn()}</button>
			<button class="secundario" onclick={() => (dismissed = true)}>{$LL.db.pwa_update_later()}</button>
		</div>
	</div>
{/if}

<style>
	.update-popup {
		position: fixed;
		bottom: 1rem;
		left: 1rem;
		z-index: 50;
		width: min(20rem, calc(100vw - 2rem));
		padding: 1.25rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		background: var(--bg-overlay);
		box-shadow: var(--card-shadow);
	}

	.cabeza {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
	}

	h3 {
		margin: 0;
		font-size: var(--texto-base);
		font-weight: 700;
		line-height: 1.35;
		color: var(--text-primary);
	}

	p {
		margin: 0.35rem 0 1.1rem;
		font-size: var(--texto-m);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.cerrar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		margin: -0.35rem -0.35rem 0 0;
		border: none;
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
	}

	.cerrar:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}

	.botones {
		display: flex;
		gap: 0.5rem;
	}

	.botones button {
		flex: 1;
		padding: 0.6rem 1rem;
		border: 1px solid var(--accent-blue);
		border-radius: var(--radio-full);
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.principal {
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.botones .secundario {
		border-color: var(--border-strong);
		background: none;
		color: var(--text-primary);
	}

	.secundario:hover {
		background: var(--bg-card-hover);
	}
</style>
