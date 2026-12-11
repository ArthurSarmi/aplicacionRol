import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Loader2,
  Plus,
  Radio,
  RotateCcw,
  Swords,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';

export default function InitiativeTracker({
  campanaId,
  esMaster = false,
  esDemo = false,
  personajes = [],
  pnjParaAnadir = null,
  onPnjAnadido,
}) {
  const [cola, setCola] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [valorNuevo, setValorNuevo] = useState(12);
  const [esPnjNuevo, setEsPnjNuevo] = useState(true);

  const ordenarCola = (lista) =>
    [...lista].sort((a, b) => {
      if (b.valor_iniciativa !== a.valor_iniciativa) {
        return b.valor_iniciativa - a.valor_iniciativa;
      }
      return (a.nombre_combatiente || '').localeCompare(
        b.nombre_combatiente || ''
      );
    });

  const cargarCola = useCallback(async () => {
    if (!supabase || !campanaId) return;
    const { data, error } = await supabase
      .from('escena_iniciativa')
      .select('*')
      .eq('campana_id', campanaId);

    setCargando(false);
    if (!error && Array.isArray(data)) {
      setCola(ordenarCola(data));
    }
  }, [campanaId]);

  useEffect(() => {
    setCargando(true);
    cargarCola();
  }, [cargarCola]);

  // Sincronización en vivo vía Supabase Realtime
  useRealtimeTable({
    tabla: 'escena_iniciativa',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: () => cargarCola(),
  });

  const anadirCombatiente = async ({
    nombreCombatiente,
    valor,
    esPnj = false,
    referenciaId = null,
  }) => {
    if (!nombreCombatiente?.trim()) return;
    const nuevo = {
      campana_id: campanaId,
      nombre_combatiente: nombreCombatiente.trim(),
      valor_iniciativa: Number(valor || 0),
      es_pnj: esPnj,
      referencia_id: referenciaId,
      es_turno_actual: cola.length === 0,
      visible_jugadores: true,
    };

    if (esDemo) {
      setCola((prev) =>
        ordenarCola([...prev, { id: `demo-ini-${Date.now()}`, ...nuevo }])
      );
      return;
    }

    const { data, error } = await supabase
      .from('escena_iniciativa')
      .insert(nuevo)
      .select()
      .single();

    if (!error && data) {
      setCola((prev) => ordenarCola([...prev, data]));
    }
  };

  // Cuando el Máster pulsa el icono de espadas en un PNJ
  useEffect(() => {
    if (!pnjParaAnadir) return;
    const tirada = Math.floor(Math.random() * 20) + 1;
    anadirCombatiente({
      nombreCombatiente: pnjParaAnadir.nombre,
      valor: tirada,
      esPnj: true,
      referenciaId: pnjParaAnadir.id.startsWith('demo-') ? null : pnjParaAnadir.id,
    });
    onPnjAnadido?.();
  }, [pnjParaAnadir]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombreNuevo.trim()) return;
    await anadirCombatiente({
      nombreCombatiente: nombreNuevo,
      valor: valorNuevo,
      esPnj: esPnjNuevo,
    });
    setNombreNuevo('');
  };

  const siguienteTurno = async () => {
    if (cola.length === 0) return;
    const idxActual = cola.findIndex((c) => c.es_turno_actual);
    const idxSiguiente = idxActual >= 0 ? (idxActual + 1) % cola.length : 0;
    const siguienteId = cola[idxSiguiente].id;

    setCola((prev) =>
      prev.map((item) => ({
        ...item,
        es_turno_actual: item.id === siguienteId,
      }))
    );

    if (esDemo) return;

    await supabase
      .from('escena_iniciativa')
      .update({ es_turno_actual: false })
      .eq('campana_id', campanaId);
    await supabase
      .from('escena_iniciativa')
      .update({ es_turno_actual: true })
      .eq('id', siguienteId);
  };

  const eliminarCombatiente = async (idItem) => {
    setCola((prev) => prev.filter((c) => c.id !== idItem));
    if (esDemo) return;
    await supabase.from('escena_iniciativa').delete().eq('id', idItem);
  };

  const limpiarCola = async () => {
    setCola([]);
    if (esDemo) return;
    await supabase
      .from('escena_iniciativa')
      .delete()
      .eq('campana_id', campanaId);
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-accent">
            <Swords className="h-5 w-5" />
            <h2 className="text-lg font-bold text-ink">
              Rastreador de Iniciativa
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
              <Radio className="h-3 w-3 animate-pulse" />
              En vivo
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            Sincronizado en tiempo real en las pantallas de toda la mesa.
          </p>
        </div>

        {esMaster && cola.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={siguienteTurno}
              className="inline-flex items-center gap-1 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-accent-contrast shadow-card hover:bg-accent-hover"
            >
              Siguiente turno
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={limpiarCola}
              title="Vaciar combate"
              className="rounded-xl border border-border bg-surface-elevated p-2 text-ink-muted hover:border-danger hover:text-danger"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Controles del Máster para añadir combatientes */}
      {esMaster && (
        <div className="space-y-2.5 rounded-xl border border-border bg-surface-elevated p-3">
          {personajes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Añadir PJ rápido:
              </span>
              {personajes.map((pj) => (
                <button
                  key={pj.id}
                  type="button"
                  onClick={() =>
                    anadirCombatiente({
                      nombreCombatiente: pj.nombre,
                      valor: Math.floor(Math.random() * 20) + 1,
                      esPnj: false,
                      referenciaId: pj.id,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-semibold text-ink hover:border-accent"
                >
                  <Plus className="h-3 w-3 text-accent" />
                  {pj.nombre}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={nombreNuevo}
              onChange={(e) => setNombreNuevo(e.target.value)}
              placeholder="Nombre del combatiente..."
              className="min-w-[140px] flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            />
            <input
              type="number"
              value={valorNuevo}
              onChange={(e) => setValorNuevo(e.target.value)}
              aria-label="Valor de iniciativa"
              className="w-20 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-center text-xs font-bold text-ink focus:border-accent focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={esPnjNuevo}
                onChange={(e) => setEsPnjNuevo(e.target.checked)}
                className="h-3.5 w-3.5 accent-[rgb(var(--color-accent))]"
              />
              PNJ
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir
            </button>
          </form>
        </div>
      )}

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-6 text-xs text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          Sincronizando iniciativa...
        </div>
      ) : cola.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-ink-muted">
          No hay un combate activo en el rastreador de iniciativa.
        </p>
      ) : (
        <ul className="space-y-2">
          {cola.map((item) => (
            <motion.li
              key={item.id}
              layout
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                item.es_turno_actual
                  ? 'border-accent bg-accent/15 ring-2 ring-accent/40'
                  : 'border-border bg-surface-elevated'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ${
                    item.es_turno_actual
                      ? 'bg-accent text-accent-contrast'
                      : 'bg-surface text-ink'
                  }`}
                >
                  {item.valor_iniciativa}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">
                    {item.nombre_combatiente}
                  </p>
                  <p className="text-[10px] text-ink-muted">
                    {item.es_pnj ? 'Enemigo / PNJ' : 'Personaje Jugador'}
                    {item.es_turno_actual && (
                      <strong className="ml-1.5 text-accent">
                        · ¡TURNO ACTIVO!
                      </strong>
                    )}
                  </p>
                </div>
              </div>

              {esMaster && (
                <button
                  type="button"
                  onClick={() => eliminarCombatiente(item.id)}
                  aria-label="Quitar de iniciativa"
                  className="rounded-lg p-1.5 text-ink-muted hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}
