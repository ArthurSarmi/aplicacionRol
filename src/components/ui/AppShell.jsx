import { NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Flame,
  LogOut,
  Swords,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AppShell({ children }) {
  const { user, perfil, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  const sistema = perfil?.sistema_favorito || 'dnd5e';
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
    <div className="flex min-h-dvh flex-col bg-bg text-ink pb-16 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <NavLink to="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-contrast shadow-card">
                {sistema === 'dnd5e' ? (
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
                  {sistema === 'dnd5e' ? 'D&D 5ª Edición' : '5 Anillos (L5R)'}
                </span>
              </div>
            </NavLink>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
              <NavLink to="/dashboard" className={claseEnlace}>
                <Compass className="h-4 w-4" />
                Panel
              </NavLink>
              <NavLink to="/perfil" className={claseEnlace}>
                <User className="h-4 w-4" />
                Mi perfil
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/perfil"
              className="flex items-center gap-2 rounded-full border border-border bg-surface-elevated py-1 pl-1 pr-3 transition-colors hover:border-accent"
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
              <span className="max-w-[110px] truncate text-xs font-semibold sm:max-w-[160px]">
                {nombreVisible}
              </span>
            </NavLink>

            <button
              type="button"
              onClick={handleSalir}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-danger hover:text-danger"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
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
        <div className="grid grid-cols-2">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium ${
                isActive ? 'text-accent' : 'text-ink-muted'
              }`
            }
          >
            <Compass className="h-5 w-5" />
            Panel
          </NavLink>
          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium ${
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
