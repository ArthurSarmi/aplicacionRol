import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  FileText,
  Flame,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Swords,
  Trash2,
  Upload,
} from 'lucide-react';
import AppShell from '../components/ui/AppShell';
import HomebrewFormModal from '../components/manuals/HomebrewFormModal';
import HomebrewCampaignsModal from '../components/manuals/HomebrewCampaignsModal';
import UploadPdfModal from '../components/manuals/UploadPdfModal';
import { useAuth } from '../context/AuthContext';
import { useManuals } from '../context/ManualsContext';
import { useTheme } from '../context/ThemeContext';
import {
  CATEGORIAS_MANUAL,
  obtenerEtiquetaCategoria,
} from '../lib/manualsUtils';

export default function ManualsPage() {
  const { user } = useAuth();
  const {
    entradas,
    vinculosHomebrew,
    pdfs,
    cargando,
    errorManuales,
    cargarTodo,
    setEntradaActiva,
    setPaletaAbierta,
    eliminarHomebrew,
    abrirVisorPdf,
    eliminarPdf,
  } = useManuals();
  const { esModoEnPartida } = useTheme();

  const [pestana, setPestana] = useState('oficiales'); // 'oficiales' | 'homebrew' | 'pdfs'
  const [busqueda, setBusqueda] = useState('');
  const [filtroSistema, setFiltroSistema] = useState('todos'); // 'todos' | 'dnd5e' | 'l5r'
  const [filtroCategoria, setFiltroCategoria] = useState('todas');

  const [modalHomebrewAbierto, setModalHomebrewAbierto] = useState(false);
  const [homebrewAEditar, setHomebrewAEditar] = useState(null);
  const [homebrewVincular, setHomebrewVincular] = useState(null);
  const [modalSubirPdf, setModalSubirPdf] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const entradasOficiales = useMemo(
    () => entradas.filter((e) => e.es_oficial),
    [entradas]
  );

  const miHomebrew = useMemo(
    () => entradas.filter((e) => !e.es_oficial && e.creador_id === user?.id),
    [entradas, user?.id]
  );

  const homebrewDeCampanas = useMemo(
    () => entradas.filter((e) => !e.es_oficial && e.creador_id !== user?.id),
    [entradas, user?.id]
  );

  const filtrarLista = (lista) => {
    const q = busqueda.trim().toLowerCase();
    return lista.filter((e) => {
      if (filtroSistema !== 'todos' && e.sistema_juego !== filtroSistema) {
        return false;
      }
      if (filtroCategoria !== 'todas' && e.categoria !== filtroCategoria) {
        return false;
      }
      if (!q) return true;
      return (
        e.titulo.toLowerCase().includes(q) ||
        (e.resumen || '').toLowerCase().includes(q) ||
        e.contenido_md.toLowerCase().includes(q)
      );
    });
  };

  const oficialesFiltradas = useMemo(
    () => filtrarLista(entradasOficiales),
    [entradasOficiales, busqueda, filtroSistema, filtroCategoria]
  );

  const homebrewFiltrado = useMemo(
    () => filtrarLista(miHomebrew),
    [miHomebrew, busqueda, filtroSistema, filtroCategoria]
  );

  const pdfsFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pdfs.filter((p) => {
      if (filtroSistema !== 'todos' && p.sistema_juego !== filtroSistema) {
        return false;
      }
      if (!q) return true;
      return p.titulo.toLowerCase().includes(q);
    });
  }, [pdfs, busqueda, filtroSistema]);

  const handleEliminarHomebrew = async (entrada) => {
    setEliminandoId(entrada.id);
    await eliminarHomebrew(entrada.id);
    setEliminandoId(null);
  };

  const handleEliminarPdf = async (pdf) => {
    setEliminandoId(pdf.id);
    await eliminarPdf(pdf);
    setEliminandoId(null);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Cabecera */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-surface p-6 shadow-card"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex items-center gap-2 text-accent">
                <BookOpen className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Repositorio documental híbrido
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">
                Biblioteca de Manuales
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Consulta reglas oficiales, crea tu biblioteca personal de Homebrew
                o lee tus manuales PDF privados con marcadores.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletaAbierta(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
              >
                <Search className="h-4 w-4 text-accent" />
                Buscador global
                <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                  Ctrl+K
                </kbd>
              </button>

              {!esModoEnPartida && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setHomebrewAEditar(null);
                      setModalHomebrewAbierto(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                  >
                    <Plus className="h-4 w-4" />
                    Nuevo Homebrew
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalSubirPdf(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
                  >
                    <Upload className="h-4 w-4 text-accent" />
                    Subir PDF
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Pestañas */}
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setPestana('oficiales')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                pestana === 'oficiales'
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-border bg-surface-elevated text-ink-muted hover:text-ink'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Reglas Oficiales ({entradasOficiales.length})
            </button>
            <button
              type="button"
              onClick={() => setPestana('homebrew')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                pestana === 'homebrew'
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-border bg-surface-elevated text-ink-muted hover:text-ink'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Mi Homebrew ({miHomebrew.length})
            </button>
            <button
              type="button"
              onClick={() => setPestana('pdfs')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                pestana === 'pdfs'
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-border bg-surface-elevated text-ink-muted hover:text-ink'
              }`}
            >
              <FileText className="h-4 w-4" />
              Mis PDFs Privados ({pdfs.length})
            </button>
          </div>
        </motion.section>

        {errorManuales && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-xs text-danger">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorManuales}</span>
            </div>
            <button
              type="button"
              onClick={cargarTodo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 px-3 py-1.5 font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </button>
          </div>
        )}

        {/* Barra de filtros */}
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar por título, efecto o palabra clave..."
              className="w-full rounded-xl border border-border bg-surface-elevated py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-border bg-surface-elevated p-0.5 text-xs">
              {['todos', 'dnd5e', 'l5r'].map((sis) => (
                <button
                  key={sis}
                  type="button"
                  onClick={() => setFiltroSistema(sis)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                    filtroSistema === sis
                      ? 'bg-accent text-accent-contrast'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {sis === 'todos' ? 'Todos' : sis === 'dnd5e' ? 'D&D 5e' : 'L5R'}
                </button>
              ))}
            </div>

            {pestana !== 'pdfs' && (
              <select
                aria-label="Filtrar por categoría"
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
              >
                <option value="todas">Todas las categorías</option>
                {CATEGORIAS_MANUAL.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.etiqueta}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        {/* Contenido según pestaña */}
        {cargando ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface py-14 text-sm text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
            Cargando biblioteca...
          </div>
        ) : pestana === 'oficiales' ? (
          <div className="space-y-6">
            {oficialesFiltradas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center text-xs text-ink-muted">
                No se encontraron entradas oficiales con esos filtros. Si acabas
                de crear las tablas, ejecuta{' '}
                <code className="rounded bg-surface-elevated px-1.5 py-0.5 text-ink">
                  supabase/migrations/03_fase3_manuales_homebrew_pdfs.sql
                </code>{' '}
                y pulsa recargar.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {oficialesFiltradas.map((entrada) => (
                  <article
                    key={entrada.id}
                    onClick={() => setEntradaActiva(entrada)}
                    className="group cursor-pointer rounded-2xl border border-border bg-surface p-5 shadow-card transition-colors hover:border-accent"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        {entrada.sistema_juego === 'dnd5e' ? (
                          <Swords className="h-3 w-3 text-accent" />
                        ) : (
                          <Flame className="h-3 w-3 text-accent" />
                        )}
                        {entrada.sistema_juego === 'dnd5e' ? 'D&D 5e' : 'L5R'}
                      </span>
                      <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                        {obtenerEtiquetaCategoria(entrada.categoria)}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-ink group-hover:text-accent">
                      {entrada.titulo}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                      {entrada.resumen}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {homebrewDeCampanas.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold">
                  Homebrew compartido en tus campañas ({homebrewDeCampanas.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {homebrewDeCampanas.map((entrada) => (
                    <article
                      key={entrada.id}
                      onClick={() => setEntradaActiva(entrada)}
                      className="cursor-pointer rounded-2xl border border-secondary/40 bg-surface p-5 shadow-card transition-colors hover:border-accent"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
                          <Sparkles className="h-3 w-3" />
                          Homebrew de campaña
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          {obtenerEtiquetaCategoria(entrada.categoria)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-ink">
                        {entrada.titulo}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">
                        {entrada.resumen}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : pestana === 'homebrew' ? (
          homebrewFiltrado.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-accent" />
              <p className="mt-3 font-display text-lg font-bold text-ink">
                Tu biblioteca personal de Homebrew está vacía
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-ink-muted">
                Crea objetos mágicos, conjuros, técnicas de escuela o reglas
                caseras y reutilízalos en todas las campañas que dirijas.
              </p>
              <button
                type="button"
                onClick={() => {
                  setHomebrewAEditar(null);
                  setModalHomebrewAbierto(true);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                Crear mi primera regla Homebrew
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {homebrewFiltrado.map((entrada) => {
                const campanasVinculadas = vinculosHomebrew.filter(
                  (v) => v.entrada_id === entrada.id
                ).length;

                return (
                  <article
                    key={entrada.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card"
                  >
                    <div
                      onClick={() => setEntradaActiva(entrada)}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
                          <Sparkles className="h-3 w-3" />
                          {entrada.sistema_juego === 'dnd5e' ? 'D&D 5e' : 'L5R'}
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          {obtenerEtiquetaCategoria(entrada.categoria)}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-ink hover:text-accent">
                        {entrada.titulo}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs text-ink-muted">
                        {entrada.resumen || 'Pulsa para leer los detalles.'}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <button
                        type="button"
                        onClick={() => setHomebrewVincular(entrada)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
                      >
                        <Link2 className="h-3.5 w-3.5 text-accent" />
                        Campañas ({campanasVinculadas})
                      </button>

                      {!esModoEnPartida && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setHomebrewAEditar(entrada);
                              setModalHomebrewAbierto(true);
                            }}
                            aria-label="Editar Homebrew"
                            className="rounded-lg border border-border bg-surface-elevated p-1.5 text-ink-muted hover:border-accent hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={eliminandoId === entrada.id}
                            onClick={() => handleEliminarHomebrew(entrada)}
                            aria-label="Eliminar Homebrew"
                            className="rounded-lg border border-border bg-surface-elevated p-1.5 text-ink-muted hover:border-danger hover:text-danger"
                          >
                            {eliminandoId === entrada.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : pdfsFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center">
            <FileText className="mx-auto h-8 w-8 text-accent" />
            <p className="mt-3 font-display text-lg font-bold text-ink">
              Aún no has subido ningún manual PDF
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-ink-muted">
              Sube tus propios manuales PDF a tu almacén privado para leerlos en
              el navegador y crear marcadores de página directos a tus Favoritos.
            </p>
            <button
              type="button"
              onClick={() => setModalSubirPdf(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              <Upload className="h-4 w-4" />
              Subir mi primer PDF
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pdfsFiltrados.map((pdf) => (
              <article
                key={pdf.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                      <FileText className="h-3 w-3 text-accent" />
                      {pdf.sistema_juego === 'dnd5e'
                        ? 'D&D 5e'
                        : pdf.sistema_juego === 'l5r'
                          ? 'L5R'
                          : 'Otro'}
                    </span>
                    {pdf.total_paginas && (
                      <span className="text-[11px] text-ink-muted">
                        {pdf.total_paginas} págs.
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-ink">
                    {pdf.titulo}
                  </h3>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Almacenamiento privado · Acceso por URL firmada
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <button
                    type="button"
                    onClick={() => abrirVisorPdf(pdf, 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Abrir lector
                  </button>

                  {!esModoEnPartida && (
                    <button
                      type="button"
                      disabled={eliminandoId === pdf.id}
                      onClick={() => handleEliminarPdf(pdf)}
                      aria-label="Eliminar PDF"
                      className="rounded-lg border border-border bg-surface-elevated p-2 text-ink-muted hover:border-danger hover:text-danger"
                    >
                      {eliminandoId === pdf.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <HomebrewFormModal
        abierto={modalHomebrewAbierto}
        onClose={() => setModalHomebrewAbierto(false)}
        entradaEditar={homebrewAEditar}
      />
      <HomebrewCampaignsModal
        entrada={homebrewVincular}
        onClose={() => setHomebrewVincular(null)}
      />
      <UploadPdfModal
        abierto={modalSubirPdf}
        onClose={() => setModalSubirPdf(false)}
      />
    </AppShell>
  );
}
