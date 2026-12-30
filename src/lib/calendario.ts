/**
 * La cita mensual con la cartera, como fichero `.ics`: lo abre cualquier calendario y no hace falta
 * cuenta, permiso de notificaciones ni servidor.
 *
 * ⚠️ No lleva ni un importe ni el nombre de un fondo. Un calendario se comparte con la familia y con
 * el trabajo, y se ve en la pantalla de bloqueo.
 */
export interface TextosDeLaCita {
	titulo: string;
	detalle: string;
}

/** Pasado el 28 hay meses que no tienen ese día, y esos meses el aviso no sonaría. */
export function diaDeRevision(hoy: Date): number {
	return Math.min(hoy.getDate(), 28);
}

const escapar = (texto: string) => texto.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** El formato parte las líneas a 75 **bytes**, no caracteres: una tilde ocupa dos. */
function plegar(linea: string): string {
	const codificador = new TextEncoder();
	let salida = '';
	let ocupado = 0;
	for (const caracter of linea) {
		const bytes = codificador.encode(caracter).length;
		if (ocupado + bytes > 75) {
			salida += '\r\n ';
			ocupado = 1;
		}
		salida += caracter;
		ocupado += bytes;
	}
	return salida;
}

export function citaMensual(hoy: Date, { titulo, detalle }: TextosDeLaCita): string {
	// Del calendario de quien mira, no de UTC: es el día que tiene delante.
	const primera = new Date(hoy.getFullYear(), hoy.getMonth() + 1, diaDeRevision(hoy));
	const fecha = [primera.getFullYear(), primera.getMonth() + 1, primera.getDate()]
		.map((n) => String(n).padStart(2, '0'))
		.join('');

	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//CoreBalance//corebalance.app//ES',
		'BEGIN:VEVENT',
		// Siempre el mismo: volver a añadirla la mueve de día en vez de dejar dos.
		'UID:revision-mensual@corebalance.app',
		`SEQUENCE:${Math.floor(hoy.getTime() / 60_000)}`,
		`DTSTAMP:${hoy.toISOString().replace(/[-:]|\.\d+/g, '')}`,
		`DTSTART;VALUE=DATE:${fecha}`,
		'RRULE:FREQ=MONTHLY',
		'TRANSP:TRANSPARENT',
		`SUMMARY:${escapar(titulo)}`,
		`DESCRIPTION:${escapar(detalle)}`,
		'URL:https://corebalance.app/dashboard',
		'BEGIN:VALARM',
		'ACTION:DISPLAY',
		`DESCRIPTION:${escapar(titulo)}`,
		'TRIGGER:PT9H',
		'END:VALARM',
		'END:VEVENT',
		'END:VCALENDAR',
		''
	]
		.map(plegar)
		.join('\r\n');
}
