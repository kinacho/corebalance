/**
 * Utilidades de bajo nivel para parseo de CSV sin dependencias externas.
 * Soporta formatos europeos (separador decimal = coma) y americanos (separador decimal = punto).
 */

import type { ColumnRole, ColumnAnalysis, MappingConfig, CSVBlock, Motivo, SkippedDetail } from './types';

/** Detecta el delimitador principal del CSV (coma, punto y coma, o tabulador) */
export function detectDelimiter(text: string): string {
	const firstLines = text.split('\n').slice(0, 5).join('\n');
	
	const counts: Record<string, number> = { ';': 0, ',': 0, '\t': 0 };
	
	// Contar delimitadores fuera de campos entrecomillados
	let inQuotes = false;
	for (const char of firstLines) {
		if (char === '"') { inQuotes = !inQuotes; continue; }
		if (!inQuotes && char in counts) {
			counts[char]++;
		}
	}
	
	// El punto y coma es muy común en CSVs europeos (DEGIRO, MyInvestor)
	if (counts[';'] > counts[','] && counts[';'] > counts['\t']) return ';';
	if (counts['\t'] > counts[','] && counts['\t'] > counts[';']) return '\t';
	return ',';
}

/** Parsea una línea de CSV respetando campos entrecomillados */
export function parseCSVLine(line: string, delimiter: string): string[] {
	const fields: string[] = [];
	let current = '';
	let inQuotes = false;
	
	for (let i = 0; i < line.length; i++) {
		const char = line[i];
		
		if (char === '"') {
			if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
				// Escaped quote
				current += '"';
				i++;
			} else {
				inQuotes = !inQuotes;
			}
		} else if (char === delimiter && !inQuotes) {
			fields.push(current.trim());
			current = '';
		} else {
			current += char;
		}
	}
	
	fields.push(current.trim());
	return fields;
}

/** Detecta si la primera fila de un CSV es una cabecera comparando tipos con las filas siguientes */
export function detectHeaderRow(rows: string[][]): { hasHeader: boolean; headerRowIndex: number } {
	if (rows.length < 2) return { hasHeader: true, headerRowIndex: 0 };

	const firstRow = rows[0];
	const dataRows = rows.slice(1, Math.min(rows.length, 6));

	let headerTextCols = 0;
	let numericOrDateCols = 0;

	const numCols = Math.max(...rows.slice(0, 5).map(r => r.length));

	for (let colIdx = 0; colIdx < numCols; colIdx++) {
		const firstVal = firstRow[colIdx] || '';
		const dataVals = dataRows.map(r => r[colIdx] || '').filter(v => v.trim().length > 0);

		if (dataVals.length === 0) continue;

		// Verificar si el primer elemento parece texto de cabecera no numérico
		const isFirstValNumber = looksLikeNumericValue(firstVal);
		const isFirstValDate = looksLikeDateValue(firstVal);
		const isFirstValHeaderText = firstVal.trim().length > 0 && !isFirstValNumber && !isFirstValDate;

		// Contar tipos de datos subsiguientes
		let dataNumbers = 0;
		let dataDates = 0;
		for (const val of dataVals) {
			if (looksLikeNumericValue(val)) dataNumbers++;
			if (looksLikeDateValue(val)) dataDates++;
		}

		const isDataNumericOrDate = (dataNumbers / dataVals.length > 0.6) || (dataDates / dataVals.length > 0.6);

		if (isFirstValHeaderText && isDataNumericOrDate) {
			headerTextCols++;
		}
		if (isDataNumericOrDate) {
			numericOrDateCols++;
		}
	}

	// Heurística: si encontramos columnas con texto arriba y números/fechas abajo,
	// o si al menos la mitad de las columnas con números tienen texto en la primera fila.
	const hasHeader = headerTextCols > 0 || (headerTextCols >= numericOrDateCols / 2 && numericOrDateCols > 0);
	return { hasHeader, headerRowIndex: 0 };
}

/** Parsea el contenido completo del CSV en bloques de tablas según la estructura detectada */
export function parseCSVBlocks(text: string): CSVBlock[] {
	const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
	const lines = normalized.split('\n').filter(l => l.trim().length > 0);
	
	if (lines.length === 0) return [];
	
	const delimiter = detectDelimiter(normalized);
	
	// 1. Estrategia A (Prefijo de Sección / Estilo IBKR)
	let strategyACount = 0;
	const parsedLines = lines.map(line => parseCSVLine(line, delimiter));
	for (const row of parsedLines) {
		if (row.length >= 2) {
			const marker = row[1].toLowerCase();
			if (marker === 'header' || marker === 'data' || marker === 'total' || marker === 'subtotal') {
				strategyACount++;
			}
		}
	}
	
	const isStrategyA = strategyACount >= 3 && strategyACount >= parsedLines.length * 0.2;
	
	if (isStrategyA) {
		const blockMap = new Map<string, { headers: string[]; rows: string[][] }>();
		for (const row of parsedLines) {
			if (row.length >= 2) {
				const sectionName = row[0].trim();
				const marker = row[1].toLowerCase();
				if (sectionName && (marker === 'header' || marker === 'data')) {
					const fields = row.slice(2);
					if (marker === 'header') {
						if (!blockMap.has(sectionName)) {
							blockMap.set(sectionName, { headers: fields, rows: [] });
						} else {
							blockMap.get(sectionName)!.headers = fields;
						}
					} else if (marker === 'data') {
						let block = blockMap.get(sectionName);
						if (!block) {
							block = { headers: [], rows: [] };
							blockMap.set(sectionName, block);
						}
						block.rows.push(fields);
					}
				}
			}
		}
		
		const blocks: CSVBlock[] = [];
		for (const [name, data] of blockMap.entries()) {
			if (data.headers.length > 0 || data.rows.length > 0) {
				blocks.push({
					name,
					headers: data.headers,
					rows: data.rows
				});
			}
		}
		return blocks;
	}
	
	// 2. Estrategia B (Bloques por saltos de línea en blanco)
	const segments = normalized.split(/\n\s*\n/).filter(s => s.trim().length > 0);
	const blocks: CSVBlock[] = [];
	let blockIndex = 1;
	
	for (const segment of segments) {
		const segmentLines = segment.split('\n').filter(l => l.trim().length > 0);
		if (segmentLines.length === 0) continue;
		
		const segDelimiter = detectDelimiter(segment);
		const parsedRows = segmentLines.map(line => parseCSVLine(line, segDelimiter));
		
		const { hasHeader, headerRowIndex } = detectHeaderRow(parsedRows);
		
		let headers: string[] = [];
		let rows: string[][] = [];
		
		if (hasHeader && parsedRows.length > 0) {
			headers = parsedRows[headerRowIndex].map(h => h.trim());
			rows = parsedRows.slice(headerRowIndex + 1);
		} else {
			const numCols = Math.max(...parsedRows.map(r => r.length));
			headers = Array.from({ length: numCols }, (_, i) => cabeceraInventada(i));
			rows = parsedRows;
		}
		
		blocks.push({
			name: `Bloque ${blockIndex++}`,
			headers,
			rows
		});
	}
	
	return blocks;
}

/**
 * El nombre de una columna que no trae el suyo. De él sale la huella con la que se recuerda un mapeo
 * guardado, así que no se traduce aquí: lo hace `ColumnMapper.svelte` al pintarlo.
 */
export const cabeceraInventada = (indice: number) => `Columna ${indice + 1}`;

/** Parsea el contenido completo del CSV a un array de filas detectando cabeceras de forma inteligente */
export function parseCSV(text: string): { headers: string[]; rows: string[][]; delimiter: string } {
	const delimiter = detectDelimiter(text);
	const blocks = parseCSVBlocks(text);
	if (blocks.length === 0) {
		return { headers: [], rows: [], delimiter };
	}
	
	// Buscar el bloque más relevante: "Trades", "Positions" o el que tenga más filas/columnas, o simplemente el primero.
	let bestBlock = blocks[0];
	for (const block of blocks) {
		const lowerName = block.name.toLowerCase();
		if (lowerName === 'trades' || lowerName === 'positions') {
			bestBlock = block;
			break;
		}
	}
	
	return {
		headers: bestBlock.headers,
		rows: bestBlock.rows,
		delimiter
	};
}

/**
 * Parsea un número con formato europeo o americano.
 * Ejemplos:
 *   "1.234,56"  → 1234.56 (formato europeo)
 *   "1,234.56"  → 1234.56 (formato americano)
 *   "1234.56"   → 1234.56
 *   "1234,56"   → 1234.56
 *   "-150,00"   → -150.00
 */
export function parseNumber(value: string): number {
	if (!value || typeof value !== 'string') return 0;
	
	let cleaned = value.trim();
	
	// Eliminar símbolos de moneda, letras y espacios (ej: "560 EUR" -> "560")
	cleaned = cleaned.replace(/[^\d.,-]/g, '');
	
	if (cleaned === '' || cleaned === '-') return 0;
	
	// Detectar formato: si hay coma después del último punto, es europeo
	const lastComma = cleaned.lastIndexOf(',');
	const lastDot = cleaned.lastIndexOf('.');
	const puntos = (cleaned.match(/\./g) || []).length;
	const comas = (cleaned.match(/,/g) || []).length;

	if (lastComma === -1 && puntos > 1) {
		// Solo puntos y más de uno: son separadores de miles europeos («12.345.678»).
		// Con un solo punto es ambiguo («12.345» puede ser decimal americano) y se deja como
		// está, que es lo que hace el resto de la app con los precios de Yahoo.
		cleaned = cleaned.replace(/\./g, '');
	} else if (lastComma > lastDot) {
		/**
		 * Formato europeo: 1.234,56 → quitar puntos, reemplazar coma por punto.
		 *
		 * ⚠️ Esta rama atrapa **también** el caso «solo coma, sin punto», porque `lastDot`
		 * vale −1 y cualquier posición de coma es mayor. Aquí había debajo una rama para ese
		 * caso con la heurística «más de dos cifras tras la coma son miles americanos», y era
		 * **inalcanzable**. Se ha borrado en lugar de rescatarla, y el motivo importa: al
		 * hacerla alcanzable, **tres tests con CSV reales de bróker fallaron**. En los
		 * ficheros que esta app importa, «1,835» son 1,835 participaciones —los títulos se
		 * expresan con tres o más decimales— y no mil ochocientos treinta y cinco. La coma
		 * sola siempre es decimal europeo, y el caso americano llega con punto («1,234.56»),
		 * que sí distingue la rama de abajo.
		 *
		 * ⚠️ Lo anterior vale para **una** coma. Con dos o más la lectura europea es
		 * imposible —ningún decimal lleva dos comas—, así que son separadores de miles
		 * americanos sin parte decimal («1,234,567»). Aquí había un `.replace(',', '.')`
		 * **sin bandera global**, que sustituía solo la primera y dejaba el resto dentro:
		 * `parseFloat('1.234,567')` corta en la coma y devuelve **1,234** por 1.234.567,
		 * seis órdenes de magnitud, en silencio. Nótese que esto NO reabre la heurística
		 * borrada: aquella decidía sobre la coma única, que sigue siendo decimal.
		 */
		if (comas > 1) {
			cleaned = cleaned.replace(/,/g, '');
		} else {
			cleaned = cleaned.replace(/\./g, '').replace(',', '.');
		}
	} else if (lastDot > lastComma) {
		// Formato americano: 1,234.56 → quitar comas
		cleaned = cleaned.replace(/,/g, '');
	}
	
	const result = parseFloat(cleaned);
	return isNaN(result) ? 0 : result;
}

/**
 * Un número escrito siempre a la americana, que es como los escribe Interactive Brokers.
 *
 * `parseNumber` lee «1,200» como 1,2 porque en los demás brókers la coma sola es decimal. En
 * los ficheros de IBKR el decimal es un punto en cualquier idioma, así que ahí son mil
 * doscientas acciones: entraban divididas entre mil, sin una sola fila descartada.
 */
export function parseNumeroAmericano(value: string): number {
	const limpio = (value ?? '').trim();
	return parseNumber(/^-?\d{1,3}(,\d{3})+$/.test(limpio) ? limpio.replace(/,/g, '') : limpio);
}

/**
 * Pasa un texto a minúsculas y le quita los acentos.
 *
 * ⚠️ Existe porque esta normalización estaba disponible **solo para cabeceras**, y los
 * parsers comparan también **valores** contra literales escritos sin acento. El detector
 * de MyInvestor hacía `tipoOp.includes('suscripcion')` sobre un `toLowerCase()` a secas,
 * así que «Suscripción» —tal y como lo escribe MyInvestor— no casaba nunca y cada
 * suscripción se descartaba como «tipo de operación no reconocido».
 */
export function normalizeText(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '') // quitar acentos
		.trim();
}

/** Normaliza una cabecera para comparación flexible (lowercase, sin acentos, sin espacios extra) */
export function normalizeHeader(header: string): string {
	return normalizeText(header)
		.replace(/[^a-z0-9]/g, ' ')      // solo alfanuméricos
		.replace(/\s+/g, ' ')
		.trim();
}

/** Busca un campo en una fila usando múltiples nombres posibles para la cabecera */
export function findField(headers: string[], row: string[], ...possibleNames: string[]): string {
	const normalizedHeaders = headers.map(normalizeHeader);
	
	for (const name of possibleNames) {
		const normalized = normalizeHeader(name);
		const idx = normalizedHeaders.indexOf(normalized);
		if (idx !== -1 && idx < row.length) {
			return row[idx];
		}
	}
	
	// Búsqueda parcial (contiene)
	for (const name of possibleNames) {
		const normalized = normalizeHeader(name);
		const idx = normalizedHeaders.findIndex(h => h.includes(normalized));
		if (idx !== -1 && idx < row.length) {
			return row[idx];
		}
	}
	
	return '';
}

/** Valida que un ISIN tiene el formato correcto (2 letras + 9 alfanuméricos + 1 dígito control) */
export function isValidISIN(value: string): boolean {
	return /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(value.trim().toUpperCase());
}

/** Extrae un ISIN de un string que puede contener más texto */
export function extractISIN(text: string): string | null {
	const match = text.match(/\b([A-Z]{2}[A-Z0-9]{9}[0-9])\b/i);
	return match ? match[1].toUpperCase() : null;
}

/**
 * Parsea la fecha de una operación de bróker. **El único parseo de fechas del subsistema.**
 *
 * ⚠️ Había tres copias divergentes y ninguna era correcta del todo:
 *
 * - `parseDegiroDate` leía **cualquier** fecha de tres partes como día-primero, así que
 *   un `2024-05-13` en ISO salía como día 2024 / mes 5 / año 13. Su respaldo `Date.parse`
 *   solo se alcanzaba con un número de partes distinto de tres, o sea que era inalcanzable
 *   justo para el formato que pretendía rescatar. Y MyInvestor reutilizaba ese parser,
 *   con lo que heredaba el fallo para los CSV en ISO de Inversis/Renta 4/Bankinter.
 * - Trading 212, Interactive Brokers y la ruta genérica usaban `new Date(str)` a pelo,
 *   que lee `10/01/2024` como **1 de octubre** (criterio americano) y devuelve
 *   `Invalid Date` con `15/01/2024`.
 *
 * Por qué importa tanto una fecha: `reduceTransactionsToPositions()` ordena por fecha
 * antes de aplicar el coste medio, y una venta procesada **antes** que su compra no
 * encuentra posición y se descarta. Es decir, una fecha mal leída no da un error: da una
 * cartera con más títulos de los que existen y un coste medio que nunca ocurrió, que es
 * exactamente lo que después alimenta al libro mayor y a la estimación de IRPF.
 *
 * ⚠️ Devuelve `null` en vez de `new Date()` cuando no entiende la entrada. Sustituir por
 * «hoy» era la otra mitad del problema: inventaba una fecha plausible que barajaba el
 * orden igual, y en silencio. Con `null`, el llamante descarta la fila y el motivo sale
 * en `skippedDetails`.
 */
export function parseBrokerDate(dateStr: string, timeStr?: string): Date | null {
	const trimmed = (dateStr || '').trim();
	if (!trimmed) return null;

	// Separar la fecha de una hora pegada: «2024-01-15 10:30:00», «15/01/2024, 10:30»
	const [datePart, ...resto] = trimmed.split(/[\s,]+/);
	const parts = datePart.split(/[-/.]/);

	let year: number;
	let month: number;
	let day: number;

	if (parts.length === 3) {
		const [a, b, c] = parts.map(p => parseInt(p, 10));
		if ([a, b, c].some(n => isNaN(n))) return null;

		if (parts[0].length === 4) {
			// ISO: YYYY-MM-DD
			year = a;
			month = b - 1;
			day = c;
		} else if (b > 12 && a <= 12) {
			// El segundo campo no puede ser un mes y el primero sí: MM/DD/YYYY americano.
			// Es la única desambiguación posible sin saber de qué bróker viene el fichero;
			// en todo lo demás se asume día-primero, que es lo que exportan los europeos.
			month = a - 1;
			day = b;
			year = c;
		} else {
			day = a;
			month = b - 1;
			year = c;
		}
		if (year < 100) year += 2000;
	} else {
		const ts = Date.parse(trimmed);
		return isNaN(ts) ? null : new Date(ts);
	}

	if (month < 0 || month > 11 || day < 1 || day > 31) return null;

	let hours = 0;
	let minutes = 0;
	let seconds = 0;
	const horaStr = (timeStr && timeStr.trim()) || resto.join(' ');
	const t = horaStr.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
	if (t) {
		hours = parseInt(t[1], 10);
		minutes = parseInt(t[2], 10);
		seconds = t[3] ? parseInt(t[3], 10) : 0;
	}

	const parsed = new Date(year, month, day, hours, minutes, seconds);
	// `new Date(2024, 1, 31)` no falla: desborda al 2 de marzo. Un 31 de febrero en un CSV
	// es un fichero corrupto, y vale más descartar la fila que inventarle otro día.
	if (parsed.getFullYear() !== year || parsed.getMonth() !== month || parsed.getDate() !== day) {
		return null;
	}
	return parsed;
}

/**
 * Crea una función `skipRow` con estado compartido para tracking de filas omitidas.
 * Elimina la duplicación de esta lógica en cada parser de bróker.
 *
 * ⚠️ **No devuelve contador, y esa ausencia es el arreglo.** Antes exponía
 * `get skipped()`, un getter, y los seis parsers lo **desestructuraban**
 * (`const { skipRow, skipped: _skipped } = createSkipRow()`). Desestructurar evalúa
 * el getter una sola vez, en ese instante, así que capturaban el 0 inicial y
 * `ImportResult.skippedRows` valía **siempre 0** por muchas filas que se tiraran.
 * Consecuencia visible: el aviso «se han omitido N filas» de `ImportModal` y su panel
 * de motivos por fila —traducidos y funcionando— no se mostraron jamás, de modo que
 * todos los demás fallos de estos parsers eran además invisibles.
 *
 * El contador y el array eran **el mismo estado escrito dos veces**; la longitud del
 * array no se puede congelar, así que se ha borrado el contador en vez de convertirlo
 * en función. Los llamantes hacen `skipped: skippedDetails.length` al construir su
 * resultado, que se evalúa cuando toca.
 *
 * @example
 * const { skipRow, skippedDetails } = createSkipRow();
 * // …
 * return { positions, warnings, skipped: skippedDetails.length, skippedDetails };
 */
export function createSkipRow() {
	const skippedDetails: SkippedDetail[] = [];

	function skipRow(rowIdx: number, row: string[], reason: Motivo): void {
		skippedDetails.push({
			rowNumber: rowIdx + 1,
			preview: row.filter(Boolean).slice(0, 3).join(' | '),
			reason,
		});
	}

	return { skipRow, skippedDetails };
}


/** Normaliza códigos y símbolos de divisa comunes a formato estándar ISO de 3 letras */
export function normalizeCurrency(value: string): string | null {
	const v = value.trim().toUpperCase();
	if (!v) return null;
	if (/^[A-Z]{3}$/.test(v)) return v;
	// ⚠️ Las alternativas de texto iban en minúscula (`eur`, `usd`, `gbp`) sobre un valor
	// que ya se ha pasado a mayúsculas, así que **no podían casar nunca**: solo funcionaban
	// los símbolos. «Euro» o «Dólares USD» se devolvían tal cual, o sea un código de divisa
	// inválido colándose en la cartera.
	if (/€|EUR/.test(v)) return 'EUR';
	if (/\$|USD/.test(v)) return 'USD';
	if (/£|GBP/.test(v)) return 'GBP';
	/**
	 * ⚠️ Aquí había un `return v` que devolvía **cualquier cosa** tal cual, y eso tenía
	 * dos consecuencias de distinto tamaño.
	 *
	 * La pequeña: un texto que no es una divisa —«Euros», «Dólar»— entraba en la
	 * cartera como si fuera un código ISO. Los llamantes de `parsers.ts` ya rematan con
	 * `|| 'EUR'`, así que devolver `null` les da el valor por defecto, que es lo que
	 * querían.
	 *
	 * La grande: `analyzeColumns` usa esta función como **detector**
	 * (`normalizeCurrency(val) !== null`), y con el `return v` decía que sí a
	 * absolutamente todo. Así que **cada columna no vacía de cualquier CSV sumaba 0,4
	 * al rol de divisa** —por encima del umbral de 0,25 del mapeo automático—, y la
	 * primera columna del fichero podía acabar mapeada como divisa sin que nada
	 * chirriara. Un detector que nunca dice que no es un detector roto.
	 */
	return null;
}

/** Comprueba si una cadena de texto tiene la forma estructural de un ISIN */
export function looksLikeIsinValue(value: string): boolean {
	const v = value.trim().toUpperCase();
	if (!/^[A-Z0-9]{12}$/.test(v)) return false;
	if (!/^[A-Z]{2}/.test(v)) return false;
	return true;
}

/** Comprueba si una cadena de texto tiene la forma estructural de un Ticker */
export function looksLikeTickerValue(value: string): boolean {
	const v = value.trim().toUpperCase();
	if (!v) return false;
	if (!/^[A-Z0-9.\-]+$/.test(v)) return false;
	if (v.length > 8) return false;
	if (looksLikeIsinValue(v)) return false;
	if (/^[0-9.,\-]+$/.test(v)) return false; // No debe ser un número puro
	if (!/[A-Z]/.test(v)) return false; // Debe tener al menos una letra
	return true;
}

/** Comprueba si una cadena de texto parece un valor numérico */
export function looksLikeNumericValue(value: string): boolean {
	const v = value.trim();
	if (!v) return false;
	return /^[+-]?[\d.,\s$€£¥]+$/.test(v);
}

/** Comprueba si una cadena de texto parece representar una fecha */
export function looksLikeDateValue(value: string): boolean {
	const v = value.trim();
	if (!v) return false;
	if (/^[a-fA-F0-9]{16,40}$/.test(v)) return false; // Evitar hashes alfanuméricos largos
	if (/^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}(\s+\d{2}:\d{2}(:\d{2})?)?$/.test(v)) return true;
	/**
	 * ⚠️ Un número suelto no es una fecha, y hay que decirlo explícitamente porque
	 * `Date.parse` opina lo contrario: `Date.parse('10')` devuelve un instante válido
	 * —el 1 de octubre de 2001— y `Date.parse('2026')` también. Sin este corte,
	 * **cualquier columna numérica puntuaba 0,5 como fecha**, por encima del umbral del
	 * mapeo automático, de modo que la columna de participaciones podía acabar mapeada
	 * como la fecha de la operación. Y eso no da error en ninguna parte: da una cartera
	 * con las cantidades en el sitio equivocado.
	 */
	if (/^[+-]?[\d.,\s]+$/.test(v)) return false;
	const ts = Date.parse(v);
	return !isNaN(ts);
}

/** Analiza las columnas de un CSV para calcular probabilidades de rol por columna */
export function analyzeColumns(headers: string[], rows: string[][]): ColumnAnalysis[] {
	const sampleRows = rows.slice(0, 50);
	const numCols = headers.length;

	return headers.map((header, colIdx) => {
		const normalized = normalizeHeader(header);
		const sampleValues = sampleRows.map(r => r[colIdx] || '').filter(v => v.trim().length > 0);

		const scores: Record<ColumnRole, number> = {
			isin: 0,
			ticker: 0,
			name: 0,
			quantity: 0,
			price: 0,
			currency: 0,
			date: 0,
			type: 0,
			ignored: 0
		};

		if (sampleValues.length > 0) {
			// 1. ISIN
			let isinCount = 0;
			for (const val of sampleValues) {
				if (looksLikeIsinValue(val)) isinCount++;
			}
			const isinRatio = isinCount / sampleValues.length;
			let isinScore = 0;
			if (normalized.includes('isin')) isinScore += 0.6;
			if (isinRatio > 0.8) isinScore += 0.4;
			scores.isin = isinScore;

			// 2. Ticker
			let tickerCount = 0;
			for (const val of sampleValues) {
				if (looksLikeTickerValue(val)) tickerCount++;
			}
			const tickerRatio = tickerCount / sampleValues.length;
			let tickerScore = 0;
			if (/\b(ticker|symbol|simbolo|sym|epic|codigo|code)\b/i.test(normalized)) tickerScore += 0.5;
			if (tickerRatio > 0.8) tickerScore += 0.5;
			scores.ticker = tickerScore;

			// 3. Cantidad
			let numCount = 0;
			for (const val of sampleValues) {
				if (looksLikeNumericValue(val)) numCount++;
			}
			const numRatio = numCount / sampleValues.length;
			let qtyScore = 0;
			/**
			 * ⚠️ `amount` e `importe` estaban aquí **y** en la lista de precio, así que una
			 * columna de importes competía por los dos roles a la vez: puntuaba 0,9 como
			 * cantidad y 0,8 como precio. En un extracto de fondos sin columna de
			 * participaciones reconocible, «Importe» ganaba el rol de cantidad y el dinero
			 * entraba en la cartera como si fueran títulos. Son dinero, no unidades: se
			 * quedan solo en la lista de precio.
			 */
			if (/\b(shares|quantity|cantidad|participaciones|units|unidades|posicion|position|size|tamaño|volumen|volume|titulos|acciones|antal|fiat|n|no|num)\b/i.test(normalized)) qtyScore += 0.5;
			if (numRatio > 0.8) qtyScore += 0.4;
			/**
			 * ⚠️ Columnas que son números pero **nunca** son títulos. Sin esto todas
			 * puntúan 0,40 sólo por ser numéricas —lote, resultado, rentabilidad, días de
			 * antigüedad— y en un fichero cuya columna de participaciones no se llame así,
			 * el número de lote o el porcentaje de rentabilidad pueden acabar mapeados como
			 * cantidad. Eso no da error: pone la cifra equivocada en la cartera.
			 */
			if (/\b(pct|porcentaje|percent|rentabilidad|return|yield|resultado|result|ganancia|perdida|profit|loss|dias|days|antiguedad|lote|lot|id|orden|order|referencia|reference)\b/i.test(normalized)) {
				qtyScore -= 0.35;
			}
			scores.quantity = Math.max(0, qtyScore);

			// 4. Precio
			let priceScore = 0;
			if (/\b(price|precio|avg|average|cost|coste|valor|value|importe|monto|amount|kurs)\b/i.test(normalized)) priceScore += 0.5;
			if (numRatio > 0.8) priceScore += 0.3;
			const currencySymbolCount = sampleValues.filter(v => /[\$€£]/.test(v)).length;
			if (currencySymbolCount / sampleValues.length > 0.5) priceScore += 0.2;

			/**
			 * ⚠️ **Aquí el rol `price` significa «coste de adquisición», no «cuánto vale
			 * hoy», y sin distinguirlos el precio se quedaba sin mapear.** Medido con un
			 * CSV de aportaciones por lotes que trae las dos cosas: `precio_medio_eur` y
			 * `valor_mercado_eur` puntuaban **0,80 las dos** —`valor` está en la lista de
			 * arriba—, y `suggestMappingFromAnalysis` descarta los empates de menos de 0,1
			 * devolviendo `-1`. Resultado: `avgCost` sin mapear, o sea **el activo entra en
			 * la cartera con coste 0, como si fuera gratis**, con un beneficio inventado
			 * del 100 % y una plusvalía fiscal por el valor íntegro.
			 *
			 * Así que la valoración actual se penaliza y el coste de compra se premia. No
			 * basta con premiar: mientras las dos sigan a la misma distancia, el empate se
			 * mantiene y el campo se queda vacío igual.
			 */
			if (/\b(mercado|market|valoracion|valuation|actual|current|hoy|today|liquidativo|nav)\b/i.test(normalized)) {
				priceScore -= 0.45;
			}
			if (/\b(medio|media|average|avg|compra|purchase|adquisicion|acquisition|coste|cost)\b/i.test(normalized)) {
				priceScore += 0.25;
			}
			scores.price = Math.max(0, priceScore);

			// 5. Divisa
			let curCount = 0;
			for (const val of sampleValues) {
				/**
				 * ⚠️ **La celda tiene que *ser* una divisa, no contenerla.**
				 * `normalizeCurrency` busca `EUR` dentro del texto —lo necesita para
				 * entender «Dólares USD»—, así que un nombre de fondo como «iShares
				 * Developed World Index Fund (IE) Class S Acc **EUR**» daba positivo y la
				 * columna del nombre se mapeaba como divisa. Es la misma familia del
								 * defecto que ya se documenta en `normalizeCurrency`: un detector
				 * demasiado generoso no informa de nada.
				 *
				 * Un código de divisa, un símbolo o su nombre caben de sobra en doce
				 * caracteres; un nombre de producto, no.
				 */
				if (val.trim().length <= 12 && normalizeCurrency(val) !== null) curCount++;
			}
			const curRatio = curCount / sampleValues.length;
			let curScore = 0;
			if (/\b(currency|divisa|cur|moneda|valuta)\b/i.test(normalized)) curScore += 0.6;
			if (curRatio > 0.8) curScore += 0.4;
			scores.currency = curScore;

			// 6. Nombre
			let textCount = 0;
			for (const val of sampleValues) {
				const v = val.trim();
				if (v.length > 3 && !looksLikeIsinValue(v) && !looksLikeTickerValue(v) && !looksLikeNumericValue(v)) {
					textCount++;
				}
			}
			const textRatio = textCount / sampleValues.length;
			let nameScore = 0;
			/**
			 * ⚠️ `fondo` y `fund` no estaban en esta lista, y por eso la columna con el
			 * nombre del fondo no ganaba: puntuaba 0,50 sólo por el ratio de texto, igual
			 * que la columna `indice` («MSCI World»), y el empate dejaba el nombre sin
			 * mapear — la posición entraba en la cartera llamándose por su ISIN.
			 */
			if (/\b(name|nombre|producto|product|descripcion|description|asset|activo|security|instrumento|instrument|vardepapper|fondo|fund|isin fondo)\b/i.test(normalized)) nameScore += 0.5;
			if (textRatio > 0.6) nameScore += 0.5;
			/**
			 * Y el índice de referencia no es el nombre del activo: dos fondos distintos
			 * pueden seguir el mismo, así que mapearlo como nombre fusiona posiciones
			 * distintas bajo una etiqueta común.
			 */
			if (/\b(indice|index|benchmark|categoria|category)\b/i.test(normalized)) nameScore -= 0.4;
			scores.name = Math.max(0, nameScore);

			// 7. Fecha
			let dateCount = 0;
			for (const val of sampleValues) {
				if (looksLikeDateValue(val)) dateCount++;
			}
			const dateRatio = dateCount / sampleValues.length;
			let dateScore = 0;
			if (/\b(date|fecha|datum|tijd|time|hora|timestamp)\b/i.test(normalized)) dateScore += 0.5;
			if (dateRatio > 0.8) dateScore += 0.5;

			/**
			 * ⚠️ **Un fichero puede traer dos columnas de fecha, y elegir la equivocada —o
			 * ninguna— es lo que impide que la cartera tenga historia.** Medido con un CSV
			 * de aportaciones por lotes: `fecha_fiscal` (la de cada compra) y
			 * `fecha_valoracion` (el día en que se sacó el informe) puntuaban **1,00 las
			 * dos**, así que el empate dejaba `date` sin mapear y las veinticinco
			 * operaciones perdían su fecha. Sin fecha no hay libro de operaciones, y sin
			 * libro la reconstrucción del patrimonio no puede ir hacia atrás: todo el
			 * pasado queda marcado como estimado.
			 *
			 * Dos desempates, y el segundo es el bueno porque no depende del idioma ni de
			 * cómo se llame la columna: **una columna de fechas con un solo valor distinto
			 * no es la fecha de la operación**. La del informe es la misma en todas las
			 * filas; la de la compra cambia con cada lote.
			 */
			if (/\b(valoracion|valuation|extracto|informe|report|descarga|download|consulta|actualizacion|snapshot)\b/i.test(normalized)) {
				dateScore -= 0.4;
			}
			if (dateRatio > 0.8 && sampleValues.length > 2) {
				const distintas = new Set(sampleValues.map((v) => v.trim())).size;
				if (distintas === 1) dateScore -= 0.45;
			}
			scores.date = Math.max(0, dateScore);

			// 8. Tipo de operación (BUY/SELL)
			let typeCount = 0;
			for (const val of sampleValues) {
				const v = val.trim().toLowerCase();
				if (v === 'buy' || v === 'sell' || v === 'compra' || v === 'venta' || v === 'suscripcion' || v === 'reembolso' || v === 'trade' || v === 'deposit' || v === 'withdrawal' || v === 'staking' || v === 'transfer' || v === 'kop' || v === 'salj') {
					typeCount++;
				}
			}
			const typeRatio = typeCount / sampleValues.length;
			let typeScore = 0;
			if (/\b(type|tipo|action|operation|operacion|event|eventos|category|categoria|transaction type|activity|typ av transaktion|transaktie|buy\s*sell|buy|sell|direction)\b/i.test(normalized)) typeScore += 0.5;
			if (typeRatio > 0.4) typeScore += 0.5;
			scores.type = typeScore;

			// 9. Heurística para columnas descriptivas con '@' (ej. Saxo Bank, DEGIRO)
			let atCount = 0;
			for (const val of sampleValues) {
				if (/@/.test(val) && /\b(buy|sell|koop|verkoop|kop|salj|compra|venta)\b/i.test(val)) {
					atCount++;
				}
			}
			if (atCount > 0) {
				scores.quantity = Math.max(scores.quantity, 0.85);
				scores.price = Math.max(scores.price, 0.85);
				scores.type = Math.max(scores.type, 0.8);
			}
		}

		return {
			index: colIdx,
			header,
			normalizedHeader: normalized,
			sampleValues,
			roleScores: scores
		};
	});
}

/** Sugiere un MappingConfig óptimo basado en las puntuaciones del análisis de columnas */
export function suggestMappingFromAnalysis(analysis: ColumnAnalysis[]): MappingConfig {
	const pickBest = (role: ColumnRole): number => {
		const candidates = analysis
			.map(col => ({ index: col.index, score: col.roleScores[role] ?? 0 }))
			.filter(c => c.score > 0.25)
			.sort((a, b) => b.score - a.score);

		if (!candidates.length) return -1;

		const [best, second] = candidates;
		if (second && best.score - second.score < 0.1) {
			// Empate o muy similar -> forzar confirmación manual
			return -1;
		}

		return best.index;
	};

	return {
		// ⚠️ `-1` es «no lo sé» y obliga a elegirla. Caía en la primera columna del fichero, que
		// suele ser el ISIN o la fecha, y el mapeo salía dado por bueno.
		shares: pickBest('quantity'),
		isin: pickBest('isin') !== -1 ? pickBest('isin') : undefined,
		ticker: pickBest('ticker') !== -1 ? pickBest('ticker') : undefined,
		name: pickBest('name') !== -1 ? pickBest('name') : undefined,
		avgCost: pickBest('price') !== -1 ? pickBest('price') : undefined,
		currency: pickBest('currency') !== -1 ? pickBest('currency') : undefined,
		date: pickBest('date') !== -1 ? pickBest('date') : undefined,
		type: pickBest('type') !== -1 ? pickBest('type') : undefined
	};
}

/** Genera una firma única y estable para un diseño/estructura de CSV dado */
export function generateCsvSignature(headers: string[], rows: string[][]): string {
	const colCount = headers.length;
	const headerString = headers.map(normalizeHeader).join('|');
	const sampleRows = rows.slice(0, 5);
	const types: string[] = [];

	for (let colIdx = 0; colIdx < colCount; colIdx++) {
		let numCount = 0;
		let dateCount = 0;
		const vals = sampleRows.map(r => r[colIdx] || '').filter(v => v.trim().length > 0);
		for (const val of vals) {
			if (looksLikeNumericValue(val)) numCount++;
			if (looksLikeDateValue(val)) dateCount++;
		}
		const total = vals.length || 1;
		if (numCount / total > 0.6) types.push('N');
		else if (dateCount / total > 0.6) types.push('D');
		else types.push('T');
	}
	const typeString = types.join('');
	return `${colCount}_${typeString}_${headerString}`;
}
