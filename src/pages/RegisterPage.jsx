import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import AuthLayout from '../components/ui/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { registrarUsuario } = useAuth();
  const navigate = useNavigate();

  const [nombreUsuario, setNombreUsuario] = useState('');
  const [nombreMostrar, setNombreMostrar] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pendienteConfirmacion, setPendienteConfirmacion] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const usuarioLimpio = nombreUsuario.trim();
    if (!/^[a-zA-Z0-9_-]{3,24}$/.test(usuarioLimpio)) {
      setError(
        'El nombre de usuario debe tener entre 3 y 24 caracteres (solo letras, números, guiones o guion bajo).'
      );
      return;
    }

    if (!email.trim()) {
      setError('Introduce un correo electrónico válido.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setEnviando(true);
    const resultado = await registrarUsuario({
      email,
      password,
      nombreUsuario: usuarioLimpio,
      nombreMostrar: nombreMostrar.trim() || usuarioLimpio,
    });
    setEnviando(false);

    if (!resultado.ok) {
      setError(resultado.error);
      return;
    }

    if (resultado.requiereConfirmacion) {
      setPendienteConfirmacion(true);
    } else {
      navigate('/dashboard', { replace: true });
    }
  };

  if (pendienteConfirmacion) {
    return (
      <AuthLayout
        titulo="Revisa tu correo"
        subtitulo="Hemos enviado un enlace de verificación para activar tu cuenta."
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm leading-relaxed text-ink-muted">
            Hemos enviado un mensaje a{' '}
            <strong className="text-ink">{email}</strong>. Pulsa el enlace de
            confirmación para completar tu registro y entrar en la plataforma.
          </p>
          <p className="text-xs text-ink-muted">
            Si no lo ves en unos minutos, comprueba la carpeta de correo no
            deseado.
          </p>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
          >
            Volver a iniciar sesión
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      titulo="Crear cuenta"
      subtitulo="Únete como Director de Juego o jugador en tus campañas."
    >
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-username"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Usuario *
            </label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="reg-username"
                type="text"
                autoComplete="username"
                required
                value={nombreUsuario}
                onChange={(e) => setNombreUsuario(e.target.value)}
                placeholder="arthursarmi"
                className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-displayname"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Nombre visible
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="reg-displayname"
                type="text"
                autoComplete="name"
                value={nombreMostrar}
                onChange={(e) => setNombreMostrar(e.target.value)}
                placeholder="Arturo (Máster)"
                className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Correo electrónico *
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="reg-email"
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
          <label
            htmlFor="reg-password"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Contraseña *
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="reg-password"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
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

        <div>
          <label
            htmlFor="reg-password-confirm"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Confirmar contraseña *
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="reg-password-confirm"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmarPassword}
              onChange={(e) => setConfirmarPassword(e.target.value)}
              placeholder="Repite tu contraseña"
              className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={enviando}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
          {enviando ? 'Creando cuenta...' : 'Registrarme'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        ¿Ya tienes cuenta?{' '}
        <Link
          to="/login"
          className="font-semibold text-accent hover:text-accent-hover hover:underline"
        >
          Inicia sesión
        </Link>
      </p>
    </AuthLayout>
  );
}
