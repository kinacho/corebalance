<script lang="ts">
	import { TRAZOS, type NombreDeIcono } from '$lib/iconos';

	let { nombre }: { nombre: NombreDeIcono } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	width="1.25em"
	height="1.25em"
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	style="flex-shrink: 0; vertical-align: -0.25em"
>
	{@html TRAZOS[nombre]}
</svg>
