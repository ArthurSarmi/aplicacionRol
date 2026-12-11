import { useState } from 'react';
import {
  Bookmark,
  Check,
  Flame,
  Pin,
  Sparkles,
  Swords,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import Modal from '../ui/Modal';
import SimpleMarkdown from '../ui/SimpleMarkdown';
import { obtenerEtiquetaCategoria } from '../../lib/manualsUtils';
import { useManuals } from '../../context/ManualsContext';

export default function RuleDetailModal() {
  const {
    entradaActiva,
    setEntradaActiva,
    colecciones,
    guardarFavorito,
  } = useManuals();

  const [mostrarFormFav, setMostrarFormFav] = useState(false);
  const [coleccionId, setColeccionId] = useState('');
  const [notaPersonal, setNotaPersonal] = useState('');
  const [ancladoRapido, setAncladoRapido] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [error, setError] = useState('');

  const cerrar = () => {
    setMostrarFormFav(false);
    setGuardadoOk(false);
    setError('');
    setNotaPersonal('');
    setAncladoRapido(false);
    setEntradaActiva(null);
  };

  const abrirFormFavorito = () => {
    setColeccionId(colecciones[0]?.id || '');
    setGuardadoOk(false);
    setError('');
    setMostrarFormFav((v) => !v);
  };

  const handleGuardarFav = async (e) => {
    e.preventDefault();
    if (!entradaActiva) return;
    const destino = coleccionId || colecciones[0]?.id;
    if (!destino) {
      setError('Crea primero una colección en la sección Favoritos.');
      return;
    }

    setGuardando(true);
    setError('');
    const res = await guardarFavorito({
      coleccionId: destino,
      tipoItem: 'entrada_manual',
      entradaManualId: entradaActiva.id,
      notaPersonal,
      ancladoRapido,
    });
    setGuardando(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setGuardadoOk(true);
    setMostrarFormFav(false);
    setNotaPersonal('');
    setAncladoRapido(false);
  };

  const datosMecanicos =
    entradaActiva?.datos_mecanicos_json &&
    Object.keys(entradaActiva.datos_mecanicos_json).length > 0
      ? Object.entries(entradaActiva.datos_mecanicos_json)
      : [];

  return (
    <Modal
      abierto={Boolean(entradaActiva)}
      onClose={cerrar}
      titulo={entradaActiva?.titulo || ''}
      subtitulo={entradaActiva?.resumen || ''}
    >
      {entradaActiva && (
        <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-ink">
              {entradaActiva.sistema_juego === 'dnd5e' ? (
                <Swords className="h-3.5 w-3.5 text-accent" />
              ) : (
                <Flame className="h-3.5 w-3.5 text-accent" />
              )}
              {entradaActiva.sistema_juego === 'dnd5e' ? 'D&D 5e' : 'L5R'}
            </span>

            <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-xs font-semibold text-ink-muted">
              {obtenerEtiquetaCategoria(entradaActiva.categoria)}
            </span>

            {!entradaActiva.es_oficial && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-1 text-xs font-semibold text-secondary">
                <Sparkles className="h-3 w-3" />
                Homebrew
              </span>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface-elevated/60 p-4">
            <SimpleMarkdown contenido={entradaActiva.contenido_md} />
          </div>

          {datosMecanicos.length > 0 && (
            <div className="rounded-xl border border-border bg-surface-elevated p-3.5">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Datos mecánicos
              </p>
              <div className="flex flex-wrap gap-2">
                {datosMecanicos.map(([clave, valor]) => (
                  <span
                    key={clave}
                    className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs text-ink"
                  >
                    <strong className="text-accent">
                      {clave.replace(/_/g, ' ')}:
                    </strong>{' '}
                    {Array.isArray(valor)
                      ? valor.join(', ')
                      : typeof valor === 'object' && valor !== null
                        ? JSON.stringify(valor)
                        : String(valor)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {guardadoOk && (
            <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-xs text-ink">
              <Check className="h-4 w-4 text-success" />
              Guardado en tus Favoritos.
            </div>
          )}

          {mostrarFormFav && (
            <form
              onSubmit={handleGuardarFav}
              className="space-y-3 rounded-xl border border-accent/40 bg-surface-elevated p-4"
            >
              {error && (
                <div className="flex items-center gap-2 text-xs text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-muted">
                  Guardar en colección
                </label>
                <select
                  value={coleccionId || colecciones[0]?.id || ''}
                  onChange={(e) => setColeccionId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  {colecciones.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-muted">
                  Nota personal (opcional)
                </label>
                <input
                  type="text"
                  value={notaPersonal}
                  onChange={(e) => setNotaPersonal(e.target.value)}
                  placeholder="Ej: Recordar usar con reacción en combate"
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={ancladoRapido}
                  onChange={(e) => setAncladoRapido(e.target.checked)}
                  className="h-4 w-4 accent-[rgb(var(--color-accent))]"
                />
                <Pin className="h-3.5 w-3.5 text-accent" />
                Anclar en accesos rápidos del Modo En Partida
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarFormFav(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
                >
                  {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Guardar favorito
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={abrirFormFavorito}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent"
            >
              <Bookmark className="h-3.5 w-3.5 text-accent" />
              Guardar en Favoritos
            </button>

            <button
              type="button"
              onClick={cerrar}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
