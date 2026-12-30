import { mismaSenal, type Senal } from '$lib/senal';

/**
 * Lo que la persona está señalando en Composición o en los mapas.
 *
 * Con ratón basta pasar por encima; un clic (o un toque, que es lo que hay en un móvil)
 * lo deja marcado para poder deslizar hasta el otro panel. Lo que se señala de paso
 * manda sobre lo marcado y no lo borra.
 */
class SenalStore {
	#dePaso = $state<Senal | null>(null);
	#marcada = $state<Senal | null>(null);

	get activa(): Senal | null {
		return this.#dePaso ?? this.#marcada;
	}

	get marcada(): Senal | null {
		return this.#marcada;
	}

	apuntar(senal: Senal | null) {
		this.#dePaso = senal;
	}

	alternar(senal: Senal) {
		this.#marcada = mismaSenal(this.#marcada, senal) ? null : senal;
	}

	quitar() {
		this.#dePaso = null;
		this.#marcada = null;
	}
}

export const senales = new SenalStore();
