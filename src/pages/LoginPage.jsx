import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Github,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import AuthLayout from '../components/ui/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { iniciarSesion, iniciarSesionOAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cargandoOAuth, setCargandoOAuth] = useState(false);

  const correoVerificado = searchParams.get('verificado') === '1';
  const claveActualizada = searchParams.get('claveActualizada') === '1';
  const destino = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Introduce tu correo electrónico y tu contraseña.');
      return;
    }

    setEnviando(true);
    const resultado = await iniciarSesion({ email, password });
    setEnviando(false);

    if (!resultado.ok) {
      setError(resultado.error);
      return;
    }

    navigate(destino, { replace: true });
  };

  const handleGitHub = async () => {
    setError('');
    setCargandoOAuth(true);
    const resultado = await iniciarSesionOAuth('github');
    if (!resultado.ok) {
      setError(resultado.error);
      setCargandoOAuth(false);
    }
  };

  return (
    <AuthLayout
      titulo="Bienvenido a la Mesa"
      subtitulo="Inicia sesión para acceder a tus campañas, fichas y grimorios."
    >
      {correoVerificado && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-success/40 bg-success/10 p-3 text-xs text-ink">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <span>
            ¡Correo confirmado! Ya puedes iniciar sesión con tu cuenta.
          </span>
        </div>
      )}

      {claveActualizada && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-success/40 bg-success/10 p-3 text-xs text-ink">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <span>
            Contraseña actualizada correctamente. Accede con tu nueva clave.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Correo electrónico
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aventurero@ejemplo.com"
              className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Contraseña
            </label>
            <Link
              to="/recuperar-password"
              className="text-xs font-medium text-accent hover:text-accent-hover hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="login-password"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setMostrarPassword((v) => !v)}
              aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              {mostrarPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={enviando}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
          {enviando ? 'Entrando...' : 'Iniciar sesión'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-ink-muted">o continúa con</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <button
        type="button"
        onClick={handleGitHub}
        disabled={cargandoOAuth}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent disabled:opacity-60"
      >
        {cargandoOAuth ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Github className="h-4 w-4" />
        )}
        Acceder con GitHub
      </button>

      <p className="mt-6 text-center text-sm text-ink-muted">
        ¿Aún no tienes cuenta?{' '}
        <Link
          to="/registro"
          className="font-semibold text-accent hover:text-accent-hover hover:underline"
        >
          Regístrate aquí
        </Link>
      </p>
    </AuthLayout>
  );
}
