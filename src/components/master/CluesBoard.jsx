import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  Plus,
  ScrollText,
  Sparkles,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';

function SelloLacreRompiendose({ alTerminar }) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ delay: 0.75, duration: 0.35 }}
      onAnimationComplete={alTerminar}
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-surface/90 backdrop-blur-[2px]"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Mitad izquierda del sello de lacre */}
        <motion.div
          initial={{ x: 0, rotate: 0, scale: 1 }}
          animate={{ x: -28, rotate: -24, scale: 0.85, opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="absolute inset-0 flex items-center justify-center rounded-full border-4 border-secondary bg-danger shadow-lg"
          style={{ clipPath: 'inset(0 50% 0 0)' }}
        >
          <Sparkles className="h-7 w-7 text-accent-contrast" />
        </motion.div>

        {/* Mitad derecha del sello de lacre */}
        <motion.div
          initial={{ x: 0, rotate: 0, scale: 1 }}
          animate={{ x: 28, rotate: 24, scale: 0.85, opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="absolute inset-0 flex items-center justify-center rounded-full border-4 border-secondary bg-danger shadow-lg"
          style={{ clipPath: 'inset(0 0 0 50%)' }}
        >
          <Sparkles className="h-7 w-7 text-accent-contrast" />
        </motion.div>

        {/* Destello de revelación */}
        <motion.div
          initial={{ scale: 0.4, opacity: 0.9 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="h-16 w-16 rounded-full border-2 border-accent"
        />
      </div>
    </motion.div>
  );
}

export default function CluesBoard({
  campanaId,
  esMaster = false,
  esDemo = false,
  participantes = [],
}) {
  const { user } = useAuth();
  const fileRef = useRef(null);

  const [pistas, setPistas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [recienReveladas, setRecienReveladas] = useState({});
  const pistasPreviasRef = useRef({});

  // Formulario nueva pista
  const [mostrarForm, setMostrarForm] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [subiendoImg, setSubiendoImg] = useState(false);
  const [destinatarioId, setDestinatarioId] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarPistas = useCallback(async () => {
    if (!supabase || !campanaId) return;
    const { data, error } = await supabase
      .from('campana_pistas')
      .select('*')
      .eq('campana_id', campanaId)
      .order('creado_en', { ascending: false });

    setCargando(false);
    if (!error && Array.isArray(data)) {
      // Detectar pistas recién reveladas (para disparar la animación de lacre en vivo)
      const nuevasAnimaciones = {};
      data.forEach((p) => {
        const antes = pistasPreviasRef.current[p.id];
        if (
          p.estado_revelado &&
          antes !== undefined &&
          antes === false
        ) {
          nuevasAnimaciones[p.id] = true;
        }
      });

      const nuevoMapa = {};
      data.forEach((p) => {
        nuevoMapa[p.id] = p.estado_revelado;
      });
      pistasPreviasRef.current = nuevoMapa;

      if (Object.keys(nuevasAnimaciones).length > 0) {
        setRecienReveladas((prev) => ({ ...prev, ...nuevasAnimaciones }));
      }
      setPistas(data);
    }
  }, [campanaId]);

  useEffect(() => {
    setCargando(true);
    pistasPreviasRef.current = {};
    cargarPistas();
  }, [cargarPistas]);

  useRealtimeTable({
    tabla: 'campana_pistas',
    campanaId,
    habilitado: !esDemo && Boolean(campanaId),
    onCambio: (payload) => {
      if (
        payload.eventType === 'UPDATE' &&
        payload.new?.estado_revelado &&
        !payload.old?.estado_revelado
      ) {
        setRecienReveladas((prev) => ({ ...prev, [payload.new.id]: true }));
      }
      cargarPistas();
    },
  });

  const handleSubirImagen = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !supabase || !user?.id) return;
    if (file.size > 2 * 1024 * 1024) return;

    setSubiendoImg(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const ruta = `${user.id}/pista-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('avatares')
      .upload(ruta, file, { upsert: true });

    if (!error) {
      const {
        data: { publicUrl },
      } = supabase.storage.from('avatares').getPublicUrl(ruta);
      setImagenUrl(publicUrl);
    }
    setSubiendoImg(false);
    e.target.value = '';
  };

  const handleCrearPista = async (e) => {
    e.preventDefault();
    if (!titulo.trim() || !contenido.trim()) return;

    const nueva = {
      campana_id: campanaId,
      titulo: titulo.trim(),
      contenido: contenido.trim(),
      imagen_url: imagenUrl.trim() || null,
      estado_revelado: false,
      destinatario_id: destinatarioId || null,
    };

    if (esDemo) {
      setPistas((prev) => [
        { id: `demo-pista-${Date.now()}`, ...nueva, creado_en: new Date().toISOString() },
        ...prev,
      ]);
      setTitulo('');
      setContenido('');
      setImagenUrl('');
      setDestinatarioId('');
      setMostrarForm(false);
      return;
    }

    setGuardando(true);
    const { data, error } = await supabase
      .from('campana_pistas')
      .insert(nueva)
      .select()
      .single();
    setGuardando(false);

    if (!error && data) {
      setPistas((prev) => [data, ...prev]);
      pistasPreviasRef.current[data.id] = false;
      setTitulo('');
      setContenido('');
      setImagenUrl('');
      setDestinatarioId('');
      setMostrarForm(false);
    }
  };

  const alternarRevelado = async (pista) => {
    const nuevoEstado = !pista.estado_revelado;
    const cambios = {
      estado_revelado: nuevoEstado,
      revelado_en: nuevoEstado ? new Date().toISOString() : null,
    };

    if (nuevoEstado) {
      setRecienReveladas((prev) => ({ ...prev, [pista.id]: true }));
    }

    setPistas((prev) =>
      prev.map((p) => (p.id === pista.id ? { ...p, ...cambios } : p))
    );
    pistasPreviasRef.current[pista.id] = nuevoEstado;

    if (esDemo) return;
    await supabase.from('campana_pistas').update(cambios).eq('id', pista.id);
  };

  const eliminarPista = async (pistaId) => {
    setPistas((prev) => prev.filter((p) => p.id !== pistaId));
    if (esDemo) return;
    await supabase.from('campana_pistas').delete().eq('id', pistaId);
  };

  const visibles = esMaster
    ? pistas
    : pistas.filter(
        (p) =>
          p.estado_revelado &&
          (!p.destinatario_id || p.destinatario_id === user?.id)
      );

  const jugadores = participantes.filter((p) => p.rol === 'jugador');

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div>
          <div className="flex items-center gap-2 text-accent">
            <ScrollText className="h-5 w-5" />
            <h2 className="text-lg font-bold text-ink">
              Tablón de Pistas y Rumores
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {esMaster
              ? 'Prepara cartas, rumores o mapas en secreto y rómpeles el sello de lacre para revelarlos en vivo.'
              : 'Aquí aparecerán automáticamente las pistas y cartas que el Director de Juego os revele.'}
          </p>
        </div>

        {esMaster && (
          <button
            type="button"
            onClick={() => setMostrarForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            Preparar pista oculta
          </button>
        )}
      </div>

      {mostrarForm && esMaster && (
        <form
          onSubmit={handleCrearPista}
          className="space-y-3 rounded-2xl border border-accent/40 bg-surface p-5 shadow-card"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Título de la pista *
              </label>
              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej: Carta con sello de cera roja"
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Destinatario al revelarse
              </label>
              <select
                value={destinatarioId}
                onChange={(e) => setDestinatarioId(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="">Todo el grupo</option>
                {jugadores.map((j) => (
                  <option key={j.usuario_id} value={j.usuario_id}>
                    Solo: {j.perfil?.nombre_mostrar || j.perfil?.nombre_usuario}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-muted">
              Contenido *
            </label>
            <textarea
              rows={3}
              required
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              placeholder="Texto del rumor, pista, pergamino o descripción..."
              className="w-full rounded-xl border border-border bg-surface-elevated p-3 text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="url"
              value={imagenUrl}
              onChange={(e) => setImagenUrl(e.target.value)}
              placeholder="URL de imagen opcional o sube una desde tu equipo..."
              className="flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleSubirImagen}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={subiendoImg}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              {subiendoImg ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 text-accent" />
              )}
              Subir imagen
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-ink-muted"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
            >
              {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar pista sellada
            </button>
          </div>
        </form>
      )}

      {cargando ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-10 text-xs text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          Cargando pistas...
        </div>
      ) : visibles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center text-xs text-ink-muted">
          {esMaster
            ? 'No has preparado pistas todavía.'
            : 'Todavía no se ha revelado ninguna pista en esta campaña.'}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence>
            {visibles.map((pista) => {
              const destinatario = participantes.find(
                (p) => p.usuario_id === pista.destinatario_id
              );

              return (
                <motion.article
                  key={pista.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`relative overflow-hidden rounded-2xl border p-5 shadow-card ${
                    pista.estado_revelado
                      ? 'border-accent/50 bg-surface'
                      : 'border-dashed border-secondary/60 bg-surface-elevated/70'
                  }`}
                >
                  {recienReveladas[pista.id] && (
                    <SelloLacreRompiendose
                      alTerminar={() =>
                        setRecienReveladas((prev) => {
                          const copia = { ...prev };
                          delete copia[pista.id];
                          return copia;
                        })
                      }
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        pista.estado_revelado
                          ? 'bg-accent/15 text-accent'
                          : 'bg-secondary/15 text-secondary'
                      }`}
                    >
                      {pista.estado_revelado ? (
                        <>
                          <Unlock className="h-3 w-3" />
                          Revelada
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          Sellada (Oculta)
                        </>
                      )}
                    </span>

                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                      <Users className="h-3 w-3" />
                      {destinatario
                        ? `Solo ${destinatario.perfil?.nombre_mostrar || destinatario.perfil?.nombre_usuario}`
                        : 'Todo el grupo'}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-ink">
                    {pista.titulo}
                  </h3>

                  {pista.imagen_url && (
                    <img
                      src={pista.imagen_url}
                      alt={pista.titulo}
                      className="mt-3 max-h-56 w-full rounded-xl border border-border object-cover"
                    />
                  )}

                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                    {pista.contenido}
                  </p>

                  {esMaster && (
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <button
                        type="button"
                        onClick={() => alternarRevelado(pista)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          pista.estado_revelado
                            ? 'border border-border bg-surface-elevated text-ink-muted hover:text-ink'
                            : 'bg-accent text-accent-contrast hover:bg-accent-hover'
                        }`}
                      >
                        {pista.estado_revelado ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Volver a ocultar
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Romper sello y revelar
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => eliminarPista(pista.id)}
                        aria-label="Eliminar pista"
                        className="rounded-lg border border-border bg-surface-elevated p-1.5 text-ink-muted hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
