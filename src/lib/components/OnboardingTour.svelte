<script lang="ts">
  import { onDestroy } from "svelte";
  import { driver, type Driver, type DriveStep } from "driver.js";
  import "driver.js/dist/driver.css";
  import { get } from 'svelte/store';
  import { LL } from '$lib/i18n/i18n-svelte';
  import { hayCuentas } from '$lib/respuesta-del-mes';
  import { portfolio } from '$lib/stores/portfolio.svelte';

  /**
   * Tres pasos alrededor de la respuesta del mes: cuál es, de dónde sale y cómo tener la tuya.
   *
   * ⚠️ **Solo sale solo en la cartera de ejemplo.** Con la cartera vacía tapaba «Empieza por tus
   * fondos», que ya lo dice y lleva su botón; ahí ni se ofrece. Con la propia interrumpía a quien
   * entraba a mirar su dinero, y se pide en el pie de página.
   */
  const VISTO = 'corebalance_tour_seen';
  type Paso = DriveStep & {
    element: string;
    /** La pestaña que hay que tener abierta. */
    prepara?: string;
    /** Lo señalado está siempre a la vista, así que la página puede volver arriba, que es donde seguir. */
    arriba?: boolean;
  };

  let abierto: Driver | null = null;

  const cerrar = () => abierto?.destroy();

  /**
   * ⚠️ **Preparar el destino ANTES de que driver.js lo mida.** `onHighlightStarted` corre mientras se
   * calcula el recuadro, con Svelte aún sin aplicar el cambio de pestaña: el globo señalaba a una caja
   * de 0×0. Si algo no llega, el paso sigue adelante en vez de dejar el tutorial colgado.
   *
   * Y colocarlo: driver.js da por visible lo que tapa la cabecera y no lo mueve. Cuánto hueco hay que
   * dejarle lo dice el `scroll-margin-top` de cada destino.
   */
  async function prepararDestino(paso: Paso | undefined) {
    if (!paso) return;
    if (paso.prepara) window.dispatchEvent(new CustomEvent('tour-step', { detail: { target: paso.prepara } }));

    const limite = performance.now() + 900;
    while (performance.now() < limite) {
      const el = document.querySelector(paso.element);
      if (el && el.getBoundingClientRect().height > 0) {
        if (paso.arriba) window.scrollTo({ top: 0, behavior: 'instant' });
        else el.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  /** Sin el pase, el panel devuelve a la portada a quien sale de la demo sin cartera propia. */
  function empezarLaMia() {
    cerrar();
    sessionStorage.setItem('bypassLanding', 'true');
    portfolio.exitDemo();
  }

  function pasosDelTutorial(): Paso[] {
    const t = get(LL).tour;
    const texto = (paso: { title: () => string; description: () => string }) => ({
      title: paso.title(),
      description: paso.description()
    });
    /** Lo que se señala al final es un botón de verdad: pulsarlo cierra el tutorial y hace lo suyo. */
    const alPulsarlo = (el?: Element) => el?.addEventListener('click', cerrar, { once: true });

    return [
      { element: '#tour-que-hago .respuesta', popover: { ...texto(t.steps.answer), side: 'bottom' } },
      {
        // Solo el primer bloque: el panel entero no cabe en un móvil junto a su explicación.
        element: '.composition .block',
        prepara: 'charts',
        popover: { ...texto(t.steps.why), side: 'bottom' }
      },
      // En la demo no hay botón de gestionar: `Header.svelte` lo esconde.
      portfolio.isDemo
        ? {
            element: '#tour-demo-exit',
            prepara: 'assets',
            arriba: true,
            onHighlighted: alPulsarlo,
            popover: {
              ...texto(t.steps.yours),
              side: 'bottom',
              // Los dos botones se llevan el ancho entero.
              showProgress: false,
              prevBtnText: t.btn_keep_looking(),
              doneBtnText: t.btn_start_mine(),
              onPrevClick: cerrar,
              onNextClick: empezarLaMia
            }
          }
        : {
            element: '#tour-manage-btn',
            prepara: 'assets',
            arriba: true,
            onHighlighted: alPulsarlo,
            popover: { ...texto(t.steps.manage), side: 'bottom', align: 'end', onNextClick: cerrar }
          }
    ];
  }

  export async function startTour() {
    if (abierto) return;
    const t = get(LL).tour;
    const pasos = pasosDelTutorial();
    const recorrido = driver({
      showProgress: true,
      progressText: '{{current}} / {{total}}',
      nextBtnText: t.btn_next(),
      prevBtnText: t.btn_prev(),
      doneBtnText: t.btn_done(),
      popoverClass: 'corebalance-tour-theme',
      onNextClick: async () => {
        await prepararDestino(pasos[(recorrido.getActiveIndex() ?? 0) + 1]);
        recorrido.moveNext();
      },
      onPrevClick: async () => {
        await prepararDestino(pasos[(recorrido.getActiveIndex() ?? 0) - 1]);
        recorrido.movePrevious();
      },
      onDestroyed: () => {
        abierto = null;
        // Se da por visto al cerrarlo y no al abrirlo: una recarga a mitad no cuenta.
        try {
          localStorage.setItem(VISTO, 'true');
        } catch {
          // Modo privado del navegador; no vale la pena romper por esto.
        }
      },
      steps: pasos
    });

    abierto = recorrido;
    await prepararDestino(pasos[0]);
    if (abierto === recorrido) recorrido.drive();
  }

  /** Sin precios todavía no hay respuesta, y el primer paso explicaría una pantalla a medio cargar. */
  const listo = $derived(portfolio.isDemo && hayCuentas(portfolio.respuestaDelMes));

  $effect(() => {
    if (!listo || localStorage.getItem(VISTO)) return;
    // Un segundo para que se vea la pantalla antes de oscurecerla.
    const espera = setTimeout(startTour, 1000);
    return () => clearTimeout(espera);
  });

  // driver.js se monta en `document.body`: si el panel se va, él se queda.
  onDestroy(cerrar);
</script>

<style>
  /* driver.js trae su hoja sin capas, así que hay que ganarle con `!important`. */
  :global(.corebalance-tour-theme) {
    max-width: 340px !important;
    padding: 1.25rem !important;
    background: var(--bg-overlay) !important;
    border: 1px solid var(--border-strong) !important;
    border-radius: var(--radio-l) !important;
    box-shadow: var(--card-shadow) !important;
    color: var(--text-primary) !important;
    font-family: inherit !important;
  }

  :global(.corebalance-tour-theme .driver-popover-title) {
    margin-bottom: 0.4rem !important;
    padding-right: 1.5rem !important;
    font-family: var(--fuente-titular) !important;
    font-size: var(--titulo-s) !important;
    font-stretch: 75% !important;
    font-weight: 700 !important;
    line-height: 1.1 !important;
    letter-spacing: -0.02em !important;
    color: var(--text-primary) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-description) {
    font-family: inherit !important;
    font-size: var(--texto-m) !important;
    line-height: 1.5 !important;
    color: var(--text-secondary) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-close-btn) {
    color: var(--text-muted) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-close-btn:hover) {
    color: var(--text-primary) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-footer) {
    margin-top: 1.1rem !important;
  }

  :global(.corebalance-tour-theme .driver-popover-navigation-btns) {
    flex-wrap: wrap !important;
    gap: 0.5rem !important;
  }

  :global(.corebalance-tour-theme .driver-popover-footer button) {
    margin: 0 !important;
  }

  :global(.corebalance-tour-theme .driver-popover-progress-text) {
    color: var(--text-muted) !important;
    font-family: inherit !important;
    font-size: var(--texto-s) !important;
    font-weight: 600 !important;
  }

  :global(.corebalance-tour-theme .driver-popover-prev-btn) {
    border: 1px solid var(--border-strong) !important;
    background: none !important;
    color: var(--text-primary) !important;
    min-height: 2.5rem !important;
    padding: 0 1.1rem !important;
    border-radius: var(--radio-full) !important;
    font-family: inherit !important;
    font-size: var(--texto-m) !important;
    font-weight: 700 !important;
    text-shadow: none !important;
    cursor: pointer !important;
  }

  :global(.corebalance-tour-theme .driver-popover-prev-btn:hover) {
    background: var(--bg-card-hover) !important;
  }

  /* La tinta va aquí, junto a su fondo: `--text-primary` sobre el azul no se lee en claro. */
  :global(.corebalance-tour-theme .driver-popover-next-btn) {
    border: 0 !important;
    background: var(--accent-blue) !important;
    color: var(--text-on-accent) !important;
    min-height: 2.5rem !important;
    padding: 0 1.1rem !important;
    border-radius: var(--radio-full) !important;
    font-family: inherit !important;
    font-size: var(--texto-m) !important;
    font-weight: 700 !important;
    text-shadow: none !important;
    cursor: pointer !important;
  }

  /* La flecha es un triángulo hecho con bordes: solo se pinta el del lado en el que cae. */
  :global(.corebalance-tour-theme .driver-popover-arrow-side-top) {
    border-top-color: var(--border-strong) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-arrow-side-right) {
    border-right-color: var(--border-strong) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-arrow-side-bottom) {
    border-bottom-color: var(--border-strong) !important;
  }

  :global(.corebalance-tour-theme .driver-popover-arrow-side-left) {
    border-left-color: var(--border-strong) !important;
  }

  @media (max-width: 600px) {
    :global(.corebalance-tour-theme) {
      max-width: 90vw !important;
    }
  }
</style>
