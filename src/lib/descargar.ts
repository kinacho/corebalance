/** Entrega un fichero hecho en el navegador. No pasa por ningún servidor. */
export function descargar(nombre: string, contenido: BlobPart, tipo: string): void {
	const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
	const enlace = document.createElement('a');
	enlace.href = url;
	enlace.download = nombre;
	document.body.appendChild(enlace);
	enlace.click();
	enlace.remove();
	URL.revokeObjectURL(url);
}
