const MARCA = /^\[?!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]?\s*/;

/**
 * Los avisos de GitHub (`> [!TIP]`): quita la marca y deja la cita con la clase `aviso`.
 *
 * mdsvex no conoce esa sintaxis y la pintaba en crudo. Va el primero de la cadena para que la
 * marca tampoco cuente como palabra ni se cuele en las respuestas del schema FAQPage.
 *
 * @returns {(tree: any) => void}
 */
export function remarkAvisos() {
	return (tree) => {
		/** @param {any} node */
		const walk = (node) => {
			if (node.type === 'blockquote') quitarMarca(node);
			if (Array.isArray(node.children)) node.children.forEach(walk);
		};
		walk(tree);
	};
}

/** @param {any} cita */
function quitarMarca(cita) {
	const parrafo = cita.children[0];
	const primero = parrafo?.children?.[0];
	// Según el analizador, `[!TIP]` llega como texto o como referencia a un enlace que no existe.
	const texto = primero?.type === 'linkReference' ? primero.children[0] : primero;
	if (texto?.type !== 'text' || !MARCA.test(texto.value)) return;

	texto.value = texto.value.replace(MARCA, '');
	if (!texto.value) parrafo.children.shift();
	const siguiente = parrafo.children[0];
	if (siguiente?.type === 'text') siguiente.value = siguiente.value.trimStart();
	if (!parrafo.children.length) cita.children.shift();
	cita.data = { ...cita.data, hProperties: { className: ['aviso'] } };
}
