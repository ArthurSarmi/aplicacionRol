import { NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Dices,
  Flame,
  LogOut,
  Moon,
  Sun,
  Swords,
  User,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { obtenerInfoSistema } from '../../lib/campaignUtils';

export default function AppShell({ children }) {
  const { user, perfil, cerrarSesion } = useAuth();
  const {
    sistemaActivo,
    esOscuro,
    esModoEnPartida,
    alternarTema,
    setModoEnPartida,
    alternarModoEnPartida,
  } = useTheme();
  const navigate = useNavigate();

  const infoSistema = obtenerInfoSistema(sistemaActivo);
  const nombreVisible =
    perfil?.nombre_mostrar ||
    perfil?.nombre_usuario ||
    user?.email?.split('@')[0] ||
    'Aventurero';

  const handleSalir = async () => {
    await cerrarSesion();
    navigate('/login', { replace: true });
  };

  const claseEnlace = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-accent text-accent-contrast'
        : 'text-ink-muted hover:bg-surface-elevated hover:text-ink'
    }`;

  return (
    <div className="flex min-h-dvh flex-col bg-bg pb-16 text-ink md:pb-0">
      <header
        className={`sticky top-0 z-30 border-b bg-surface/90 backdrop-blur transition-colors ${
          esModoEnPartida ? 'border-accent/60' : 'border-border'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:py-3">
          {/* Marca y navegación escritorio */}
          <div className="flex items-center gap-5">
            <NavLink to="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-contrast shadow-card">
                {sistemaActivo === 'dnd5e' ? (
                  <Swords className="h-5 w-5" />
                ) : (
                  <Flame className="h-5 w-5" />
                )}
              </div>
              <div>
                <span className="block font-display text-base font-bold leading-none sm:text-lg">
                  Rollemaster
                </span>
                <span className="text-[11px] text-ink-muted">
                  {infoSistema.nombreCorto}
                  {esModoEnPartida ? ' · En mesa' : ''}
                </span>
              </div>
            </NavLink>

            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label="Navegación principal"
            >
              <NavLink to="/dashboard" className={claseEnlace}>
                <Compass className="h-4 w-4" />
                Campañas
              </NavLink>
              {!esModoEnPartida && (
                <NavLink to="/perfil" className={claseEnlace}>
                  <User className="h-4 w-4" />
                  Mi perfil
                </NavLink>
              )}
            </nav>
          </div>

          {/* Controles globales: Modo Preparación/En Partida, Luz y Usuario */}
          <div className="flex items-center gap-2">
            {/* Conmutador global Preparación vs En Partida */}
            <div
              className="hidden items-center rounded-xl border border-border bg-surface-elevated p-0.5 sm:inline-flex"
              role="group"
              aria-label="Modo de uso"
            >
              <button
                type="button"
                onClick={() => setModoEnPartida('preparacion')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  !esModoEnPartida
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                Preparación
              </button>
              <button
                type="button"
                onClick={() => setModoEnPartida('en_partida')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  esModoEnPartida
                    ? 'bg-accent text-accent-contrast shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Dices className="h-3.5 w-3.5" />
                En Partida
              </button>
            </div>

            <button
              type="button"
              onClick={alternarTema}
              title={esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label="Cambiar entre modo claro y oscuro"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-elevated text-accent transition-colors hover:border-accent"
            >
              {esOscuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <NavLink
              to="/perfil"
              className="flex items-center gap-2 rounded-full border border-border bg-surface-elevated py-1 pl-1 pr-2.5 transition-colors hover:border-accent sm:pr-3"
            >
              {perfil?.avatar_url ? (
                <img
                  src={perfil.avatar_url}
                  alt={nombreVisible}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-accent">
                  {nombreVisible.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="hidden max-w-[130px] truncate text-xs font-semibold lg:inline">
                {nombreVisible}
              </span>
            </NavLink>

            <button
              type="button"
              onClick={handleSalir}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 text-xs font-medium text-ink-muted transition-colors hover:border-danger hover:text-danger"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden xl:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>

      {/* Barra de navegación inferior fija para móvil (Mobile-First) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-3">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <Compass className="h-5 w-5" />
            Campañas
          </NavLink>

          <button
            type="button"
            onClick={alternarModoEnPartida}
            className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold ${
              esModoEnPartida ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            {esModoEnPartida ? (
              <Dices className="h-5 w-5" />
            ) : (
              <Wrench className="h-5 w-5" />
            )}
            {esModoEnPartida ? 'En Partida' : 'Preparación'}
          </button>

          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <User className="h-5 w-5" />
            Perfil
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
