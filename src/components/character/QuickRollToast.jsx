import { AnimatePresence, motion } from 'framer-motion';
import { Dices, X } from 'lucide-react';

export default function QuickRollToast({ tirada, onClose }) {
  return (
    <AnimatePresence>
      {tirada && (
        <motion.div
          key={tirada.id}
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.94 }}
          className={`fixed bottom-20 left-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl border p-4 shadow-card md:bottom-6 ${
            tirada.esCritico
              ? 'border-success bg-surface ring-2 ring-success/40'
              : tirada.esPifia
                ? 'border-danger bg-surface ring-2 ring-danger/40'
                : 'border-accent bg-surface'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-contrast">
                <Dices className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-ink">{tirada.etiqueta}</p>
                <p className="text-[11px] text-ink-muted">
                  {tirada.formula}
                  {tirada.esCritico && ' · ¡CRÍTICO!'}
                  {tirada.esPifia && ' · ¡PIFIA!'}
                </p>

                {tirada.tipo === 'l5r' ? (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                    <span className="rounded-md bg-accent/15 px-2 py-0.5 font-bold text-accent">
                      Éxitos: {tirada.exitos}
                    </span>
                    <span className="rounded-md bg-secondary/15 px-2 py-0.5 font-semibold text-secondary">
                      Oportunidades: {tirada.oportunidades}
                    </span>
                    <span className="rounded-md border border-border bg-surface-elevated px-2 py-0.5 text-ink-muted">
                      Confusión: {tirada.confusion}
                    </span>
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Dados: [{(tirada.dados || []).join(', ')}]
                    {Array.isArray(tirada.guardados) &&
                      ` · Guardados: [${tirada.guardados.join(', ')}]`}
                    {tirada.modificador !== 0 &&
                      ` ${tirada.modificador > 0 ? '+' : ''}${tirada.modificador}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {tirada.tipo !== 'l5r' && (
                <span className="font-display text-3xl font-bold text-accent">
                  {tirada.total}
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar resultado de tirada"
                className="rounded-lg p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
