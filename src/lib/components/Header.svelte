<script lang="ts">
	import Logo from './Logo.svelte';
	import { fade, fly, scale } from 'svelte/transition';
	import { portfolio } from '$lib/stores/portfolio.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { onMount } from 'svelte';
	import { formatDateTime } from '$lib/utils';
	import SyncModal from './SyncModal.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import { switchLocale } from '$lib/i18n/i18n-custom';
	import { locale, LL } from '$lib/i18n/i18n-svelte';
	import type { Locales } from '$lib/i18n/i18n-types';


	interface Props {
		timestamp: string | null;
		onTogglePrivacy: () => void;
		onManageAssets: () => void;
	}

	let { timestamp, onTogglePrivacy, onManageAssets }: Props = $props();

	let loading = $derived(portfolio.loading);
	let authLoading = $derived(portfolio.authLoading);
	let authReady = $derived(portfolio.authReady);
	let isPrivate = $derived(portfolio.isPrivate);
	let showUserMenu = $state(false);
	let showSyncModal = $state(false);
	let scrolled = $state(false);
	let authNotification = $state<{ type: 'success' | 'info', message: string } | null>(null);
	let imgError = $state(false);

	function toggleUserMenu(event: MouseEvent) {
		event.stopPropagation();
		showUserMenu = !showUserMenu;
	}

	function showNotification(message: string, type: 'success' | 'info' = 'success') {
		authNotification = { message, type };
		setTimeout(() => {
			authNotification = null;
		}, 3000);
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === 'Escape') showUserMenu = false;
	}

	async function handleLogout() {
		showUserMenu = false;
		if (!(await portfolio.logout()) && confirm($LL.header.logout_unsynced_confirm())) {
			await portfolio.logout(true);
		}
	}

	function handleDeleteAccount() {
		showUserMenu = false;
		if (confirm($LL.header.delete_account_confirm())) {
			portfolio.deleteAccount();
		}
	}

	// Reaccionar a cambios de usuario para notificaciones
	let lastUserUid = $state<string | null>(null);
	$effect(() => {
		// Wait until splash screen is done to show notifications
		if (!portfolio.isInitialized) return;

		const currentUserUid = portfolio.user?.uid || null;
		if (lastUserUid === null && currentUserUid) {
			showNotification($LL.header.welcome());
			imgError = false;
		} else if (lastUserUid && currentUserUid === null) {
			showNotification($LL.header.session_closed(), 'info');
		}
		lastUserUid = currentUserUid;
	});

	onMount(() => {
		const handleScroll = () => {
			// Dos umbrales: al encoger 16 px la página sube 16 px, y con uno solo volvía a cruzarlo
			// y la cabecera temblaba sin parar si la dejabas justo ahí.
			scrolled = window.scrollY > (scrolled ? 10 : 40);
		};
		const handleClick = () => {
			showUserMenu = false;
		};

		window.addEventListener('scroll', handleScroll, { passive: true });
		window.addEventListener('click', handleClick);
		window.addEventListener('keydown', handleKeyDown);
		
		handleScroll();
		
		return () => {
			window.removeEventListener('scroll', handleScroll);
			window.removeEventListener('click', handleClick);
			window.removeEventListener('keydown', handleKeyDown);
		};
	});

	const formattedTime = $derived(
		timestamp ? formatDateTime(timestamp) : ''
	);

</script>

<header class="dashboard-header" class:scrolled={scrolled}>
	<button 
		class="header-left" 
		onclick={() => {
			if (window.location.pathname.startsWith('/dashboard')) {
				// Already on dashboard, do nothing or explicitly reload/navigate to root of dashboard
				return;
			}
			window.location.href = '/';
		}}
		aria-label={$LL.header.go_home()}
	>
		<Logo size={48} clase="logo-img" />
		<div class="logo-group">
			<h1 class="logo-title">CoreBalance</h1>
			<p class="logo-subtitle">{portfolio.targetLabel}</p>
		</div>
	</button>

	<div class="header-right">
		{#if timestamp}
			<div class="timestamp">
				<span class="timestamp-dot"></span>
				<span class="timestamp-text">
					{loading ? $LL.header.loading() : formattedTime}
				</span>
			</div>
		{/if}
		
		{#if !portfolio.isDemo}
			<button
				id="tour-manage-btn"
				class="action-btn"
				onclick={onManageAssets}
				title={$LL.header.portfolio_config()}
				aria-label={$LL.header.portfolio_config()}
			>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<line x1="4" y1="21" x2="4" y2="14" />
					<line x1="4" y1="10" x2="4" y2="3" />
					<line x1="12" y1="21" x2="12" y2="12" />
					<line x1="12" y1="8" x2="12" y2="3" />
					<line x1="20" y1="21" x2="20" y2="16" />
					<line x1="20" y1="12" x2="20" y2="3" />
					<line x1="1" y1="14" x2="7" y2="14" />
					<line x1="9" y1="8" x2="15" y2="8" />
					<line x1="17" y1="16" x2="23" y2="16" />
				</svg>
			</button>

			<button
				class="action-btn"
				onclick={onTogglePrivacy}
				title={isPrivate ? $LL.header.show_values() : $LL.header.hide_values()}
				aria-label={$LL.header.toggle_privacy()}
			>
				{#if isPrivate}
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
						<line x1="1" y1="1" x2="23" y2="23" />
					</svg>
				{:else}
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
						<circle cx="12" cy="12" r="3" />
					</svg>
				{/if}
			</button>

			<ThemeToggle clase="action-btn" />

			<!--
				⚠️ **Aquí había un botón de refrescar y se quitó a propósito; no lo
				devuelvas sin releer esto.**

				No hacía nada que no estuviera pasando ya: los precios se sondean solos
				cada 30 s, y al volver a la pestaña se piden **de inmediato**
				(`visibilitychange` en el store). Encima vienen de una caché en Redis,
				así que pulsarlo no traía nada más fresco.

				El único momento en que un refresco manual cambia algo es tras varios
				errores seguidos, porque ahí el sondeo se espacia hasta cinco minutos
				— y ese caso ya tiene su propio control, el «Reintentar» del banner de
				error del dashboard, que además aparece justo cuando sirve.

				Y la señal de «esto está vivo» tampoco se pierde: dos elementos más
				arriba de este mismo fichero están la hora de actualización con su punto
				latiendo, el texto de «actualizando» y la barra de carga.

				El argumento de fondo es del producto y ya está escrito en
				`.claude/rules/graficos-y-mapas.md`: el mapa de desviación colorea por
				distancia al objetivo y no por el cambio del día porque «el color diario
				enseña al usuario a mirar cada día y reaccionar, que es el hábito que la
				app existe para evitar». Un botón de refrescar es el gesto de ese hábito,
				puesto en la cabecera.
			-->
		{/if}

		<div id="tour-sync-auth" class="user-zone">
			{#if !authReady}
				<div class="auth-skeleton"></div>
			{:else if !portfolio.isDemo}
				<div class="user-container" in:scale={{ duration: 300, start: 0.9 }}>

					<button 
						class="action-btn user-btn" 
						class:auth-loading={authLoading}
						onclick={toggleUserMenu}
						title={$LL.header.title_config()}
					>
						{#if portfolio.user?.photoURL && !imgError}
							<img 
								src={portfolio.user.photoURL} 
								alt="User" 
								class="user-avatar" 
								referrerpolicy="no-referrer"
								onerror={() => imgError = true}
							/>
						{:else if portfolio.user?.email}
							<div class="user-initial-circle">
								{portfolio.user.email[0].toUpperCase()}
							</div>
						{:else}
							<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
								<circle cx="12" cy="12" r="3" />
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
							</svg>
						{/if}
						
						{#if authLoading}
							<div class="user-loading-overlay" transition:fade>
								<div class="mini-spinner"></div>
							</div>
						{/if}
					</button>

					{#if showUserMenu}
						<div 
							class="user-dropdown" 
							role="menu" 
							tabindex="-1"
							in:scale={{ duration: 200, start: 0.95 }}
							out:fade={{ duration: 150 }}
							onkeydown={(e) => e.key === 'Escape' && (showUserMenu = false)}
							onclick={(e) => e.stopPropagation()}
						>
							<div class="dropdown-header">
								<span class="user-name">{portfolio.user ? (portfolio.user.displayName || $LL.header.default_user()) : $LL.header.user_settings()}</span>
								{#if portfolio.user?.email}
									<span class="user-email">{portfolio.user.email}</span>
								{/if}
							</div>
							<div class="dropdown-divider"></div>
							
							<div class="dropdown-setting">
								<label for="currency-select" class="setting-label">{$LL.header.base_currency()}</label>
								<select 
									id="currency-select" 
									class="currency-select"
									value={ui.baseCurrency}
									onchange={(e) => {
										ui.setBaseCurrency((e.target as HTMLSelectElement).value as any);
										portfolio.fetchPrices(); // Refresh to apply conversion
									}}
								>
									<option value="EUR">€ EUR</option>
									<option value="USD">$ USD</option>
									<option value="GBP">£ GBP</option>
								</select>
							</div>

							<div class="dropdown-setting">
								<label for="language-select" class="setting-label">{$LL.header.language()}</label>
								<select 
									id="language-select" 
									class="currency-select"
									value={$locale}
									onchange={(e) => switchLocale((e.target as HTMLSelectElement).value as any)}
								>
									<option value="es">ES</option>
									<option value="en">EN</option>
								</select>
							</div>

							<div class="dropdown-divider"></div>
							<button 
								class="dropdown-item" 
								role="menuitem"
								onclick={() => { showSyncModal = true; showUserMenu = false; }}
							>
								<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
									<rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
									<path d="M8 21h8"></path>
									<path d="M12 17v4"></path>
									<rect x="16" y="13" width="6" height="8" rx="1"></rect>
								</svg>
								{$LL.header.sync_devices()}
							</button>
							<button 
								class="dropdown-item" 
								role="menuitem"
								onclick={() => { portfolio.exportJSON(); showUserMenu = false; }}
							>
								<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none">
									<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
								</svg>
								{$LL.header.export_json()}
							</button>

							{#if portfolio.user}
								<button 
									class="dropdown-item" 
									role="menuitem"
									disabled={authLoading}
									onclick={handleLogout}
								>
									<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none">
										<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
										<polyline points="16 17 21 12 16 7"></polyline>
										<line x1="21" y1="12" x2="9" y2="12"></line>
									</svg>
									{$LL.header.logout()}
								</button>

								{#if !portfolio.isLocal}
									<button 
										class="dropdown-item delete-account" 
										role="menuitem"
										disabled={authLoading}
										onclick={handleDeleteAccount}
									>
										<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none">
											<polyline points="3 6 5 6 21 6"></polyline>
											<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
											<line x1="10" y1="11" x2="10" y2="17"></line>
											<line x1="14" y1="11" x2="14" y2="17"></line>
										</svg>
										{$LL.header.delete_account()}
									</button>
								{/if}
							{:else}
								<button 
									class="dropdown-item" 
									role="menuitem"
									disabled={authLoading}
									onclick={() => { portfolio.login(); showUserMenu = false; }}
								>
									<svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
										<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
										<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
										<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
										<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
									</svg>
									{$LL.header.login_google()}
								</button>
							{/if}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>


	<!-- Notificación de Auth -->
	{#if authNotification}
		<div class="auth-notification" in:fly={{ y: -20, duration: 400 }} out:fade>
			<div class="notif-content" class:success={authNotification.type === 'success'}>
				{#if authNotification.type === 'success'}
					<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" stroke-width="3">
						<path d="M20 6L9 17l-5-5" />
					</svg>
				{:else}
					<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" fill="none" stroke-width="3">
						<circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
					</svg>
				{/if}
				<span>{authNotification.message}</span>
			</div>
		</div>
	{/if}
</header>

{#if showSyncModal}
	<SyncModal onClose={() => showSyncModal = false} />
{/if}

<style>
	.dashboard-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1.25rem;
		background: var(--bg-primary);
		border-bottom: 1px solid var(--border-subtle);
		position: sticky;
		top: var(--alto-cinta);
		z-index: 100;
		transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}

	.dashboard-header.scrolled {
		background: var(--bg-overlay);
		padding-top: 0.75rem;
		padding-bottom: 0.75rem;
		border-bottom-color: var(--border-strong);
	}

	.header-left {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
		flex: 1;
		
		/* Button reset */
		background: transparent;
		border: none;
		padding: 0;
		margin: 0;
		cursor: pointer;
		text-align: left;
		font: inherit;
		color: inherit;
	}

	.logo-group {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.header-left :global(.logo-img) {
		width: 36px;
		height: 36px;
		flex-shrink: 0;
	}

	@media (min-width: 768px) {
		.header-left :global(.logo-img) {
			width: 48px;
			height: 48px;
		}
	}

	.logo-title {
		font-size: var(--texto-l);
		font-weight: 800;
		color: var(--text-primary);
		margin: 0;
		letter-spacing: -0.02em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		flex-shrink: 1;
	}

	.logo-subtitle {
		font-size: var(--texto-xs);
		color: var(--text-muted);
		font-weight: 500;
		letter-spacing: 0.05em;
		margin: 0;
		display: none; /* Ocultar por defecto en móvil */
	}

	@media (min-width: 400px) {
		.logo-subtitle {
			display: block;
		}
	}


	.header-right {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.timestamp {
		display: none;
	}

	.timestamp-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent-green);
		flex-shrink: 0;
	}

	.header-right :global(.action-btn) {
		width: 34px; /* Un poco más pequeños en móvil */
		height: 34px;
		border-radius: var(--radio-m);
		border: 1px solid var(--border-subtle);
		background: var(--bg-card);
		color: var(--text-secondary);
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s ease;
		-webkit-tap-highlight-color: transparent;
		flex-shrink: 0;
	}

	.header-right :global(.action-btn:hover) {
		background: var(--bg-card-hover);
		color: var(--text-primary);
		border-color: var(--border-strong);
	}

	.header-right :global(.action-btn:disabled) {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.header-right :global(.action-btn svg) {
		width: 18px;
		height: 18px;
	}

	/* `@keyframes spin` se queda: lo usa el indicador de carga del avatar, abajo. */
	@keyframes spin {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}

	.user-initial-circle {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--text-primary);
		color: var(--bg-primary);
		font-weight: 800;
		font-size: var(--texto-base);
	}

	.user-zone {
		display: flex;
		align-items: center;
		justify-content: flex-end;
	}

	.auth-skeleton {
		width: 40px;
		height: 40px;
		border-radius: var(--radio-m);
		background: var(--bg-card-hover);
		animation: pulse-skeleton 2s ease-in-out infinite;
	}

	@keyframes pulse-skeleton {
		0%, 100% { opacity: 0.5; }
		50% { opacity: 0.2; }
	}


	.user-btn {
		overflow: hidden;
		padding: 0;
	}

	.user-avatar {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* User Dropdown */
	.user-container {
		position: relative;
	}

	.user-dropdown {
		position: absolute;
		top: calc(100% + 12px);
		right: 0;
		width: 260px;
		background: var(--bg-overlay);
		border-radius: var(--radio-l);
		border: 1px solid var(--border-strong);
		box-shadow: var(--card-shadow);
		z-index: 1000;
		padding: 0.5rem;
		transform-origin: top right;
	}

	.dropdown-header {
		padding: 0.75rem 0.75rem 0.5rem;
		display: flex;
		flex-direction: column;
	}

	.dropdown-divider {
		height: 1px;
		background: var(--border-subtle);
		margin: 0.5rem 0;
	}

	.dropdown-item {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem;
		border: none;
		background: transparent;
		color: var(--text-secondary);
		font-size: var(--texto-m);
		font-weight: 600;
		border-radius: var(--radio-m);
		cursor: pointer;
		transition: all 0.2s;
		text-align: left;
	}

	.dropdown-item:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}

	.dropdown-item.delete-account {
		color: var(--state-negative);
	}

	.dropdown-setting {
		padding: 0.5rem 0.75rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.setting-label {
		font-size: var(--texto-s);
		font-weight: 600;
		color: var(--text-muted);
	}

	.currency-select {
		background: var(--bg-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		padding: 0.35rem 0.5rem;
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--text-primary);
		cursor: pointer;
		outline: none;
	}

	/*
	 * El fondo del `<option>` lo pone ahora `layout.css` para los diecisiete
	 * `<select>` del proyecto; ver el docblock de `select option` allí, que es donde
	 * está medido por qué hace falta. Aquí estaba escrito con estos mismos valores.
	 */

	/* Auth Notifications */
	.auth-notification {
		position: absolute;
		top: calc(100% + 15px);
		left: 50%;
		transform: translateX(-50%);
		z-index: 1000;
		pointer-events: none;
	}

	.notif-content {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.6rem 1rem;
		background: var(--bg-overlay);
		border-radius: var(--radio-full);
		color: var(--text-primary);
		font-size: var(--texto-s);
		font-weight: 700;
		box-shadow: var(--card-shadow);
		border: 1px solid var(--border-subtle);
		white-space: nowrap;
	}

	.notif-content.success {
		color: var(--accent-green-ink);
	}

	/* Spinners */
	.mini-spinner {
		width: 14px;
		height: 14px;
		border: 2px solid color-mix(in srgb, var(--text-primary) 20%, transparent);
		border-top-color: currentColor;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}



	.user-loading-overlay {
		position: absolute;
		inset: 0;
		background: var(--bg-scrim);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 5;
	}


	/* User Dropdown Enhancements */
	.user-name {
		font-size: var(--texto-base);
		font-weight: 800;
		color: var(--text-primary);
		margin-bottom: 0.1rem;
		display: block;
	}

	.user-email {
		font-size: var(--texto-s);
		color: var(--text-faint);
		word-break: break-all;
		font-weight: 500;
	}


	/* Desktop */
	@media (min-width: 768px) {
		.dashboard-header {
			padding: 1.25rem 2rem;
		}

		.header-left :global(.logo-img) { width: 40px; height: 40px; }
		.logo-title { font-size: var(--titulo-s); }

		.header-right { gap: 0.75rem; }
		
		.header-right :global(.action-btn) {
			width: 40px;
			height: 40px;
		}
		


		.timestamp {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			font-size: var(--texto-s);
			color: var(--text-muted);
		}
	}

	/* Mobile adaptations under 380px */
	@media (max-width: 380px) {
		.header-right :global(.action-btn) {
			width: 38px;
			height: 38px;
		}
	}
</style>