import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookOpen,
  Compass,
  Dices,
  FileText,
  Flame,
  Search,
  Sparkles,
  Swords,
  User,
  X,
} from 'lucide-react';
import { useManuals } from '../../context/ManualsContext';
import { useTheme } from '../../context/ThemeContext';
import {
  evaluarTiradaRapida,
  obtenerEtiquetaCategoria,
} from '../../lib/manualsUtils';

export default function CommandPalette() {
  const {
    paletaAbierta,
    setPaletaAbierta,
    entradas,
    pdfs,
    favoritos,
    setEntradaActiva,
    abrirVisorPdf,
  } = useManuals();
  const { sistemaActivo } = useTheme();
  const navigate = useNavigate();

  const inputRef = useRef(null);
  const [consulta, setConsulta] = useState('');
  const [filtroSistema, setFiltroSistema] = useState('todos'); // 'todos' | 'dnd5e' | 'l5r'
  const [resultadoTirada, setResultadoTirada] = useState(null);

  useEffect(() => {
    if (paletaAbierta) {
      setConsulta('');
      setResultadoTirada(null);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [paletaAbierta]);

  useEffect(() => {
    if (!paletaAbierta) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setPaletaAbierta(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [paletaAbierta, setPaletaAbierta]);

  const esComandoTirar = consulta.trim().toLowerCase().startsWith('/tirar');

  const resultadosEntradas = useMemo(() => {
    if (esComandoTirar) return [];
    const q = consulta.trim().toLowerCase();

    return entradas
      .filter((e) => {
        if (filtroSistema !== 'todos' && e.sistema_juego !== filtroSistema) {
          return false;
        }
        if (!q) return true;
        return (
          e.titulo.toLowerCase().includes(q) ||
          (e.resumen || '').toLowerCase().includes(q) ||
          e.categoria.toLowerCase().includes(q) ||
          e.contenido_md.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Prioriza entradas del sistema activo actual
        const aActual = a.sistema_juego === sistemaActivo ? 0 : 1;
        const bActual = b.sistema_juego === sistemaActivo ? 0 : 1;
        return aActual - bActual;
      })
      .slice(0, 12);
  }, [entradas, consulta, filtroSistema, sistemaActivo, esComandoTirar]);

  const marcadoresPdf = useMemo(() => {
    if (esComandoTirar) return [];
    const q = consulta.trim().toLowerCase();
    return favoritos
      .filter((f) => f.tipo_item === 'marcador_pdf')
      .map((f) => ({
        ...f,
        pdf: pdfs.find((p) => p.id === f.manual_pdf_id),
      }))
      .filter((item) => {
        if (!item.pdf) return false;
        if (!q) return true;
        return (
          item.pdf.titulo.toLowerCase().includes(q) ||
          (item.nota_personal || '').toLowerCase().includes(q) ||
          String(item.pagina_pdf || '').includes(q)
        );
      })
      .slice(0, 5);
  }, [favoritos, pdfs, consulta, esComandoTirar]);

  const ejecutarComandoTirar = (e) => {
    e?.preventDefault();
    if (!esComandoTirar) return;
    const res = evaluarTiradaRapida(consulta);
    setResultadoTirada(res);
  };

  const irARuta = (ruta) => {
    setPaletaAbierta(false);
    navigate(ruta);
  };

  return (
    <AnimatePresence>
      {paletaAbierta && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-12 sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Paleta global de comandos y búsqueda"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPaletaAbierta(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
          >
            {/* Buscador */}
            <form
              onSubmit={ejecutarComandoTirar}
              className="flex items-center gap-2.5 border-b border-border px-4 py-3.5"
            >
              {esComandoTirar ? (
                <Dices className="h-5 w-5 shrink-0 text-accent" />
              ) : (
                <Search className="h-5 w-5 shrink-0 text-ink-muted" />
              )}
              <input
                ref={inputRef}
                type="text"
                value={consulta}
                onChange={(e) => {
                  setConsulta(e.target.value);
                  if (!e.target.value.trim().toLowerCase().startsWith('/tirar')) {
                    setResultadoTirada(null);
                  }
                }}
                placeholder="Buscar reglas, conjuros, técnicas, marcadores o escribir /tirar 1d20+5..."
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletaAbierta(false)}
                aria-label="Cerrar paleta"
                className="rounded-lg border border-border bg-surface-elevated p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            {/* Filtros de sistema */}
            {!esComandoTirar && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface-elevated/50 px-4 py-2 text-xs">
                <div className="flex items-center gap-1.5">
                  {['todos', 'dnd5e', 'l5r'].map((sis) => (
                    <button
                      key={sis}
                      type="button"
                      onClick={() => setFiltroSistema(sis)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                        filtroSistema === sis
                          ? 'bg-accent text-accent-contrast'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {sis === 'todos'
                        ? 'Todos'
                        : sis === 'dnd5e'
                          ? 'D&D 5e'
                          : 'L5R'}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-ink-muted">
                  Truco: escribe <code className="text-accent">/tirar 1d20+5</code> y
                  pulsa Enter
                </span>
              </div>
            )}

            {/* Cuerpo */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {esComandoTirar ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated p-4">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Lanzamiento rápido de dados
                      </p>
                      <p className="text-xs text-ink-muted">
                        Pulsa Enter o el botón para lanzar{' '}
                        <code className="text-accent">{consulta}</code>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={ejecutarComandoTirar}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
                    >
                      <Dices className="h-4 w-4" />
                      Lanzar
                    </button>
                  </div>

                  {resultadoTirada && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`rounded-xl border p-4 ${
                        !resultadoTirada.ok
                          ? 'border-danger/40 bg-danger/10 text-danger'
                          : resultadoTirada.esCritico
                            ? 'border-success bg-success/15 text-ink'
                            : resultadoTirada.esPifia
                              ? 'border-danger bg-danger/15 text-ink'
                              : 'border-accent/50 bg-surface-elevated text-ink'
                      }`}
                    >
                      {!resultadoTirada.ok ? (
                        <p className="text-xs font-medium">
                          {resultadoTirada.error}
                        </p>
                      ) : (
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                              Resultado ({resultadoTirada.formula})
                              {resultadoTirada.esCritico && ' · ¡CRÍTICO!'}
                              {resultadoTirada.esPifia && ' · ¡PIFIA!'}
                            </p>
                            <p className="mt-1 text-xs text-ink-muted">
                              Dados: [{resultadoTirada.dados.join(', ')}]
                              {resultadoTirada.modificador !== 0 &&
                                ` ${resultadoTirada.modificador > 0 ? '+' : ''}${resultadoTirada.modificador}`}
                            </p>
                          </div>
                          <span className="font-display text-3xl font-bold text-accent">
                            {resultadoTirada.total}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              ) : (
                <>
                  {/* Entradas del manual y Homebrew */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Reglas, Conjuros, Técnicas y Homebrew ({resultadosEntradas.length})
                    </p>
                    {resultadosEntradas.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-ink-muted">
                        No hay resultados para &ldquo;{consulta}&rdquo;.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {resultadosEntradas.map((entrada) => (
                          <li key={entrada.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setPaletaAbierta(false);
                                setEntradaActiva(entrada);
                              }}
                              className="flex w-full items-center justify-between gap-3 rounded-xl border border-transparent bg-surface-elevated/60 px-3.5 py-2.5 text-left transition-colors hover:border-accent hover:bg-surface-elevated"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  {entrada.sistema_juego === 'dnd5e' ? (
                                    <Swords className="h-3.5 w-3.5 shrink-0 text-accent" />
                                  ) : (
                                    <Flame className="h-3.5 w-3.5 shrink-0 text-accent" />
                                  )}
                                  <span className="truncate text-sm font-semibold text-ink">
                                    {entrada.titulo}
                                  </span>
                                  {!entrada.es_oficial && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-secondary/15 px-1.5 py-0.5 text-[10px] font-semibold text-secondary">
                                      <Sparkles className="h-2.5 w-2.5" />
                                      Homebrew
                                    </span>
                                  )}
                                </div>
                                {entrada.resumen && (
                                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                                    {entrada.resumen}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                                {obtenerEtiquetaCategoria(entrada.categoria)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Marcadores de PDF */}
                  {marcadoresPdf.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Marcadores de PDF ({marcadoresPdf.length})
                      </p>
                      <ul className="space-y-1.5">
                        {marcadoresPdf.map((m) => (
                          <li key={m.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setPaletaAbierta(false);
                                abrirVisorPdf(m.pdf, m.pagina_pdf || 1);
                              }}
                              className="flex w-full items-center justify-between gap-3 rounded-xl border border-transparent bg-surface-elevated/60 px-3.5 py-2 text-left transition-colors hover:border-accent hover:bg-surface-elevated"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <FileText className="h-4 w-4 shrink-0 text-accent" />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-ink">
                                    {m.pdf.titulo}
                                  </p>
                                  {m.nota_personal && (
                                    <p className="truncate text-[11px] text-ink-muted">
                                      {m.nota_personal}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="shrink-0 rounded-md bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
                                Pág. {m.pagina_pdf || 1}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Accesos rápidos */}
                  {!consulta.trim() && (
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Navegación rápida
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <button
                          type="button"
                          onClick={() => irARuta('/dashboard')}
                          className="flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink hover:border-accent"
                        >
                          <Compass className="h-4 w-4 text-accent" />
                          Campañas
                        </button>
                        <button
                          type="button"
                          onClick={() => irARuta('/manuales')}
                          className="flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink hover:border-accent"
                        >
                          <BookOpen className="h-4 w-4 text-accent" />
                          Manuales
                        </button>
                        <button
                          type="button"
                          onClick={() => irARuta('/favoritos')}
                          className="flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink hover:border-accent"
                        >
                          <Bookmark className="h-4 w-4 text-accent" />
                          Favoritos
                        </button>
                        <button
                          type="button"
                          onClick={() => irARuta('/perfil')}
                          className="flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-ink hover:border-accent"
                        >
                          <User className="h-4 w-4 text-accent" />
                          Perfil
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
