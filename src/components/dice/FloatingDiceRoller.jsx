import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crown,
  Dices,
  EyeOff,
  Flame,
  History,
  Swords,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDiceRoller } from '../../hooks/useDiceRoller';

const DADOS_CLASICOS = [4, 6, 8, 10, 12, 20, 100];

export default function FloatingDiceRoller({
  campanaId,
  sistema = 'dnd5e',
  esDemo = false,
  esMaster = false,
  personajeNombre = '',
}) {
  const { user } = useAuth();
  const { historial, ultimaTirada, lanzarPoliedrico, lanzarL5r } =
    useDiceRoller({
      campanaId,
      esDemo,
      esMaster,
      personajeNombre,
    });

  const [abierto, setAbierto] = useState(false);
  const [modoDado, setModoDado] = useState(sistema === 'l5r' ? 'l5r' : 'clasico');
  const [pestanaHist, setPestanaHist] = useState('propias'); // 'propias' | 'auditoria'

  // Estado dados poliédricos
  const [cantidad, setCantidad] = useState(1);
  const [caras, setCaras] = useState(20);
  const [modificador, setModificador] = useState(0);
  // Estado dados L5R
  const [dadosAnillo, setDadosAnillo] = useState(2);
  const [dadosHabilidad, setDadosHabilidad] = useState(1);

  const [etiqueta, setEtiqueta] = useState('');
  const [ocultaMaster, setOcultaMaster] = useState(false);

  const tiradasPropias = historial.filter((t) => t.usuario_id === user?.id);
  const listaHistorial =
    esMaster && pestanaHist === 'auditoria' ? historial : tiradasPropias;

  const handleLanzar = async () => {
    if (modoDado === 'l5r') {
      await lanzarL5r({
        dadosAnillo,
        dadosHabilidad,
        etiqueta,
        ocultaMaster,
      });
    } else {
      await lanzarPoliedrico({
        cantidad,
        caras,
        modificador,
        etiqueta,
        ocultaMaster,
      });
    }
  };

  return (
    <>
      {/* Botón flotante siempre accesible */}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label="Abrir lanzador de dados"
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-bold text-accent-contrast shadow-card transition-transform hover:scale-105 hover:bg-accent-hover md:bottom-6 md:right-6"
      >
        <Dices className="h-5 w-5" />
        <span className="hidden sm:inline">Dados</span>
      </button>

      {/* Panel / Drawer táctil flotante */}
      <AnimatePresence>
        {abierto && (
          <motion.aside
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            aria-label="Lanzador de dados personal"
            className="fixed bottom-36 right-3 z-40 flex max-h-[75vh] w-[calc(100%-1.5rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card sm:right-6 md:bottom-20"
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <Dices className="h-5 w-5 text-accent" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    Lanzador de Dados
                  </h3>
                  <p className="text-[10px] text-ink-muted">
                    Tiradas personales auditables por el Máster
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar lanzador"
                className="rounded-lg p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Selector Clásicos vs L5R */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface-elevated p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setModoDado('clasico')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-semibold ${
                    modoDado === 'clasico'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  Poliédricos (D&amp;D)
                </button>
                <button
                  type="button"
                  onClick={() => setModoDado('l5r')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-semibold ${
                    modoDado === 'l5r'
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Dados L5R
                </button>
              </div>

              {/* Configuración de tirada */}
              {modoDado === 'clasico' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {DADOS_CLASICOS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setCaras(d)}
                        className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
                          caras === d
                            ? 'border-accent bg-accent text-accent-contrast'
                            : 'border-border bg-surface-elevated text-ink hover:border-accent'
                        }`}
                      >
                        d{d}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-border bg-surface-elevated p-2.5 text-center">
                      <span className="text-[10px] font-semibold uppercase text-ink-muted">
                        Cantidad
                      </span>
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                          className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                        >
                          -
                        </button>
                        <span className="w-6 font-display text-lg font-bold">
                          {cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCantidad((c) => Math.min(20, c + 1))}
                          className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-surface-elevated p-2.5 text-center">
                      <span className="text-[10px] font-semibold uppercase text-ink-muted">
                        Modificador
                      </span>
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setModificador((m) => Math.max(-20, m - 1))}
                          className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                        >
                          -
                        </button>
                        <span className="w-8 font-display text-lg font-bold text-accent">
                          {modificador >= 0 ? `+${modificador}` : modificador}
                        </span>
                        <button
                          type="button"
                          onClick={() => setModificador((m) => Math.min(30, m + 1))}
                          className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-surface-elevated p-2.5 text-center">
                    <span className="text-[10px] font-semibold uppercase text-ink-muted">
                      Dados de Anillo (d6)
                    </span>
                    <div className="mt-1 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDadosAnillo((a) => Math.max(1, a - 1))}
                        className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 font-display text-lg font-bold text-accent">
                        {dadosAnillo}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDadosAnillo((a) => Math.min(8, a + 1))}
                        className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-elevated p-2.5 text-center">
                    <span className="text-[10px] font-semibold uppercase text-ink-muted">
                      Habilidad (d12)
                    </span>
                    <div className="mt-1 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDadosHabilidad((h) => Math.max(0, h - 1))
                        }
                        className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 font-display text-lg font-bold">
                        {dadosHabilidad}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDadosHabilidad((h) => Math.min(8, h + 1))
                        }
                        className="h-7 w-7 rounded-lg border border-border bg-surface font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <input
                type="text"
                value={etiqueta}
                onChange={(e) => setEtiqueta(e.target.value)}
                placeholder="Etiqueta opcional (ej: Sigilo, Ataque, Cortesía)..."
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
              />

              {/* Interruptor de tirada oculta exclusivo del Máster */}
              {esMaster && (
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-secondary/40 bg-secondary/10 px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <EyeOff className="h-3.5 w-3.5 text-secondary" />
                    Tirada oculta tras la pantalla (solo DM)
                  </span>
                  <input
                    type="checkbox"
                    checked={ocultaMaster}
                    onChange={(e) => setOcultaMaster(e.target.checked)}
                    className="h-4 w-4 accent-[rgb(var(--color-secondary))]"
                  />
                </label>
              )}

              <button
                type="button"
                onClick={handleLanzar}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-bold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover"
              >
                <Dices className="h-4 w-4" />
                {modoDado === 'l5r'
                  ? `Lanzar ${dadosAnillo} Anillo + ${dadosHabilidad} Habilidad`
                  : `Lanzar ${cantidad}d${caras}${modificador > 0 ? `+${modificador}` : modificador < 0 ? modificador : ''}`}
              </button>

              {/* Resultado animado destacado */}
              {ultimaTirada && (
                <motion.div
                  key={ultimaTirada.id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`rounded-xl border p-3.5 ${
                    ultimaTirada.es_critico
                      ? 'border-success bg-success/15'
                      : ultimaTirada.es_pifia
                        ? 'border-danger bg-danger/15'
                        : 'border-accent/50 bg-surface-elevated'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">
                        {ultimaTirada.etiqueta_tirada}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {ultimaTirada.formula}
                        {ultimaTirada.es_critico && ' · ¡CRÍTICO!'}
                        {ultimaTirada.es_pifia && ' · ¡PIFIA!'}
                        {ultimaTirada.es_oculta_master && ' · Oculta DM'}
                      </p>
                    </div>

                    <span className="font-display text-3xl font-bold text-accent">
                      {ultimaTirada.desglose_dados?.tipo === 'l5r'
                        ? `${ultimaTirada.total} Éx.`
                        : ultimaTirada.total}
                    </span>
                  </div>

                  {ultimaTirada.desglose_dados?.tipo === 'l5r' ? (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded bg-accent/15 px-1.5 py-0.5 font-semibold text-accent">
                        Éxitos: {ultimaTirada.desglose_dados.exitos}
                      </span>
                      <span className="rounded bg-secondary/15 px-1.5 py-0.5 font-semibold text-secondary">
                        Oport.: {ultimaTirada.desglose_dados.oportunidades}
                      </span>
                      <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-ink-muted">
                        Confusión: {ultimaTirada.desglose_dados.confusion}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] text-ink-muted">
                      Dados: [{(ultimaTirada.desglose_dados?.dados || []).join(', ')}]
                    </p>
                  )}
                </motion.div>
              )}

              {/* Historial personal / Auditoría del Máster */}
              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <History className="h-3.5 w-3.5 text-accent" />
                    Historial
                  </span>

                  {esMaster && (
                    <div className="inline-flex rounded-lg border border-border bg-surface-elevated p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setPestanaHist('propias')}
                        className={`rounded px-2 py-0.5 font-semibold ${
                          pestanaHist === 'propias'
                            ? 'bg-accent text-accent-contrast'
                            : 'text-ink-muted'
                        }`}
                      >
                        Mías
                      </button>
                      <button
                        type="button"
                        onClick={() => setPestanaHist('auditoria')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                          pestanaHist === 'auditoria'
                            ? 'bg-accent text-accent-contrast'
                            : 'text-ink-muted'
                        }`}
                      >
                        <Crown className="h-2.5 w-2.5" />
                        Auditoría ({historial.length})
                      </button>
                    </div>
                  )}
                </div>

                {listaHistorial.length === 0 ? (
                  <p className="text-center text-[11px] text-ink-muted">
                    Aún no hay tiradas registradas en esta sesión.
                  </p>
                ) : (
                  <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                    {listaHistorial.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">
                            {pestanaHist === 'auditoria' && item.personaje_nombre
                              ? `${item.personaje_nombre}: `
                              : ''}
                            {item.etiqueta_tirada}
                          </p>
                          <p className="text-[10px] text-ink-muted">
                            {item.formula}
                            {item.es_oculta_master && ' · Oculta DM'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-display text-base font-bold ${
                            item.es_critico
                              ? 'text-success'
                              : item.es_pifia
                                ? 'text-danger'
                                : 'text-accent'
                          }`}
                        >
                          {item.total}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
