import { describe, it, expect } from 'vitest';
import { importFromCSV } from './parsers';
import { tablasHtmlACsv } from './fichero';

/**
 * El «.xls» de Inversis, la plataforma de MyInvestor y de varios bancos. Es una página HTML con dos
 * filas de cabecera. Las cifras son inventadas; la forma, la del fichero.
 */
const CABECERA = `<tr><th colspan="2">Fechas</th><th rowspan="2">Mercado</th><th rowspan="2">Operación</th><th rowspan="2">ISIN</th>
	<th rowspan="2">Valor</th><th rowspan="2">Títulos/Nominal</th><th rowspan="2">Divisa</th><th rowspan="2">Precio Neto</th><th rowspan="2">Importe Neto</th></tr>
	<tr><th>Operación</th><th>Liquidación</th></tr>`;
const fila = (fecha: string, tipo: string, isin: string, titulos: string, precio: string, importe: string, divisa = 'EUR') =>
	`<tr><td>${fecha}</td><td>${fecha}</td><td>FONDOS</td><td>${tipo}</td><td>${isin}</td><td>Fondo ${isin.slice(-4)}</td><td>${titulos}</td><td>${divisa}</td><td>${precio}</td><td>${importe}</td></tr>`;
const importar = (...filas: string[]) => importFromCSV(tablasHtmlACsv(`<table>${CABECERA}${filas.join('')}</table>`));

const A = 'IE00B4L5Y983';
const B = 'IE00B3RBWM25';

describe('Inversis', () => {
	const r = importar(
		fila('10/01/2025', 'SUSCRIPCION', A, '100.000', '10.00', '1000.00'),
		fila('10/03/2025', 'REEMB. POR TRASPASO', A, '100.000', '12.00', '1200.00'),
		fila('13/03/2025', 'SUSC. POR TRASPASO', B, '80.000', '15.00', '1200.00'),
		fila('20/03/2025', 'CUPON', B, '80.000', '0.10', '8.00')
	);

	it('lo reconoce y no lo confunde con otro', () => {
		expect(r.broker).toMatchObject({ id: 'inversis', confidence: 0.97 });
	});

	it('lee «100.000» como cien participaciones y no como cien mil', () => {
		expect(r.transactions?.[0]).toMatchObject({ shares: 100, price: 10 });
	});

	it('el traspaso entra como traspaso, con las dos patas unidas', () => {
		const patas = r.transactions!.filter((t) => t.type.startsWith('TRANSFER'));
		expect(patas.map((t) => t.type)).toEqual(['TRANSFER_OUT', 'TRANSFER_IN']);
		expect(patas[0].transferId).toBeTruthy();
		expect(patas[0].transferId).toBe(patas[1].transferId);
	});

	it('el fondo de origen queda como cerrado y el de destino como posición', () => {
		expect(r.positions).toMatchObject([{ isin: B, shares: 80, avgCost: 15 }]);
		expect(r.cerradas).toMatchObject([{ isin: A, shares: 0 }]);
	});

	it('lo que no es compra ni venta se omite contándolo', () => {
		expect(r.skippedRows).toBe(1);
	});
});

describe('la ruta genérica también entiende un traspaso', () => {
	it('«Traspaso salida» no se queda en compra', () => {
		const r = importFromCSV(
			['Date;ISIN;Name;Type;Shares;Price;Currency', `2025-01-10;${A};Uno;Buy;10;100;EUR`, `2025-02-10;${A};Uno;Switch out;4;110;EUR`].join('\n')
		);
		expect(r.transactions?.map((t) => t.type)).toEqual(['BUY', 'TRANSFER_OUT']);
		expect(r.positions[0].shares).toBe(6);
	});

	it('sin columna de tipo y con todo en positivo, dice que la dirección es supuesta', () => {
		const r = importFromCSV(['Date;ISIN;Name;Shares;Price', `2025-01-10;${A};Uno;10;100`, `2025-02-10;${A};Uno;4;110`].join('\n'));
		expect(r.transactions?.every((t) => t.directionAssumed)).toBe(true);
	});

	it('pero si las ventas van en negativo, el fichero ya la dice', () => {
		const r = importFromCSV(['Date;ISIN;Name;Shares;Price', `2025-01-10;${A};Uno;10;100`, `2025-02-10;${A};Uno;-4;110`].join('\n'));
		expect(r.transactions?.some((t) => t.directionAssumed)).toBe(false);
		expect(r.positions[0].shares).toBe(6);
	});
});
