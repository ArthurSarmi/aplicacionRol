import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Moon, Sun, Swords } from 'lucide-react';

export default function AuthLayout({ titulo, subtitulo, children }) {
  const [sistema, setSistema] = useState(
    () => document.documentElement.getAttribute('data-system') || 'dnd5e'
  );
  const [oscuro, setOscuro] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  const cambiarSistema = (nuevoSistema) => {
    setSistema(nuevoSistema);
    document.documentElement.setAttribute('data-system', nuevoSistema);
    try {
      localStorage.setItem('rollemaster_sistema', nuevoSistema);
    } catch {
      // Sin persistencia local
    }
  };

  const alternarTema = () => {
    const siguiente = !oscuro;
    setOscuro(siguiente);
    document.documentElement.classList.toggle('dark', siguiente);
    document.documentElement.classList.toggle('light', !siguiente);
    try {
      localStorage.setItem('rollemaster_tema', siguiente ? 'oscuro' : 'claro');
    } catch {
      // Sin persistencia local
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-contrast shadow-card">
            {sistema === 'dnd5e' ? (
              <Swords className="h-5 w-5" />
            ) : (
              <Flame className="h-5 w-5" />
            )}
          </div>
          <span className="font-display text-lg font-bold tracking-wide">
            Rollemaster
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => cambiarSistema('dnd5e')}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                sistema === 'dnd5e'
                  ? 'bg-accent text-accent-contrast'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              D&amp;D 5e
            </button>
            <button
              type="button"
              onClick={() => cambiarSistema('l5r')}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                sistema === 'l5r'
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
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-accent transition-colors hover:border-accent"
          >
            {oscuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
