import { useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, RotateCw, Trash2 } from 'lucide-react';
import SimpleMarkdown from '../ui/SimpleMarkdown';
import { obtenerEtiquetaCategoria } from '../../lib/manualsUtils';

export default function AbilityFlipCard({
  habilidad,
  entradaManual,
  sistema,
  puedeEditar = false,
  onEjecutar,
  onEliminar,
}) {
  const [volteada, setVolteada] = useState(false);

  const titulo = entradaManual?.titulo || habilidad.titulo;
  const categoria = entradaManual?.categoria || habilidad.categoria || 'regla';
  const resumen =
    entradaManual?.resumen ||
    'Pulsa la carta para consultar la descripción oficial del manual.';
  const contenido =
    entradaManual?.contenido_md ||
    'No se encontró la entrada detallada en el repositorio.';
  const mecanica = entradaManual?.datos_mecanicos_json || {};

  const formulaDirecta =
    mecanica.formula_dano || mecanica.formula_curacion || null;

  return (
    <div className="relative h-64" style={{ perspective: '1000px' }}>
      <motion.div
        animate={{ rotateY: volteada ? 180 : 0 }}
        transition={{ duration: 0.42, ease: 'easeInOut' }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative h-full w-full"
      >
        {/* CARA FRONTAL */}
        <div
          onClick={() => setVolteada(true)}
          style={{ backfaceVisibility: 'hidden' }}
          className="absolute inset-0 flex cursor-pointer flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-accent"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                {obtenerEtiquetaCategoria(categoria)}
              </span>

              <div className="flex items-center gap-1">
                {puedeEditar && onEliminar && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEliminar();
                    }}
                    aria-label="Quitar carta"
                    className="rounded-lg p-1 text-ink-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <RotateCw className="h-3.5 w-3.5 text-ink-muted" />
              </div>
            </div>

            <h4 className="mt-3 font-display text-base font-bold leading-snug text-ink">
              {titulo}
            </h4>
            <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-ink-muted">
              {resumen}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-[11px] text-ink-muted">
            <span>Pulsa para voltear</span>
            {formulaDirecta && (
              <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono font-semibold text-accent">
                {formulaDirecta}
              </span>
            )}
          </div>
        </div>

        {/* CARA TRASERA (DESCRIPCIÓN COMPLETA Y EJECUCIÓN) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-accent/60 bg-surface-elevated p-4 shadow-card"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
            <h4 className="truncate font-display text-sm font-bold text-ink">
              {titulo}
            </h4>
            <button
              type="button"
              onClick={() => setVolteada(false)}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-muted hover:text-ink"
            >
              <RotateCw className="h-3 w-3" />
              Volver
            </button>
          </div>

          <div className="my-2 flex-1 overflow-y-auto pr-1 text-xs">
            <SimpleMarkdown contenido={contenido} />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-2">
            <button
              type="button"
              onClick={() =>
                onEjecutar?.({
                  titulo,
                  formula: formulaDirecta,
                  sistema,
                  mecanica,
                })
              }
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              <Dices className="h-3.5 w-3.5" />
              {formulaDirecta
                ? `Ejecutar (${formulaDirecta})`
                : sistema === 'l5r'
                  ? 'Activar técnica'
                  : 'Usar / Ejecutar'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
