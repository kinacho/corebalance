<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { bloquearScroll, desbloquearScroll } from '$lib/modal-lock';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { VERSIONES } from '$lib/novedades';

	let { onClose }: { onClose: () => void } = $props();

	onMount(() => bloquearScroll());
	onDestroy(() => desbloquearScroll());

	/**
	 * Las entradas del changelog están escritas en markdown ligero (`**negrita**`
	 * y `código`) pero se pintan con `{@html}`, así que hasta ahora los asteriscos
	 * y las comillas invertidas salían literales en las catorce versiones. Esto los
	 * convierte a etiquetas.
	 *
	 * El texto viene de los diccionarios de traducción de la app, nunca de entrada
	 * del usuario, y ya pasaba por `{@html}` tal cual: esto no añade superficie.
	 */
	function renderInlineMarkdown(text: string): string {
		return text
			.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
			.replace(/`([^`]+)`/g, '<code>$1</code>');
	}

	const releases = $derived(
		VERSIONES.map((v) => {
			const releaseData = $LL.changelog_modal.releases[v];
			// 'changes' es un objeto directo, no una función (según i18n-types)
			const changesObj = releaseData.changes;
			const changes = Object.keys(changesObj)
				.sort((a, b) => Number(a) - Number(b))
				.map((key) => (changesObj as any)[key]());

			return {
				version: v.replace(/_/g, '.'),
				date: releaseData.date(),
				badge: releaseData.badge(),
				changes
			};
		})
	);

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Modal Backdrop -->
<div class="changelog-backdrop" onclick={onClose} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClose(); }} role="presentation">
	<!-- Modal Content Container -->
	<div class="changelog-container" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="changelog-title" tabindex="-1">
		<header class="changelog-header">
			<h2 id="changelog-title" class="changelog-title">{$LL.changelog_modal.title()}</h2>
			<button class="close-btn" onclick={onClose} aria-label={$LL.changelog_modal.close_aria()}>
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>
		</header>

		<div class="changelog-body">
			{#each releases as release (release.version)}
				<article class="entrada">
					<div class="cuando">
						<h3>{release.version}</h3>
						<span class="release-date">{release.date}</span>
					</div>
					<div class="que">
						<p class="rotulo">{release.badge}</p>
						<ul class="changes-list">
							{#each release.changes as change}
								<li>
									{@html renderInlineMarkdown(change)}
								</li>
							{/each}
						</ul>
					</div>
				</article>
			{/each}
		</div>

		<footer class="changelog-footer">
			<button class="btn-primary" onclick={onClose}>{$LL.changelog_modal.btn_understand()}</button>
		</footer>
	</div>
</div>

<style>
	.changelog-backdrop {
		position: fixed;
		inset: 0;
		background: var(--bg-scrim);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2000;
		padding: 1rem;
		animation: fadeIn 0.2s ease-out;
	}

	.changelog-container {
		width: 100%;
		max-width: 44rem;
		max-height: 85vh;
		background: var(--bg-overlay);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		box-shadow: var(--card-shadow);
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	@keyframes fadeIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	.changelog-header {
		padding: 1.25rem 1.5rem;
		border-bottom: 1px solid var(--border-subtle);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.changelog-title {
		margin: 0;
		font-family: var(--fuente-titular);
		font-size: var(--titulo-s);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.close-btn {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-secondary);
		cursor: pointer;
	}

	.close-btn:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}

	.changelog-body {
		padding: 1.75rem 1.5rem 0;
		overflow-y: auto;
		flex: 1;
	}

	.entrada {
		display: grid;
		grid-template-columns: 6.5rem minmax(0, 1fr);
	}

	.cuando {
		display: grid;
		align-content: start;
		gap: 0.3rem;
		padding-right: 1rem;
	}

	h3 {
		margin: 0;
		font-family: var(--fuente-titular);
		font-size: var(--texto-xl);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.release-date {
		font-size: var(--texto-s);
		color: var(--text-muted);
	}

	/* La línea de tiempo es el borde de cada entrada, y el punto va montado encima. */
	.que {
		position: relative;
		padding: 0 0 2.25rem 1.5rem;
		border-left: 2px solid var(--border-subtle);
	}

	.que::before {
		content: '';
		position: absolute;
		left: -6px;
		top: 0.35rem;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--border-strong);
	}

	.entrada:first-child .que::before {
		background: var(--accent-blue);
	}

	.rotulo {
		margin: 0 0 0.75rem;
		font-size: var(--texto-base);
		font-weight: 700;
		line-height: 1.35;
		text-wrap: balance;
		color: var(--text-primary);
	}

	.changes-list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
	}

	.changes-list li {
		font-size: var(--texto-m);
		color: var(--text-secondary);
		line-height: 1.5;
	}

	.changes-list li :global(strong) {
		font-weight: 700;
		color: var(--text-primary);
	}

	.changes-list li :global(code) {
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 0.92em;
		padding: 0.05rem 0.3rem;
		border-radius: var(--radio-s);
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}

	.changelog-footer {
		padding: 1rem 1.5rem;
		border-top: 1px solid var(--border-subtle);
		display: flex;
		justify-content: flex-end;
	}

	.btn-primary {
		min-height: 2.75rem;
		padding: 0 1.4rem;
		border: 0;
		border-radius: var(--radio-full);
		background: var(--accent-blue);
		color: var(--text-on-accent);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	@media (max-width: 580px) {
		.changelog-header,
		.changelog-footer {
			padding-inline: 1.25rem;
		}

		.changelog-body {
			padding: 0 1.25rem;
		}

		.entrada {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.6rem;
			padding: 1.25rem 0;
		}

		.entrada + .entrada {
			border-top: 1px solid var(--border-subtle);
		}

		.cuando {
			display: flex;
			align-items: baseline;
			justify-content: space-between;
			padding: 0;
		}

		.que {
			padding: 0;
			border: 0;
		}

		.que::before {
			display: none;
		}
	}
</style>
