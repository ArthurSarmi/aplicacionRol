import { useCallback, useEffect, useState } from 'react';
import {
  CopyPlus,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Shield,
  Skull,
  Swords,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';

function generarNombreClon(nombreBase, listaExistente) {
  const limpio = nombreBase.replace(/\s+\d+$/, '').trim();
  const existentes = new Set(listaExistente.map((p) => p.nombre.toLowerCase()));
  let numero = 2;
  while (existentes.has(`${limpio} ${numero}`.toLowerCase())) {
    numero += 1;
  }
  return `${limpio} ${numero}`;
}

export default function NpcManager({
  campanaId,
  esMaster = false,
  esDemo = false,
  onAgregarAIniciativa,
}) {
  const [pnjs, setPnjs] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);

  const [nombre, setNombre] = useState('');
  const [pvMax, setPvMax] = useState(15);
  const [defensa, setDefensa] = useState(13);
  const [notas, setNotas] = useState('');
  const [visible, setVisible] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargarPnjs = useCallback(async () => {
    if (!supabase || !campanaId) return;
    const { data, error } = await supabase
      .from('escena_pnjs')
      .select('*')
      .eq('campana_id', campanaId)
      .order('creado_en', { ascending: true });

    setCargando(false);
    if (!error && Array.isArray(data)) {
      setPnjs(data);
    }
  }, [campanaId]);

  useEffect(() => {
    setCargando(true);
    cargarPnjs();
  }, [cargarPnjs]);

  useRealtimeTable({
    tabla: 'escena_pnjs',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: () => cargarPnjs(),
  });

  const crearPnj = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    const nuevo = {
      campana_id: campanaId,
      nombre: nombre.trim(),
      pv_actual: Number(pvMax || 10),
      pv_max: Number(pvMax || 10),
      defensa: Number(defensa || 10),
      notas_combate: notas.trim() || null,
      visible_jugadores: visible,
    };

    if (esDemo) {
      setPnjs((prev) => [...prev, { id: `demo-pnj-${Date.now()}`, ...nuevo }]);
      setNombre('');
      setNotas('');
      setMostrarForm(false);
      return;
    }

    setGuardando(true);
    const { data, error } = await supabase
      .from('escena_pnjs')
      .insert(nuevo)
      .select()
      .single();
    setGuardando(false);

    if (!error && data) {
      setPnjs((prev) => [...prev, data]);
      setNombre('');
      setNotas('');
      setMostrarForm(false);
    }
  };

  const clonarPnj = async (pnj) => {
    const clon = {
      campana_id: campanaId,
      nombre: generarNombreClon(pnj.nombre, pnjs),
      pv_actual: pnj.pv_max,
      pv_max: pnj.pv_max,
      defensa: pnj.defensa,
      notas_combate: pnj.notas_combate,
      visible_jugadores: pnj.visible_jugadores,
    };

    if (esDemo) {
      setPnjs((prev) => [...prev, { id: `demo-pnj-${Date.now()}`, ...clon }]);
      return;
    }

    const { data, error } = await supabase
      .from('escena_pnjs')
      .insert(clon)
      .select()
      .single();
    if (!error && data) {
      setPnjs((prev) => [...prev, data]);
    }
  };

  const actualizarPnj = async (pnjId, cambios) => {
    setPnjs((prev) =>
      prev.map((p) => (p.id === pnjId ? { ...p, ...cambios } : p))
    );
    if (esDemo) return;
    await supabase.from('escena_pnjs').update(cambios).eq('id', pnjId);
  };

  const eliminarPnj = async (pnjId) => {
    setPnjs((prev) => prev.filter((p) => p.id !== pnjId));
    if (esDemo) return;
    await supabase.from('escena_pnjs').delete().eq('id', pnjId);
  };

  const visiblesParaRol = esMaster
    ? pnjs
    : pnjs.filter((p) => p.visible_jugadores);

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-accent">
            <Skull className="h-5 w-5" />
            <h2 className="text-lg font-bold text-ink">
              {esMaster ? 'Gestor de PNJs y Enemigos' : 'Enemigos y PNJs en Escena'}
            </h2>
          </div>
          <p className="text-xs text-ink-muted">
            {esMaster
              ? 'Crea enemigos exprés, clónalos al instante y decide cuáles ven los jugadores.'
              : 'Personajes no jugadores actualmente visibles en la escena.'}
          </p>
        </div>

        {esMaster && (
          <button
            type="button"
            onClick={() => setMostrarForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            Nuevo PNJ
          </button>
        )}
      </div>

      {mostrarForm && esMaster && (
        <form
          onSubmit={crearPnj}
          className="space-y-3 rounded-xl border border-accent/40 bg-surface-elevated p-4"
        >
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Bandido 1"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none sm:col-span-2"
            />
            <input
              type="number"
              min={1}
              value={pvMax}
              onChange={(e) => setPvMax(e.target.value)}
              placeholder="PV máx."
              className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
            <input
              type="number"
              min={1}
              value={defensa}
              onChange={(e) => setDefensa(e.target.value)}
              placeholder="CA / Defensa"
              className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Notas de combate (ej: Espada corta +4, 1d6+2)..."
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={visible}
                onChange={(e) => setVisible(e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--color-accent))]"
              />
              Visible para los jugadores
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMostrarForm(false)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs text-ink-muted"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
              >
                {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Añadir PNJ
              </button>
            </div>
          </div>
        </form>
      )}

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          Cargando escena...
        </div>
      ) : visiblesParaRol.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-ink-muted">
          {esMaster
            ? 'No hay enemigos ni PNJs creados en esta escena todavía.'
            : 'No hay enemigos visibles en la escena en este momento.'}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visiblesParaRol.map((pnj) => {
            const pct = Math.max(
              0,
              Math.min(100, Math.round((pnj.pv_actual / Math.max(1, pnj.pv_max)) * 100))
            );
            const derrotado = pnj.pv_actual <= 0;

            return (
              <article
                key={pnj.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  derrotado
                    ? 'border-danger/40 bg-danger/5 opacity-75'
                    : !pnj.visible_jugadores
                      ? 'border-dashed border-secondary/50 bg-surface-elevated/60'
                      : 'border-border bg-surface-elevated'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-ink">
                        {pnj.nombre}
                      </h3>
                      {!pnj.visible_jugadores && (
                        <span className="rounded bg-secondary/15 px-1.5 py-0.5 text-[10px] font-semibold text-secondary">
                          Oculto
                        </span>
                      )}
                    </div>
                    {esMaster && pnj.notas_combate && (
                      <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                        {pnj.notas_combate}
                      </p>
                    )}
                  </div>

                  {esMaster && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2 py-0.5 text-xs font-bold text-ink">
                      <Shield className="h-3 w-3 text-accent" />
                      {pnj.defensa}
                    </span>
                  )}
                </div>

                {/* Barra de vida */}
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-ink-muted">
                      {derrotado
                        ? 'Derrotado'
                        : esMaster
                          ? `PV ${pnj.pv_actual} / ${pnj.pv_max}`
                          : pct > 60
                            ? 'Ileso'
                            : pct > 25
                              ? 'Herido'
                              : 'Malherido'}
                    </span>
                    <span className="text-[10px] text-ink-muted">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface">
                    <div
                      className={`h-full transition-all ${
                        pct <= 25
                          ? 'bg-danger'
                          : pct <= 60
                            ? 'bg-accent'
                            : 'bg-success'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Controles exclusivos del Máster */}
                {esMaster && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-border/70 pt-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          actualizarPnj(pnj.id, {
                            pv_actual: Math.max(0, pnj.pv_actual - 5),
                          })
                        }
                        className="rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-bold hover:border-danger"
                      >
                        -5
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          actualizarPnj(pnj.id, {
                            pv_actual: Math.max(0, pnj.pv_actual - 1),
                          })
                        }
                        className="rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-bold hover:border-danger"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          actualizarPnj(pnj.id, {
                            pv_actual: Math.min(pnj.pv_max, pnj.pv_actual + 1),
                          })
                        }
                        className="rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-bold hover:border-success"
                      >
                        +1
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {onAgregarAIniciativa && (
                        <button
                          type="button"
                          onClick={() => onAgregarAIniciativa(pnj)}
                          title="Enviar a Iniciativa"
                          className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-accent hover:text-accent"
                        >
                          <Swords className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => clonarPnj(pnj)}
                        title="Clonar PNJ"
                        className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-accent hover:text-ink"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          actualizarPnj(pnj.id, {
                            visible_jugadores: !pnj.visible_jugadores,
                          })
                        }
                        title={
                          pnj.visible_jugadores
                            ? 'Ocultar a jugadores'
                            : 'Mostrar a jugadores'
                        }
                        className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-accent hover:text-ink"
                      >
                        {pnj.visible_jugadores ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarPnj(pnj.id)}
                        title="Eliminar PNJ"
                        className="rounded-md border border-border bg-surface p-1.5 text-ink-muted hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
