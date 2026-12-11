import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Shield,
  Sparkles,
  UserCog,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, perfil, cargandoPerfil } = useAuth();

  const nombreVisible =
    perfil?.nombre_mostrar ||
    perfil?.nombre_usuario ||
    user?.email?.split('@')[0] ||
    'Aventurero';

  return (
    <AppShell>
      <div className="space-y-6">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3 py-1 text-xs font-semibold text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                Sesión activa verificada
              </span>
              <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                ¡Hola, {nombreVisible}!
              </h1>
              <p className="mt-1.5 text-sm text-ink-muted">
                {perfil?.biografia
                  ? perfil.biografia
                  : 'Tu mesa digital está lista. Personaliza tu perfil o prepárate para gestionar tus campañas.'}
              </p>
            </div>

            <Link
              to="/perfil"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover"
            >
              <UserCog className="h-4 w-4" />
              Editar mi perfil
            </Link>
          </div>
        </motion.section>

        {!cargandoPerfil && !perfil && (
          <div className="flex items-start gap-3 rounded-2xl border border-accent/50 bg-surface p-5 shadow-card">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-ink">
                No se encontró tu fila en public.perfiles
              </p>
              <p className="text-xs leading-relaxed text-ink-muted">
                Asegúrate de haber ejecutado el script{' '}
                <code className="rounded bg-surface-elevated px-1.5 py-0.5 text-ink">
                  supabase/migrations/01_fase1_auth_campanas.sql
                </code>{' '}
                en el SQL Editor de Supabase antes de registrar usuarios.
              </p>
            </div>
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center gap-2 text-accent">
              <Shield className="h-5 w-5" />
              <h2 className="text-base font-bold">Cuenta y Perfil</h2>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Usuario</dt>
                <dd className="font-semibold text-ink">
                  @{perfil?.nombre_usuario || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Correo</dt>
                <dd className="truncate font-medium text-ink">{user?.email}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Sistema favorito</dt>
                <dd className="font-semibold text-accent">
                  {perfil?.sistema_favorito === 'l5r' ? 'L5R (5 Anillos)' : 'D&D 5e'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Tema</dt>
                <dd className="capitalize text-ink">
                  {perfil?.tema_interfaz || 'oscuro'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center gap-2 text-accent">
              <Compass className="h-5 w-5" />
              <h2 className="text-base font-bold">Mis Campañas</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              En la <strong>Fase 2</strong> podrás crear campañas como Director de
              Juego, generar códigos de invitación, unirte como jugador y explorar
              las campañas de demostración de D&amp;D 5e y L5R.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-medium text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              Tablas campanas y participantes listas en BD
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center gap-2 text-accent">
              <BookOpen className="h-5 w-5" />
              <h2 className="text-base font-bold">Manuales y Grimorio</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              Próximamente en la <strong>Fase 3</strong>: buscador global{' '}
              <kbd className="rounded border border-border bg-surface-elevated px-1 py-0.5 text-[10px]">
                Ctrl + K
              </kbd>
              , biblioteca personal de Homebrew y visor privado de manuales PDF.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-medium text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              Bucket privado manuales-pdf configurado
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
