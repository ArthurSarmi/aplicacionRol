import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Compass,
  Dices,
  LogOut,
  Moon,
  Search,
  Sun,
  User,
  Wrench,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useManuals } from '../../context/ManualsContext';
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
  const { setPaletaAbierta } = useManuals();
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
    `inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[13px] font-medium transition-colors lg:gap-2 lg:px-3 lg:text-sm ${
      isActive
        ? 'bg-accent text-accent-contrast shadow-sm'
        : 'text-ink-muted hover:bg-surface-elevated hover:text-ink'
    }`;

  return (
    <div className="flex min-h-dvh flex-col bg-bg pb-16 text-ink md:pb-0">
      <header
        className={`sticky top-0 z-30 border-b bg-surface/90 backdrop-blur transition-colors ${
          esModoEnPartida ? 'border-accent/60' : 'border-border'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          {/* Marca y navegación escritorio */}
          <div className="flex shrink-0 items-center gap-3 lg:gap-5">
            <NavLink to="/dashboard" className="flex shrink-0 items-center gap-2.5 lg:gap-3">
              <BrandLogo size="sm" />
              <div className="flex flex-col justify-center">
                <span className="font-display text-base font-bold leading-tight tracking-wide sm:text-lg">
                  Rollemaster
                </span>
                <span className="text-[11px] font-medium leading-tight text-ink-muted">
                  {infoSistema.nombreCorto}
                  {esModoEnPartida ? ' · En mesa' : ''}
                </span>
              </div>
            </NavLink>

            <div className="hidden h-6 w-px bg-border md:block" aria-hidden="true" />

            <nav
              className="hidden shrink-0 items-center gap-1 md:flex lg:gap-1.5"
              aria-label="Navegación principal"
            >
              <NavLink to="/dashboard" className={claseEnlace}>
                <Compass className="h-4 w-4 shrink-0" />
                Campañas
              </NavLink>
              <NavLink to="/manuales" className={claseEnlace}>
                <BookOpen className="h-4 w-4 shrink-0" />
                Manuales
              </NavLink>
              <NavLink to="/favoritos" className={claseEnlace}>
                <Bookmark className="h-4 w-4 shrink-0" />
                Favoritos
              </NavLink>
            </nav>
          </div>

          {/* Controles globales: Ctrl+K, Modo Preparación/En Partida, Luz y Usuario */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Botón Paleta Global Ctrl+K */}
            <button
              type="button"
              onClick={() => setPaletaAbierta(true)}
              aria-label="Abrir buscador global Ctrl+K"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-xs font-medium text-ink-muted transition-colors hover:border-accent hover:text-ink lg:w-auto lg:gap-2 lg:px-3"
            >
              <Search className="h-4 w-4 shrink-0 text-accent" />
              <span className="hidden lg:inline">Buscar</span>
              <kbd className="hidden rounded-md border border-border bg-surface px-1.5 py-0.5 text-[10px] font-semibold xl:inline">
                Ctrl+K
              </kbd>
            </button>

            {/* Conmutador global Preparación vs En Partida */}
            <div
              className="hidden h-9 shrink-0 items-center gap-0.5 rounded-xl border border-border bg-surface-elevated p-1 sm:inline-flex"
              role="group"
              aria-label="Modo de uso"
            >
              <button
                type="button"
                onClick={() => setModoEnPartida('preparacion')}
                title="Modo Preparación"
                className={`inline-flex h-full items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors xl:px-2.5 ${
                  !esModoEnPartida
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline">Preparación</span>
              </button>
              <button
                type="button"
                onClick={() => setModoEnPartida('en_partida')}
                title="Modo En Partida"
                className={`inline-flex h-full items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors xl:px-2.5 ${
                  esModoEnPartida
                    ? 'bg-accent text-accent-contrast shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Dices className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline">En Partida</span>
              </button>
            </div>

            <div className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={alternarTema}
              title={esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label="Cambiar entre modo claro y oscuro"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-accent transition-colors hover:border-accent"
            >
              {esOscuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <NavLink
              to="/perfil"
              title={`Mi perfil (${nombreVisible})`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated transition-colors hover:border-accent xl:w-auto xl:px-2.5"
            >
              {perfil?.avatar_url ? (
                <img
                  src={perfil.avatar_url}
                  alt={nombreVisible}
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-accent">
                  {nombreVisible.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="hidden max-w-[110px] truncate text-xs font-semibold xl:inline">
                {nombreVisible}
              </span>
            </NavLink>

            <button
              type="button"
              onClick={handleSalir}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-ink-muted transition-colors hover:border-danger hover:text-danger"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>

      {/* Barra de navegación inferior fija para móvil (4 pestañas principales + modo) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-4">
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

          <NavLink
            to="/manuales"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <BookOpen className="h-5 w-5" />
            Manuales
          </NavLink>

          <NavLink
            to="/favoritos"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <Bookmark className="h-5 w-5" />
            Favoritos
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
              <User className="h-5 w-5" />
            )}
            {esModoEnPartida ? 'En Mesa' : 'Preparar'}
          </button>
        </div>
      </nav>
    </div>
  );
}
