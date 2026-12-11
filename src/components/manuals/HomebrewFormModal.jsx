import { useEffect, useState } from 'react';
import { AlertCircle, Flame, Loader2, Save, Swords } from 'lucide-react';
import Modal from '../ui/Modal';
import { CATEGORIAS_MANUAL } from '../../lib/manualsUtils';
import { useManuals } from '../../context/ManualsContext';

export default function HomebrewFormModal({ abierto, onClose, entradaEditar = null }) {
  const { crearHomebrew, actualizarHomebrew } = useManuals();

  const [sistemaJuego, setSistemaJuego] = useState('dnd5e');
  const [categoria, setCategoria] = useState('equipo');
  const [titulo, setTitulo] = useState('');
  const [resumen, setResumen] = useState('');
  const [contenidoMd, setContenidoMd] = useState('');
  const [bonoCa, setBonoCa] = useState('');
  const [dadoDano, setDadoDano] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setError('');
    if (entradaEditar) {
      setSistemaJuego(entradaEditar.sistema_juego || 'dnd5e');
      setCategoria(entradaEditar.categoria || 'regla');
      setTitulo(entradaEditar.titulo || '');
      setResumen(entradaEditar.resumen || '');
      setContenidoMd(entradaEditar.contenido_md || '');
      setBonoCa(
        entradaEditar.datos_mecanicos_json?.bonificador_ca !== undefined
          ? String(entradaEditar.datos_mecanicos_json.bonificador_ca)
          : ''
      );
      setDadoDano(entradaEditar.datos_mecanicos_json?.dado_dano || '');
    } else {
      setSistemaJuego('dnd5e');
      setCategoria('equipo');
      setTitulo('');
      setResumen('');
      setContenidoMd('');
      setBonoCa('');
      setDadoDano('');
    }
  }, [abierto, entradaEditar]);

  const categoriasDisponibles = CATEGORIAS_MANUAL.filter((c) =>
    c.sistemas.includes(sistemaJuego)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (titulo.trim().length < 2) {
      setError('Escribe un título de al menos 2 caracteres.');
      return;
    }
    if (contenidoMd.trim().length < 5) {
      setError('Añade la descripción o reglas mecánicas de tu creación.');
      return;
    }

    const datosMecanicos = {};
    if (bonoCa.trim() !== '' && !Number.isNaN(Number(bonoCa))) {
      datosMecanicos.bonificador_ca = Number(bonoCa);
    }
    if (dadoDano.trim() !== '') {
      datosMecanicos.dado_dano = dadoDano.trim();
    }

    setGuardando(true);
    const payload = {
      sistemaJuego,
      categoria,
      titulo,
      resumen,
      contenidoMd,
      datosMecanicos,
    };

    const res = entradaEditar
      ? await actualizarHomebrew(entradaEditar.id, payload)
      : await crearHomebrew(payload);

    setGuardando(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onClose();
  };

  return (
    <Modal
      abierto={abierto}
      onClose={() => !guardando && onClose()}
      titulo={entradaEditar ? 'Editar regla Homebrew' : 'Nueva creación Homebrew'}
      subtitulo="Tus creaciones son privadas por defecto y puedes importarlas en cualquiera de tus campañas."
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Sistema
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSistemaJuego('dnd5e');
                  setCategoria('equipo');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                  sistemaJuego === 'dnd5e'
                    ? 'border-accent bg-accent text-accent-contrast'
                    : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                D&amp;D 5e
              </button>
              <button
                type="button"
                onClick={() => {
                  setSistemaJuego('l5r');
                  setCategoria('tecnica');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                  sistemaJuego === 'l5r'
                    ? 'border-accent bg-accent text-accent-contrast'
                    : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                L5R
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="hb-cat"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Categoría
            </label>
            <select
              id="hb-cat"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {categoriasDisponibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.etiqueta}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="hb-titulo"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Título *
          </label>
          <input
            id="hb-titulo"
            type="text"
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Espada Rúnica del Alba o Kata del Viento Carmesí"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="hb-resumen"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Resumen breve
          </label>
          <input
            id="hb-resumen"
            type="text"
            value={resumen}
            onChange={(e) => setResumen(e.target.value)}
            placeholder="Frase corta que aparece en las tarjetas y el buscador Ctrl+K"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="hb-contenido"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Descripción y reglas (soporta Markdown) *
          </label>
          <textarea
            id="hb-contenido"
            rows={5}
            required
            value={contenidoMd}
            onChange={(e) => setContenidoMd(e.target.value)}
            placeholder="### Efecto&#10;* **Daño:** `1d8 + 1` radiante&#10;* **Propiedad especial:** Brilla en presencia de no muertos."
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 font-mono text-xs text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid gap-3 rounded-xl border border-border bg-surface-elevated/70 p-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="hb-dano"
              className="mb-1 block text-[11px] font-semibold text-ink-muted"
            >
              Dado de daño (opcional)
            </label>
            <input
              id="hb-dano"
              type="text"
              value={dadoDano}
              onChange={(e) => setDadoDano(e.target.value)}
              placeholder="Ej: 1d8+1"
              className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="hb-ca"
              className="mb-1 block text-[11px] font-semibold text-ink-muted"
            >
              Bonificador CA / Defensa (opcional)
            </label>
            <input
              id="hb-ca"
              type="number"
              value={bonoCa}
              onChange={(e) => setBonoCa(e.target.value)}
              placeholder="Ej: 2"
              className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="rounded-xl border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-ink hover:border-accent"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
          >
            {guardando ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {entradaEditar ? 'Guardar cambios' : 'Crear Homebrew'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
