import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Flame,
  Loader2,
  Moon,
  Save,
  Sun,
  Swords,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, perfil, actualizarPerfil, subirAvatar } = useAuth();
  const inputArchivoRef = useRef(null);

  const [nombreUsuario, setNombreUsuario] = useState('');
  const [nombreMostrar, setNombreMostrar] = useState('');
  const [biografia, setBiografia] = useState('');
  const [temaInterfaz, setTemaInterfaz] = useState('oscuro');
  const [sistemaFavorito, setSistemaFavorito] = useState('dnd5e');
  const [sonidoDados, setSonidoDados] = useState(true);
  const [vistaCompacta, setVistaCompacta] = useState(false);

  const [guardando, setGuardando] = useState(false);
  const [subiendoAvatar, setSubiendoAvatar] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    if (!perfil) return;
    setNombreUsuario(perfil.nombre_usuario || '');
    setNombreMostrar(perfil.nombre_mostrar || '');
    setBiografia(perfil.biografia || '');
    setTemaInterfaz(perfil.tema_interfaz || 'oscuro');
    setSistemaFavorito(perfil.sistema_favorito || 'dnd5e');
    setSonidoDados(perfil.preferencias_json?.sonido_dados ?? true);
    setVistaCompacta(perfil.preferencias_json?.vista_compacta ?? false);
  }, [perfil]);

  const handleGuardar = async (e) => {
    e.preventDefault();
    setError('');
    setExito('');

    const usuarioLimpio = nombreUsuario.trim();
    if (!/^[a-zA-Z0-9_-]{3,24}$/.test(usuarioLimpio)) {
      setError(
        'El nombre de usuario debe tener entre 3 y 24 caracteres (letras, números, - o _).'
      );
      return;
    }

    setGuardando(true);
    const resultado = await actualizarPerfil({
      nombre_usuario: usuarioLimpio,
      nombre_mostrar: nombreMostrar.trim() || usuarioLimpio,
      biografia: biografia.trim() || null,
      tema_interfaz: temaInterfaz,
      sistema_favorito: sistemaFavorito,
      preferencias_json: {
        sonido_dados: sonidoDados,
        vista_compacta: vistaCompacta,
      },
    });
    setGuardando(false);

    if (!resultado.ok) {
      setError(resultado.error);
      return;
    }

    setExito('Perfil actualizado y preferencias aplicadas correctamente.');
  };

  const handleSeleccionarAvatar = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setError('');
    setExito('');
    setSubiendoAvatar(true);

    const resultado = await subirAvatar(archivo);
    setSubiendoAvatar(false);
    e.target.value = '';

    if (!resultado.ok) {
      setError(resultado.error);
      return;
    }

    setExito('Avatar actualizado correctamente en Supabase Storage.');
  };

  const inicial = (
    nombreMostrar ||
    nombreUsuario ||
    user?.email ||
    'A'
  )
    .charAt(0)
    .toUpperCase();

  return (
    <AppShell>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mx-auto max-w-2xl space-y-6"
      >
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Mi perfil</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Personaliza tu identidad en mesa, tu avatar y el tema visual por defecto.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {exito && (
          <div className="flex items-start gap-2.5 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-ink">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <span>{exito}</span>
          </div>
        )}

        {/* Tarjeta de Avatar */}
        <section className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card sm:flex-row">
          <div className="relative">
            {perfil?.avatar_url ? (
              <img
                src={perfil.avatar_url}
                alt={nombreMostrar || nombreUsuario}
                className="h-20 w-20 rounded-full border-2 border-accent object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-accent bg-surface-elevated font-display text-2xl font-bold text-accent">
                {inicial}
              </div>
            )}

            <button
              type="button"
              onClick={() => inputArchivoRef.current?.click()}
              disabled={subiendoAvatar}
              aria-label="Cambiar imagen de avatar"
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {subiendoAvatar ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </button>
            <input
              ref={inputArchivoRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleSeleccionarAvatar}
              className="hidden"
            />
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-lg font-bold">
              {nombreMostrar || nombreUsuario || 'Tu perfil'}
            </h2>
            <p className="text-xs text-ink-muted">{user?.email}</p>
            <p className="mt-1.5 text-xs text-ink-muted">
              Pulsa el icono de cámara para subir un retrato (JPG, PNG, WebP o GIF,
              máximo 2 MB).
            </p>
          </div>
        </section>

        {/* Formulario de datos y preferencias */}
        <form
          onSubmit={handleGuardar}
          className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="perfil-usuario"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Nombre de usuario
              </label>
              <input
                id="perfil-usuario"
                type="text"
                value={nombreUsuario}
                onChange={(e) => setNombreUsuario(e.target.value)}
                required
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-nombre"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Nombre visible en mesa
              </label>
              <input
                id="perfil-nombre"
                type="text"
                value={nombreMostrar}
                onChange={(e) => setNombreMostrar(e.target.value)}
                placeholder="Cómo te verán en las campañas"
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="perfil-bio"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
            >
              Biografía / Notas de jugador
            </label>
            <textarea
              id="perfil-bio"
              rows={3}
              value={biografia}
              onChange={(e) => setBiografia(e.target.value)}
              placeholder="Ej: Director de juego habitual de D&D 5e y samurái del Clan de la Grulla en L5R."
              className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Sistema favorito (tema inicial)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSistemaFavorito('dnd5e')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    sistemaFavorito === 'dnd5e'
                      ? 'border-accent bg-accent text-accent-contrast'
                      : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                  }`}
                >
                  <Swords className="h-4 w-4" />
                  D&amp;D 5e
                </button>
                <button
                  type="button"
                  onClick={() => setSistemaFavorito('l5r')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    sistemaFavorito === 'l5r'
                      ? 'border-accent bg-accent text-accent-contrast'
                      : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                  }`}
                >
                  <Flame className="h-4 w-4" />
                  L5R
                </button>
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Tema de interfaz
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTemaInterfaz('oscuro')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    temaInterfaz === 'oscuro'
                      ? 'border-accent bg-accent text-accent-contrast'
                      : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  Oscuro
                </button>
                <button
                  type="button"
                  onClick={() => setTemaInterfaz('claro')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    temaInterfaz === 'claro'
                      ? 'border-accent bg-accent text-accent-contrast'
                      : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  Claro
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-border bg-surface-elevated p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Preferencias de mesa
            </p>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span>Efectos de sonido en tiradas de dados</span>
              <input
                type="checkbox"
                checked={sonidoDados}
                onChange={(e) => setSonidoDados(e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--color-accent))]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span>Vista compacta en fichas y listados</span>
              <input
                type="checkbox"
                checked={vistaCompacta}
                onChange={(e) => setVistaCompacta(e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--color-accent))]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60 sm:w-auto"
            >
              {guardando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {guardando ? 'Guardando cambios...' : 'Guardar perfil'}
            </button>
          </div>
        </form>
      </motion.div>
    </AppShell>
  );
}
