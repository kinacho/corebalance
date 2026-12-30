import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { iconoDelActivo, TRAZOS } from './iconos';
import { resolveAssetIcon } from './asset-icon';

const activo = (icon: string, name = 'iShares Core MSCI World', instrumentType = 'fund') => ({
	ticker: 'X', name, icon, instrumentType
});

describe('el dibujo de cada activo', () => {
	it('⚠️ todo glifo que decide `resolveAssetIcon` para un fondo tiene dibujo', () => {
		// Del código y no de una lista: el día que se añada uno sin dibujo, esto se pone rojo.
		const fuente = readFileSync('src/lib/asset-icon.ts', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
		const empresas = fuente.match(/const ICONO_POR_EMPRESA[\s\S]*?\n\];/)![0];
		const glifos = new Set(
			[...fuente.replace(empresas, '').matchAll(/'([^\w\s'/\\]{1,4})'/gu)].map((m) => m[1])
		);
		glifos.delete('📈');
		expect(glifos.size).toBeGreaterThan(15);
		for (const g of glifos) expect(iconoDelActivo(activo(g)), g).toHaveProperty('trazo');
	});

	it('una acción lleva su inicial, sea de las ocho conocidas o no', () => {
		const de = (ticker: string, name: string) =>
			iconoDelActivo({ ticker, name, instrumentType: 'equity', icon: resolveAssetIcon(ticker, name, 'EQUITY') });
		expect(de('MSFT', 'Microsoft Corporation')).toEqual({ letra: 'M' });
		expect(de('ITX.MC', 'Industria de Diseño Textil')).toEqual({ letra: 'I' });
	});

	it('sin glifo guardado no se queda en blanco', () => {
		expect(iconoDelActivo({ ticker: 'IWDA.AS', name: 'iShares Core MSCI World' })).toHaveProperty('letra');
		expect(iconoDelActivo({ ticker: '—', name: '' })).toEqual({ trazo: 'fondo' });
	});

	it('ningún dibujo trae color propio: heredan el del texto en los dos temas', () => {
		for (const [nombre, trazo] of Object.entries(TRAZOS))
			expect(trazo.match(/(?:fill|stroke)="(?!currentColor|none)[^"]+"/g), nombre).toBeNull();
	});
});
