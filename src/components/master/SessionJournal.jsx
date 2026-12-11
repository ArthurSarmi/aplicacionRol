import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import SimpleMarkdown from '../ui/SimpleMarkdown';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';

export default function SessionJournal({
  campanaId,
  esMaster = false,
  esDemo = false,
}) {
  const { user } = useAuth();
  const [entradas, setEntradas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);

  const [numeroSesion, setNumeroSesion] = useState(1);
  const [titulo, setTitulo] = useState('');
  const [fechaSesion, setFechaSesion] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [resumenMd, setResumenMd] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarDiario = useCallback(async () => {
    if (!supabase || !campanaId) return;
    const { data, error } = await supabase
      .from('campana_diario')
      .select('*')
      .eq('campana_id', campanaId)
      .order('numero_sesion', { ascending: false })
      .order('creado_en', { ascending: false });

    setCargando(false);
    if (!error && Array.isArray(data)) {
      setEntradas(data);
      const maxNum = data.reduce(
        (max, item) => Math.max(max, Number(item.numero_sesion || 0)),
        0
      );
      setNumeroSesion(maxNum + 1);
    }
  }, [campanaId]);

  useEffect(() => {
    setCargando(true);
    cargarDiario();
  }, [cargarDiario]);

  useRealtimeTable({
    tabla: 'campana_diario',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: () => cargarDiario(),
  });

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!titulo.trim() || !resumenMd.trim()) return;

    const nueva = {
      campana_id: campanaId,
      numero_sesion: Number(numeroSesion || 1),
      titulo: titulo.trim(),
      resumen_md: resumenMd.trim(),
      autor_id: user?.id || null,
      fecha_sesion: fechaSesion,
    };

    if (esDemo) {
      setEntradas((prev) => [
        { id: `demo-diario-${Date.now()}`, ...nueva },
        ...prev,
      ]);
      setTitulo('');
      setResumenMd('');
      setMostrarForm(false);
      return;
    }

    setGuardando(true);
    const { data, error } = await supabase
      .from('campana_diario')
      .insert(nueva)
      .select()
      .single();
    setGuardando(false);

    if (!error && data) {
      setEntradas((prev) => [data, ...prev]);
      setNumeroSesion(Number(data.numero_sesion) + 1);
      setTitulo('');
      setResumenMd('');
      setMostrarForm(false);
    }
  };

  const handleEliminar = async (entradaId) => {
    setEntradas((prev) => prev.filter((e) => e.id !== entradaId));
    if (esDemo) return;
    await supabase.from('campana_diario').delete().eq('id', entradaId);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div>
          <div className="flex items-center gap-2 text-accent">
            <BookOpen className="h-5 w-5" />
            <h2 className="text-lg font-bold text-ink">Diario de Sesiones</h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Crónica cronológica en Markdown redactada por el Máster o cualquier
            jugador cronista de la campaña.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMostrarForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          Nueva crónica
        </button>
      </div>

      {mostrarForm && (
        <form
          onSubmit={handleCrear}
          className="space-y-3 rounded-2xl border border-accent/40 bg-surface p-5 shadow-card"
        >
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Sesión #
              </label>
              <input
                type="number"
                min={1}
                value={numeroSesion}
                onChange={(e) => setNumeroSesion(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Título de la sesión *
              </label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej: El asalto al escondite Cragmaw"
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Fecha
              </label>
              <input
                type="date"
                value={fechaSesion}
                onChange={(e) => setFechaSesion(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-muted">
              Resumen de la sesión (soporta Markdown) *
            </label>
            <textarea
              rows={5}
              required
              value={resumenMd}
              onChange={(e) => setResumenMd(e.target.value)}
              placeholder="### Acontecimientos&#10;* El grupo negoció con el posadero.&#10;* **Hito:** Rescataron a Sildar Hallwinter."
              className="w-full rounded-xl border border-border bg-surface-elevated p-3 font-mono text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-ink-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
            >
              {guardando ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Publicar crónica
            </button>
          </div>
        </form>
      )}

      {cargando ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-10 text-xs text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          Cargando diario...
        </div>
      ) : entradas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center text-xs text-ink-muted">
          Aún no hay entradas en el diario. ¡Escribe el resumen de la primera
          sesión!
        </div>
      ) : (
        <div className="space-y-4">
          {entradas.map((entrada) => {
            const puedeBorrar =
              esMaster || (user?.id && entrada.autor_id === user.id);

            return (
              <article
                key={entrada.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent">
                      Sesión {entrada.numero_sesion}
                    </span>
                    <h3 className="font-display text-lg font-bold text-ink">
                      {entrada.titulo}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {entrada.fecha_sesion && (
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        <Calendar className="h-3.5 w-3.5" />
                        {entrada.fecha_sesion}
                      </span>
                    )}
                    {puedeBorrar && (
                      <button
                        type="button"
                        onClick={() => handleEliminar(entrada.id)}
                        aria-label="Eliminar entrada del diario"
                        className="rounded-lg border border-border bg-surface-elevated p-1.5 text-ink-muted hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <SimpleMarkdown contenido={entrada.resumen_md} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
