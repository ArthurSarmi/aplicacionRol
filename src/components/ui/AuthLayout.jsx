import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import BrandLogo from './BrandLogo';

export default function AuthLayout({ titulo, subtitulo, children }) {
  const { sistemaActivo, esOscuro, setSistemaVisual, alternarTema } = useTheme();

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <span className="font-display text-lg font-bold tracking-wide">
            Rollemaster
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex h-9 items-center gap-0.5 rounded-xl border border-border bg-surface p-1 text-xs">
            <button
              type="button"
              onClick={() => setSistemaVisual('dnd5e')}
              className={`h-full rounded-lg px-2.5 font-semibold transition-colors ${
                sistemaActivo === 'dnd5e'
                  ? 'bg-accent text-accent-contrast'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              D&amp;D 5e
            </button>
            <button
              type="button"
              onClick={() => setSistemaVisual('l5r')}
              className={`h-full rounded-lg px-2.5 font-semibold transition-colors ${
                sistemaActivo === 'l5r'
                  ? 'bg-accent text-accent-contrast'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              L5R
            </button>
          </div>

          <button
            type="button"
            onClick={alternarTema}
            aria-label="Cambiar entre modo claro y oscuro"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-accent transition-colors hover:border-accent"
          >
            {esOscuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8"
        >
          <div className="mb-6 text-center">
            <BrandLogo size="lg" className="mx-auto mb-4" />
            <h1 className="text-2xl font-bold tracking-wide sm:text-3xl">
              {titulo}
            </h1>
            {subtitulo && (
              <p className="mt-2 text-sm text-ink-muted">{subtitulo}</p>
            )}
          </div>

          {children}
        </motion.div>
      </main>

      <footer className="py-4 text-center text-xs text-ink-muted">
        Rollemaster DAW · Mesa digital para D&amp;D 5e y La Leyenda de los 5 Anillos
      </footer>
    </div>
  );
}
