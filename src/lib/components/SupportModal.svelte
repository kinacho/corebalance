<script lang="ts">
	import { fade, scale, fly } from 'svelte/transition';
	import { onMount, onDestroy } from 'svelte';
	import { bloquearScroll, desbloquearScroll } from '$lib/modal-lock';
	import { ui } from '$lib/stores/ui.svelte';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { escapeHtml } from '$lib/utils';

	let email = $state(portfolio.user?.email || '');
	let subject = $state('');
	let message = $state('');
	let isSending = $state(false);
	let isSuccess = $state(false);

	/**
	 * ⚠️ A diferencia de `AssetSearch`, aquí no había ningún padre que tapara el
	 * descuido: este modal se monta en `+layout.svelte` sobre la página, así que
	 * la página **sí** se movía por detrás mientras estaba abierto.
	 */
	onMount(() => bloquearScroll());
	onDestroy(() => desbloquearScroll());

	const type = $derived(ui.supportType);
	const title = $derived(type === 'bug' ? $LL.support.title_bug() : $LL.support.title_contact());

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!email || !subject || !message) {
			ui.addToast($LL.toasts.fill_all_fields(), 'error');
			return;
		}

		isSending = true;
		
		try {
			// Simulamos el envío o llamamos a una API futura
			// Por ahora, como no hay backend de correo configurado, 
			// avisamos que el envío simulado ha funcionado.
			
			const response = await fetch('/api/support', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					type,
					email,
					subject,
					message,
					userAgent: navigator.userAgent,
					timestamp: new Date().toISOString()
				})
			});

			if (response.ok) {
				isSuccess = true;
				ui.hapticFeedback('medium');
				setTimeout(() => {
					ui.showSupportModal = false;
					resetForm();
				}, 2000);
			} else {
				throw new Error('Error en el servidor');
			}
		} catch (error) {
			ui.addToast($LL.toasts.send_error(), 'error');
		} finally {
			isSending = false;
		}
	}

	function resetForm() {
		subject = '';
		message = '';
		isSuccess = false;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') ui.showSupportModal = false;
	}
</script>

{#if ui.showSupportModal}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div 
		class="modal-backdrop" 
		transition:fade={{ duration: 200 }}
		onclick={() => ui.showSupportModal = false}
		onkeydown={handleKeydown}
	>
		<div 
			class="modal-container" 
			use:focusTrap
			transition:scale={{ duration: 300, start: 0.95 }}
			onclick={(e) => e.stopPropagation()}
		>
			<button class="close-btn" onclick={() => ui.showSupportModal = false} aria-label={$LL.common.close()}>
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>

			{#if isSuccess}
				<div class="success-view" in:fly={{ y: 20, duration: 400 }}>
					<h3>{$LL.support.message_sent()}</h3>
					<p>{@html $LL.support.thanks_feedback({ email: `<strong>${escapeHtml(email)}</strong>` })}</p>
				</div>
			{:else}
				<div class="modal-header">
					<h2>{title}</h2>
					<p>{$LL.support.subtitle()}</p>
				</div>

				<form class="support-form" onsubmit={handleSubmit}>
					<div class="form-group">
						<label for="email">{$LL.support.label_email()}</label>
						<input 
							type="email" 
							id="email" 
							bind:value={email} 
							placeholder={$LL.support.placeholder_email()}
							required
							disabled={isSending}
						/>
					</div>

					<div class="form-group">
						<label for="subject">{$LL.support.label_subject()}</label>
						<input 
							type="text" 
							id="subject" 
							bind:value={subject} 
							placeholder={type === 'bug' ? $LL.support.placeholder_subject_bug() : $LL.support.placeholder_subject_contact()}
							required
							disabled={isSending}
						/>
					</div>

					<div class="form-group">
						<label for="message">{$LL.support.label_description()}</label>
						<textarea 
							id="message" 
							bind:value={message} 
							placeholder={type === 'bug' ? $LL.support.placeholder_description_bug() : $LL.support.placeholder_description_contact()}
							rows="5"
							required
							disabled={isSending}
						></textarea>
					</div>

					<button type="submit" class="btn-submit" disabled={isSending}>
						{#if isSending}
							<div class="spinner"></div>
							{$LL.support.sending()}
						{:else}
							{$LL.support.btn_send()}
						{/if}
					</button>
				</form>
			{/if}
		</div>
	</div>
{/if}

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: var(--bg-scrim);
		z-index: 2000;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
	}

	.modal-container {
		width: 100%;
		max-width: 500px;
		max-height: calc(100dvh - 2rem);
		overflow-y: auto;
		background: var(--bg-overlay);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		position: relative;
		padding: 1.5rem;
		box-shadow: var(--card-shadow);
	}

	.close-btn {
		position: absolute;
		top: 1.25rem;
		right: 1.25rem;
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

	.modal-header {
		margin-bottom: 1.5rem;
		padding-right: 3.25rem;
	}

	h2,
	h3 {
		margin: 0;
		font-family: var(--fuente-titular);
		font-size: var(--titulo-s);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.modal-header p {
		margin: 0.4rem 0 0;
		font-size: var(--texto-m);
		color: var(--text-muted);
		line-height: 1.5;
	}

	.support-form {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.form-group label {
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--text-secondary);
	}

	input, textarea {
		background: var(--bg-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		padding: 0.7rem 0.85rem;
		color: var(--text-primary);
		font-family: inherit;
		font-size: var(--texto-base);
	}

	textarea {
		resize: vertical;
	}

	.btn-submit {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		align-self: flex-start;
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

	.btn-submit:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.success-view {
		padding: 0.25rem 3.25rem 0.5rem 0;
	}

	.success-view p {
		margin: 0.6rem 0 0;
		color: var(--text-secondary);
		line-height: 1.6;
	}

	.spinner {
		width: 18px;
		height: 18px;
		border: 2px solid currentColor;
		border-top-color: transparent;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}
</style>
