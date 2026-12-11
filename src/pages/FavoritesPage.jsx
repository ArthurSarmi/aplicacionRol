import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  BookOpen,
  FileText,
  FolderPlus,
  Loader2,
  Pin,
  PinOff,
  Trash2,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import { useManuals } from '../context/ManualsContext';
import { useTheme } from '../context/ThemeContext';
import { obtenerEtiquetaCategoria } from '../lib/manualsUtils';

export default function FavoritesPage() {
  const {
    colecciones,
    favoritos,
    entradas,
    pdfs,
    cargando,
    crearColeccion,
    eliminarColeccion,
    alternarAncladoFavorito,
    eliminarFavorito,
    setEntradaActiva,
    abrirVisorPdf,
  } = useManuals();
  const { esModoEnPartida } = useTheme();

  const [coleccionSeleccionada, setColeccionSeleccionada] = useState('todas');
  const [nuevaColeccion, setNuevaColeccion] = useState('');
  const [creandoCol, setCreandoCol] = useState(false);

  const favoritosEnriquecidos = useMemo(
    () =>
      favoritos.map((item) => ({
        ...item,
        entrada:
          item.tipo_item === 'entrada_manual'
            ? entradas.find((e) => e.id === item.entrada_manual_id) || null
            : null,
        pdf:
          item.tipo_item === 'marcador_pdf'
            ? pdfs.find((p) => p.id === item.manual_pdf_id) || null
            : null,
        coleccion: colecciones.find((c) => c.id === item.coleccion_id) || null,
      })),
    [favoritos, entradas, pdfs, colecciones]
  );

  const anclados = useMemo(
    () => favoritosEnriquecidos.filter((f) => f.anclado_rapido),
    [favoritosEnriquecidos]
  );

  const visibles = useMemo(() => {
    if (coleccionSeleccionada === 'todas') return favoritosEnriquecidos;
    return favoritosEnriquecidos.filter(
      (f) => f.coleccion_id === coleccionSeleccionada
    );
  }, [favoritosEnriquecidos, coleccionSeleccionada]);

  const handleCrearColeccion = async (e) => {
    e.preventDefault();
    if (nuevaColeccion.trim().length < 2) return;
    setCreandoCol(true);
    const res = await crearColeccion({ nombre: nuevaColeccion });
    setCreandoCol(false);
    if (res.ok) {
      setNuevaColeccion('');
      setColeccionSeleccionada(res.coleccion.id);
    }
  };

  const abrirItem = (item) => {
    if (item.tipo_item === 'entrada_manual' && item.entrada) {
      setEntradaActiva(item.entrada);
    } else if (item.tipo_item === 'marcador_pdf' && item.pdf) {
      abrirVisorPdf(item.pdf, item.pagina_pdf || 1);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-accent">
                <Bookmark className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Grimorio y Pantalla del Máster
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">
                Mis Favoritos y Marcadores
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Accede en un toque a tus conjuros, reglas frecuentes y páginas
                marcadas de tus manuales PDF.
              </p>
            </div>

            {!esModoEnPartida && (
              <form
                onSubmit={handleCrearColeccion}
                className="flex w-full gap-2 sm:w-auto"
              >
                <input
                  type="text"
                  value={nuevaColeccion}
                  onChange={(e) => setNuevaColeccion(e.target.value)}
                  placeholder="Nueva colección..."
                  className="flex-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none sm:w-48"
                />
                <button
                  type="submit"
                  disabled={creandoCol || nuevaColeccion.trim().length < 2}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-50"
                >
                  {creandoCol ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FolderPlus className="h-4 w-4" />
                  )}
                  Crear
                </button>
              </form>
            )}
          </div>
        </motion.section>

        {/* Anclados rápidos (siempre visibles en primer plano) */}
        {anclados.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-accent">
              <Pin className="h-4 w-4" />
              <h2 className="text-base font-bold">
                Anclados para consulta rápida en mesa ({anclados.length})
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {anclados.map((item) => (
                <button
                  key={`pin-${item.id}`}
                  type="button"
                  onClick={() => abrirItem(item)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-accent/50 bg-surface p-4 text-left shadow-card transition-colors hover:border-accent"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                      {item.tipo_item === 'marcador_pdf' ? (
                        <FileText className="h-4 w-4 shrink-0 text-accent" />
                      ) : (
                        <BookOpen className="h-4 w-4 shrink-0 text-accent" />
                      )}
                      <span className="truncate">
                        {item.tipo_item === 'marcador_pdf'
                          ? item.pdf?.titulo || 'Manual PDF'
                          : item.entrada?.titulo || 'Entrada de manual'}
                      </span>
                    </div>
                    {item.nota_personal && (
                      <p className="mt-1 truncate text-xs text-ink-muted">
                        {item.nota_personal}
                      </p>
                    )}
                  </div>
                  {item.tipo_item === 'marcador_pdf' && (
                    <span className="shrink-0 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-contrast">
                      Pág. {item.pagina_pdf || 1}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Pestañas de colecciones */}
        <section className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setColeccionSeleccionada('todas')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              coleccionSeleccionada === 'todas'
                ? 'bg-accent text-accent-contrast'
                : 'border border-border bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            Todas ({favoritosEnriquecidos.length})
          </button>

          {colecciones.map((col) => {
            const total = favoritosEnriquecidos.filter(
              (f) => f.coleccion_id === col.id
            ).length;
            const activa = coleccionSeleccionada === col.id;

            return (
              <div key={col.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setColeccionSeleccionada(col.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    activa
                      ? 'bg-accent text-accent-contrast'
                      : 'border border-border bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {col.nombre} ({total})
                </button>
                {!esModoEnPartida && colecciones.length > 1 && activa && (
                  <button
                    type="button"
                    onClick={() => {
                      eliminarColeccion(col.id);
                      setColeccionSeleccionada('todas');
                    }}
                    title="Eliminar esta colección"
                    aria-label="Eliminar colección"
                    className="rounded-lg border border-border bg-surface p-2 text-ink-muted hover:border-danger hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </section>

        {/* Listado de elementos */}
        {cargando ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-12 text-sm text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
            Cargando favoritos...
          </div>
        ) : visibles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center text-xs text-ink-muted">
            No hay elementos guardados en esta colección todavía. Abre cualquier
            regla desde <strong>Manuales</strong> o marca una página dentro de tu{' '}
            <strong>visor de PDFs</strong> para guardarla aquí.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((item) => {
              const esPdf = item.tipo_item === 'marcador_pdf';
              const titulo = esPdf
                ? item.pdf?.titulo || 'PDF eliminado'
                : item.entrada?.titulo || 'Entrada eliminada';

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card"
                >
                  <div
                    onClick={() => abrirItem(item)}
                    className="cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        {esPdf ? (
                          <>
                            <FileText className="h-3 w-3 text-accent" />
                            Marcador PDF · Pág. {item.pagina_pdf || 1}
                          </>
                        ) : (
                          <>
                            <BookOpen className="h-3 w-3 text-accent" />
                            {obtenerEtiquetaCategoria(item.entrada?.categoria)}
                          </>
                        )}
                      </span>
                      {item.coleccion && (
                        <span className="truncate text-[10px] text-ink-muted">
                          {item.coleccion.nombre}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-ink hover:text-accent">
                      {titulo}
                    </h3>

                    {item.nota_personal && (
                      <p className="text-xs leading-relaxed text-ink-muted">
                        {item.nota_personal}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      onClick={() => abrirItem(item)}
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      {esPdf
                        ? `Saltar a página ${item.pagina_pdf || 1}`
                        : 'Abrir ficha de regla'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => alternarAncladoFavorito(item)}
                        title={
                          item.anclado_rapido
                            ? 'Desanclar de accesos rápidos'
                            : 'Anclar en accesos rápidos'
                        }
                        className={`rounded-lg border p-1.5 transition-colors ${
                          item.anclado_rapido
                            ? 'border-accent bg-accent/15 text-accent'
                            : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                        }`}
                      >
                        {item.anclado_rapido ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {!esModoEnPartida && (
                        <button
                          type="button"
                          onClick={() => eliminarFavorito(item.id)}
                          aria-label="Eliminar favorito"
                          className="rounded-lg border border-border bg-surface-elevated p-1.5 text-ink-muted hover:border-danger hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
