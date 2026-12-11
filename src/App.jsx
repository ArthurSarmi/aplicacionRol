import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Database,
  Flame,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  Swords,
  AlertTriangle,
} from 'lucide-react';
import {
  comprobarConexionSupabase,
  isSupabaseConfigured,
} from './lib/supabaseClient';

export default function App() {
  const [sistema, setSistema] = useState('dnd5e');
  const [temaOscuro, setTemaOscuro] = useState(true);
  const [estadoSupabase, setEstadoSupabase] = useState({
    cargando: true,
    ok: false,
    estado: 'comprobando',
    mensaje: 'Comprobando conexión con Supabase...',
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-system', sistema);
    root.classList.toggle('dark', temaOscuro);
    root.classList.toggle('light', !temaOscuro);
  }, [sistema, temaOscuro]);

  async function verificarSupabase() {
    setEstadoSupabase({
      cargando: true,
      ok: false,
      estado: 'comprobando',
      mensaje: 'Comprobando conexión con Supabase...',
    });
    const resultado = await comprobarConexionSupabase();
    setEstadoSupabase({ cargando: false, ...resultado });
  }

  useEffect(() => {
    verificarSupabase();
  }, []);

  return (
    <div className="min-h-dvh bg-bg text-ink transition-colors duration-200">
      <header className="border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-contrast shadow-card">
              {sistema === 'dnd5e' ? (
                <Swords className="h-5 w-5" />
              ) : (
                <Flame className="h-5 w-5" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide sm:text-xl">
                Rollemaster DAW
              </h1>
              <p className="text-xs text-ink-muted">
                Fase 0 · Verificación de entorno y diseño camaleónico
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-lg border border-border bg-surface-elevated p-1"
              role="group"
              aria-label="Selector de sistema de juego"
            >
              <button
                type="button"
                onClick={() => setSistema('dnd5e')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  sistema === 'dnd5e'
                    ? 'bg-accent text-accent-contrast'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                D&amp;D 5e
              </button>
              <button
                type="button"
                onClick={() => setSistema('l5r')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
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
              onClick={() => setTemaOscuro((prev) => !prev)}
              aria-label="Alternar modo claro y oscuro"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent"
            >
              {temaOscuro ? (
                <>
                  <Sun className="h-4 w-4 text-accent" />
                  <span className="hidden sm:inline">Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-accent" />
                  <span className="hidden sm:inline">Oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <motion.section
          key={`${sistema}-${temaOscuro}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3 py-1 text-xs font-semibold text-accent">
            <Shield className="h-3.5 w-3.5" />
            {sistema === 'dnd5e'
              ? 'Tema activo: Dungeons & Dragons 5ª Edición'
              : 'Tema activo: La Leyenda de los 5 Anillos'}
          </span>

          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
            {sistema === 'dnd5e'
              ? 'Crónicas del Grimorio y la Mesa'
              : 'Ecos de Rokugán y los Cinco Anillos'}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            La estructura base de React 18, Vite, Tailwind CSS, Framer Motion y el
            sistema de temas dinámicos por variables CSS ya está operativa. Usa los
            controles superiores para comprobar la transición entre reglamentos y
            modos de luz.
          </p>
        </motion.section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-accent" />
                <h3 className="text-lg font-semibold">Conexión con Supabase</h3>
              </div>
              <button
                type="button"
                onClick={verificarSupabase}
                disabled={estadoSupabase.cargando}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${estadoSupabase.cargando ? 'animate-spin' : ''}`}
                />
                Reintentar
              </button>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-xl border border-border bg-surface-elevated p-4">
              {estadoSupabase.ok ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              )}
              <div className="space-y-1 text-sm">
                <p className="font-semibold">
                  {estadoSupabase.ok
                    ? 'Cliente conectado'
                    : isSupabaseConfigured
                      ? 'No se pudo verificar la conexión'
                      : 'Pendiente de configurar .env'}
                </p>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {estadoSupabase.mensaje}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h3 className="text-lg font-semibold">Checklist de Fase 0</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                <span>Proyecto Vite + React 18 y estructura modular en src/</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                <span>Tailwind CSS y variables CSS camaleónicas (D&amp;D 5e / L5R)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                <span>Repositorio conectado a GitHub (ramas main y develop)</span>
              </li>
              <li className="flex items-center gap-2">
                {estadoSupabase.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-accent" />
                )}
                <span>Credenciales de Supabase configuradas en .env</span>
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
