<script lang="ts">
	import Icono from './Icono.svelte';
	import { fade, slide } from 'svelte/transition';
	import { onMount, onDestroy } from 'svelte';
	import { bloquearScroll, desbloquearScroll } from '$lib/modal-lock';
	import * as QRCode from 'qrcode';
	import { MAX_SYNC_URL_LENGTH, encodeSyncPayload, syncUrl } from '$lib/sync-payload';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { leerRespaldo } from '$lib/respaldo';
	import { formatDateTime, formatNumber } from '../utils';

	interface Props {
		onClose: () => void;
	}

	let { onClose }: Props = $props();

	onMount(() => bloquearScroll());
	onDestroy(() => desbloquearScroll());

	let activeTab = $state<'file' | 'p2p'>('file');
	
	// File Export/Import
	let fileInput = $state<HTMLInputElement | null>(null);
	let fileStatus = $state('');

	// QR Sync State
	let qrStatus = $state('');
	let qrCodeUrl = $state<string | null>(null);
	let qrState = $state<'idle' | 'generating' | 'ready' | 'error'>('idle');

	function switchTab(tab: 'file' | 'p2p') {
		activeTab = tab;
		if (tab === 'p2p' && qrState === 'idle') {
			generateSyncQR();
		}
	}

	/**
	 * ⚠️ El códec vivía aquí dentro y **no tenía pareja**: el QR apuntaba a `/sync`, una
	 * ruta que no existía, y nada en el repo descomprimía ese fragmento. Ahora los dos
	 * extremos comparten `$lib/sync-payload.ts`, que es la única forma de que emisor y
	 * receptor no se separen; y el traspaso deja fuera el historial de snapshots, sin lo
	 * cual el QR no cabía nunca (6.423 caracteres medidos contra un límite de 2.000).
	 */
	async function generateSyncQR() {
		qrState = 'generating';
		qrStatus = $LL.sync.qr_preparing();
		qrCodeUrl = null;

		try {
			/**
			 * ⚠️ La cartera se pide **al store**, no a `storageProvider.getAllData()`.
			 * Con `PUBLIC_USE_FIREBASE=true` —el entorno que se publica— eso último es
			 * `FirebaseStorage`, que lanza «Debes iniciar sesión para exportar datos»: la
			 * pestaña entera estaba muerta para quien no ha iniciado sesión, que es el
			 * usuario por defecto de esta app. Comprobado en pantalla antes de tocarlo.
			 */
			const payload = portfolio.snapshotForTransfer();
			const json = JSON.stringify(payload);
			const encoded = await encodeSyncPayload(payload);
			const url = syncUrl(window.location.origin, encoded);

			if (url.length > MAX_SYNC_URL_LENGTH) {
				qrState = 'error';
				qrStatus = $LL.sync.qr_too_large({ size: formatNumber(json.length / 1024, 1) });
				return;
			}

			qrCodeUrl = await QRCode.toDataURL(url, {
				width: 400, // Higher resolution for better clarity
				margin: 4,  // More quiet zone
				errorCorrectionLevel: 'L', // Lower density dots
				color: { dark: '#000000', light: '#ffffff' }
			});

			qrState = 'ready';
			qrStatus = $LL.sync.qr_scanned();
		} catch (e: any) {
			qrState = 'error';
			qrStatus = $LL.sync.qr_error({ error: e.message });
		}
	}

	// File Handling
	/**
	 * ⚠️ Los dos pasan por el store y no por `storageProvider`: con la nube activada, el
	 * proveedor exige sesión, así que quien no la tenía —el usuario por defecto de esta app— no
	 * podía ni guardar un respaldo ni recuperarlo.
	 */
	function handleExport() {
		try {
			portfolio.exportJSON(portfolio.respaldo());
			fileStatus = $LL.sync.status_export_success();
		} catch (e: any) {
			fileStatus = $LL.sync.status_export_error({ error: e.message });
		}
	}

	async function handleImport(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		if (!file) return;

		fileStatus = $LL.sync.status_reading();
		try {
			const respaldo = leerRespaldo(JSON.parse(await file.text()));
			if (!respaldo) throw new Error($LL.sync.status_invalid_format());
			portfolio.restaurar(respaldo);
			fileStatus = $LL.sync.status_success();
		} catch (err: any) {
			fileStatus = $LL.sync.status_import_error({ error: err.message });
		}
		// Sin vaciarlo, volver a elegir el mismo fichero no dispara nada.
		target.value = '';
	}
	onMount(() => {
		const handleKeydown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		window.addEventListener('keydown', handleKeydown);
		return () => window.removeEventListener('keydown', handleKeydown);
	});
</script>

<div 
	class="modal-backdrop" 
	transition:fade={{ duration: 200 }} 
	onclick={(e) => e.target === e.currentTarget && onClose()}
	onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && onClose()}
	role="button"
	tabindex="0"
	aria-label={$LL.common.close()}
>
	<div 
		class="modal-content" 
		onclick={(e) => e.stopPropagation()}
		onkeydown={(e) => e.stopPropagation()}
		role="presentation"
	>
		<button class="close-btn" onclick={onClose} aria-label={$LL.common.close()}>
			<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
		</button>
		
		<h2 class="modal-title">{$LL.sync.title()}</h2>
		<p class="modal-subtitle">{$LL.sync.subtitle()}</p>
 
		<div class="tabs">
			<button class="tab-btn" class:active={activeTab === 'file'} onclick={() => switchTab('file')}>
				{$LL.sync.tab_json()}
			</button>
			<button class="tab-btn" class:active={activeTab === 'p2p'} onclick={() => switchTab('p2p')}>
				{$LL.sync.tab_qr()}
			</button>
		</div>

		<div>
			{#if activeTab === 'file'}
				<div class="file-section" in:slide={{ duration: 200 }}>
					<p class="section-desc">{$LL.sync.desc_json()}</p>
					
					<div class="actions-grid">
						<button class="action-btn export-btn" onclick={handleExport}>
							<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none">
								<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
								<polyline points="7 10 12 15 17 10"></polyline>
								<line x1="12" y1="15" x2="12" y2="3"></line>
							</svg>
							{$LL.sync.btn_download()}
						</button>
 
						<button class="action-btn" onclick={() => fileInput?.click()}>
							<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none">
								<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
								<polyline points="17 8 12 3 7 8"></polyline>
								<line x1="12" y1="3" x2="12" y2="15"></line>
							</svg>
							{$LL.sync.btn_restore()}
						</button>
						<input 
							type="file" 
							accept=".json" 
							bind:this={fileInput} 
							onchange={handleImport} 
							style="display: none;" 
						/>
					</div>
					{#if fileStatus}
						<div class="status-msg" transition:fade>{fileStatus}</div>
					{/if}
					{#if portfolio.copiasApartadas.length > 0}
						<div class="copias">
							<h3>{$LL.sync.copies_title()}</h3>
							<p class="section-desc">{$LL.sync.copies_desc()}</p>
							{#each portfolio.copiasApartadas as copia (copia.fecha)}
								<button class="action-btn" onclick={() => portfolio.exportJSON(copia.respaldo)}>
									{$LL.sync.btn_download_copy({ date: formatDateTime(copia.fecha) })}
								</button>
							{/each}
						</div>
					{/if}
				</div>
			{:else if activeTab === 'p2p'}
				<div in:slide={{ duration: 200 }}>
					<p class="section-desc">{$LL.sync.desc_p2p()}</p>
					
					<div class="qr-container">
						{#if qrCodeUrl}
							<img src={qrCodeUrl} alt="QR Code" class="qr-image" transition:fade />
						{:else if qrState === 'error'}
							<div class="qr-skeleton"><Icono nombre="aviso" /></div>
						{:else}
							<div class="qr-skeleton">{$LL.common.loading()}</div>
						{/if}
					</div>

					{#if qrState === 'ready'}
						<div class="qr-instructions">
							<div class="qr-step">
								<span class="step-num">1</span>
								<span>{@html $LL.sync.step_1({ bold: `<strong>${$LL.sync.step_1_bold()}</strong>` })}</span>
							</div>
							<div class="qr-step">
								<span class="step-num">2</span>
								<span>{$LL.sync.step_2()}</span>
							</div>
							<div class="qr-step">
								<span class="step-num">3</span>
								<span>{$LL.sync.step_3()}</span>
							</div>
						</div>
					{/if}

					<div class="p2p-status" class:success={qrState === 'ready'} class:error={qrState === 'error'}>
						{#if qrState === 'generating'}
							<span class="pulse-dot"></span>
						{/if}
						{qrStatus}
					</div>

					{#if qrState === 'error'}
						<div class="p2p-actions">
							<button class="action-btn" onclick={generateSyncQR}>
								{$LL.common.retry()}
							</button>
						</div>
					{/if}

					<!--
						⚠️ Aquí había un botón «Escanear desde este dispositivo» que hacía
						`window.location.href = '/sync'`. Dos cosas mal a la vez: prometía un
						lector de códigos que la app no tiene —`qrcode` los genera, no los lee— y
						navegaba a una ruta que no existía, así que sacaba al usuario de la app a
						un 404. Borrado en vez de arreglado: la ruta ahora existe, pero es la que
						*recibe* un enlace escaneado con la cámara, no un escáner.

						En su sitio, decir qué lleva el QR: es lo que explica por qué cabe.
					-->
					{#if qrState === 'ready'}
						<p class="qr-note">{$LL.sync.qr_note_history()}</p>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: var(--bg-scrim);
		z-index: 1000;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: 1rem;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.modal-content {
		background: var(--bg-overlay);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		width: 100%;
		max-width: 500px;
		padding: 1.5rem;
		position: relative;
		box-shadow: var(--card-shadow);
		margin: auto 0;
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

	.modal-title {
		margin: 0;
		padding-right: 3.25rem;
		font-family: var(--fuente-titular);
		font-size: var(--titulo-s);
		font-stretch: 75%;
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.modal-subtitle {
		margin: 0.4rem 0 1.25rem;
		padding-right: 3.25rem;
		font-size: var(--texto-m);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.tabs {
		display: flex;
		gap: 1.25rem;
		margin-bottom: 1.25rem;
		border-bottom: 1px solid var(--border-subtle);
	}

	.tab-btn {
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		border-bottom: 2px solid transparent;
		background: none;
		color: var(--text-muted);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.tab-btn:hover {
		color: var(--text-primary);
	}

	.tab-btn.active {
		border-bottom-color: var(--accent-blue);
		color: var(--text-primary);
	}

	.section-desc {
		margin: 0 0 1.25rem;
		font-size: var(--texto-m);
		color: var(--text-secondary);
		line-height: 1.5;
	}

	.actions-grid,
	.copias {
		display: grid;
		gap: 0.75rem;
	}

	.copias {
		margin-top: 1.5rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border-subtle);
	}

	.copias h3 {
		margin: 0;
		font-size: var(--texto-base);
		color: var(--text-primary);
	}

	.copias .section-desc {
		margin: 0;
	}

	.action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.4rem 1.25rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		background: none;
		color: var(--text-primary);
		font: inherit;
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.action-btn:hover {
		background: var(--bg-card-hover);
	}

	.export-btn,
	.export-btn:hover {
		border-color: var(--accent-blue);
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.status-msg {
		margin-top: 1.25rem;
		font-size: var(--texto-m);
		color: var(--text-secondary);
	}

	/* Blanco en los dos temas: la cámara necesita el contraste del código. */
	.qr-container {
		background: white;
		padding: 1rem;
		border-radius: var(--radio-m);
		display: flex;
		justify-content: center;
		align-items: center;
		min-height: 280px;
		margin-bottom: 1.25rem;
	}

	.qr-image {
		width: 100%;
		max-width: 320px;
		height: auto;
		image-rendering: pixelated;
		display: block;
	}

	.qr-skeleton {
		color: rgba(0, 0, 0, 0.5);
		font-weight: 600;
		animation: pulse 1.5s infinite;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.5; }
		50% { opacity: 1; }
	}

	.p2p-status {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
		font-size: var(--texto-m);
		font-weight: 600;
		color: var(--text-secondary);
	}

	.p2p-status.success {
		color: var(--accent-green-ink);
	}

	.p2p-status.error {
		color: var(--state-negative);
	}

	.pulse-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: currentColor;
		animation: pulse 1s infinite;
	}

	.qr-note {
		margin: 0;
		font-size: var(--texto-s);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.qr-instructions {
		margin-bottom: 1.25rem;
	}

	.qr-step {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		padding: 0.6rem 0;
		font-size: var(--texto-m);
		color: var(--text-secondary);
	}

	.qr-step + .qr-step {
		border-top: 1px solid var(--border-subtle);
	}

	.step-num {
		min-width: 1ch;
		font-weight: 800;
		color: var(--text-primary);
	}

	@media (max-width: 480px) {
		.modal-content {
			padding: 1.25rem 1.25rem 2.5rem;
		}

		.qr-container {
			min-height: 240px;
			padding: 0.75rem;
		}
	}
</style>
