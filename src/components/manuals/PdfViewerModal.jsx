import { useEffect, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pin,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useManuals } from '../../context/ManualsContext';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export default function PdfViewerModal() {
  const {
    pdfVisorActivo,
    cerrarVisorPdf,
    obtenerUrlFirmadaPdf,
    actualizarTotalPaginasPdf,
    colecciones,
    guardarFavorito,
  } = useManuals();

  const [urlFirmada, setUrlFirmada] = useState('');
  const [cargandoUrl, setCargandoUrl] = useState(false);
  const [error, setError] = useState('');
  const [numPaginas, setNumPaginas] = useState(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [inputPagina, setInputPagina] = useState('1');
  const [escala, setEscala] = useState(1.0);

  // Panel de marcador de página
  const [mostrarMarcador, setMostrarMarcador] = useState(false);
  const [coleccionId, setColeccionId] = useState('');
  const [notaMarcador, setNotaMarcador] = useState('');
  const [ancladoRapido, setAncladoRapido] = useState(false);
  const [guardandoMarcador, setGuardandoMarcador] = useState(false);
  const [marcadorGuardado, setMarcadorGuardado] = useState(false);

  const pdf = pdfVisorActivo?.pdf || null;
  const paginaInicial = pdfVisorActivo?.paginaInicial || 1;

  useEffect(() => {
    if (!pdf) {
      setUrlFirmada('');
      setNumPaginas(null);
      setError('');
      setMostrarMarcador(false);
      setMarcadorGuardado(false);
      return;
    }

    let activo = true;
    setCargandoUrl(true);
    setError('');
    setPaginaActual(paginaInicial);
    setInputPagina(String(paginaInicial));
    setMarcadorGuardado(false);

    obtenerUrlFirmadaPdf(pdf.ruta_storage).then((res) => {
      if (!activo) return;
      setCargandoUrl(false);
      if (!res.ok) {
        setError(res.error || 'No se pudo generar el enlace seguro al PDF.');
        return;
      }
      setUrlFirmada(res.url);
    });

    return () => {
      activo = false;
    };
  }, [pdf?.id, paginaInicial]);

  useEffect(() => {
    if (!pdf) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') cerrarVisorPdf();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdf, cerrarVisorPdf]);

  if (!pdf) return null;

  const irAPagina = (nueva) => {
    const maximo = numPaginas || 9999;
    const segura = Math.max(1, Math.min(maximo, nueva));
    setPaginaActual(segura);
    setInputPagina(String(segura));
    setMarcadorGuardado(false);
  };

  const handleSaltoFormulario = (e) => {
    e.preventDefault();
    const num = parseInt(inputPagina, 10);
    if (!Number.isNaN(num)) {
      irAPagina(num);
    }
  };

  const handleLoadSuccess = ({ numPages }) => {
    setNumPaginas(numPages);
    if (paginaActual > numPages) {
      irAPagina(numPages);
    }
    if (!pdf.total_paginas || pdf.total_paginas !== numPages) {
      actualizarTotalPaginasPdf(pdf.id, numPages);
    }
  };

  const handleGuardarMarcador = async (e) => {
    e.preventDefault();
    const destino = coleccionId || colecciones[0]?.id;
    if (!destino) return;

    setGuardandoMarcador(true);
    const res = await guardarFavorito({
      coleccionId: destino,
      tipoItem: 'marcador_pdf',
      manualPdfId: pdf.id,
      paginaPdf: paginaActual,
      notaPersonal: notaMarcador || `Página ${paginaActual} de ${pdf.titulo}`,
      ancladoRapido,
    });
    setGuardandoMarcador(false);

    if (res.ok) {
      setMarcadorGuardado(true);
      setMostrarMarcador(false);
      setNotaMarcador('');
      setAncladoRapido(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-bg/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Visor PDF: ${pdf.titulo}`}
    >
      {/* Barra superior del lector */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-bold text-ink sm:text-lg">
            {pdf.titulo}
          </h2>
          <p className="text-[11px] text-ink-muted">
            Página {paginaActual}
            {numPaginas ? ` de ${numPaginas}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Navegación de páginas */}
          <div className="flex items-center gap-1 rounded-xl border border-border bg-surface-elevated px-1.5 py-1">
            <button
              type="button"
              onClick={() => irAPagina(paginaActual - 1)}
              disabled={paginaActual <= 1}
              aria-label="Página anterior"
              className="rounded-lg p-1 text-ink hover:bg-surface disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <form onSubmit={handleSaltoFormulario} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={numPaginas || 9999}
                value={inputPagina}
                onChange={(e) => setInputPagina(e.target.value)}
                aria-label="Número de página"
                className="w-14 rounded-md border border-border bg-surface px-1.5 py-0.5 text-center text-xs font-semibold text-ink focus:border-accent focus:outline-none"
              />
              {numPaginas && (
                <span className="pr-1 text-xs text-ink-muted">/ {numPaginas}</span>
              )}
            </form>

            <button
              type="button"
              onClick={() => irAPagina(paginaActual + 1)}
              disabled={Boolean(numPaginas && paginaActual >= numPaginas)}
              aria-label="Página siguiente"
              className="rounded-lg p-1 text-ink hover:bg-surface disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Zoom */}
          <div className="hidden items-center gap-1 rounded-xl border border-border bg-surface-elevated px-1.5 py-1 sm:flex">
            <button
              type="button"
              onClick={() => setEscala((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
              aria-label="Alejar"
              className="rounded-lg p-1 text-ink hover:bg-surface"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-11 text-center text-xs font-semibold text-ink-muted">
              {Math.round(escala * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setEscala((s) => Math.min(2.0, +(s + 0.15).toFixed(2)))}
              aria-label="Acercar"
              className="rounded-lg p-1 text-ink hover:bg-surface"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {/* Guardar marcador en página actual */}
          <button
            type="button"
            onClick={() => {
              setColeccionId(colecciones[0]?.id || '');
              setMostrarMarcador((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            {marcadorGuardado ? (
              <>
                <Check className="h-4 w-4" />
                Marcada
              </>
            ) : (
              <>
                <BookmarkPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Marcar pág. {paginaActual}</span>
                <span className="sm:hidden">Pág. {paginaActual}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={cerrarVisorPdf}
            aria-label="Cerrar lector PDF"
            className="rounded-xl border border-border bg-surface-elevated p-2 text-ink-muted hover:border-accent hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Formulario desplegable de marcador */}
      {mostrarMarcador && (
        <form
          onSubmit={handleGuardarMarcador}
          className="border-b border-accent/40 bg-surface-elevated px-4 py-3"
        >
          <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-end">
            <div className="sm:w-52">
              <label className="mb-1 block text-[11px] font-semibold text-ink-muted">
                Colección de Favoritos
              </label>
              <select
                value={coleccionId || colecciones[0]?.id || ''}
                onChange={(e) => setColeccionId(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                {colecciones.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="mb-1 block text-[11px] font-semibold text-ink-muted">
                Nota del marcador (Página {paginaActual})
              </label>
              <input
                type="text"
                value={notaMarcador}
                onChange={(e) => setNotaMarcador(e.target.value)}
                placeholder="Ej: Reglas de combate y estados, Tabla de armas..."
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-1.5 pb-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={ancladoRapido}
                onChange={(e) => setAncladoRapido(e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--color-accent))]"
              />
              <Pin className="h-3.5 w-3.5 text-accent" />
              Anclar
            </label>

            <button
              type="submit"
              disabled={guardandoMarcador}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
            >
              {guardandoMarcador && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar
            </button>
          </div>
        </form>
      )}

      {/* Área de renderizado del PDF */}
      <div className="flex flex-1 justify-center overflow-auto p-4">
        {cargandoUrl ? (
          <div className="flex flex-col items-center justify-center gap-2 text-ink-muted">
            <Loader2 className="h-7 w-7 animate-spin text-accent" />
            <p className="text-xs">Generando acceso privado seguro...</p>
          </div>
        ) : error ? (
          <div className="my-auto flex max-w-md flex-col items-center gap-2 rounded-2xl border border-danger/40 bg-surface p-6 text-center">
            <AlertCircle className="h-8 w-8 text-danger" />
            <p className="text-sm font-semibold text-ink">
              No se pudo abrir el PDF
            </p>
            <p className="text-xs text-ink-muted">{error}</p>
          </div>
        ) : urlFirmada ? (
          <Document
            file={urlFirmada}
            onLoadSuccess={handleLoadSuccess}
            onLoadError={(err) =>
              setError(`Error al renderizar el documento: ${err.message}`)
            }
            loading={
              <div className="flex items-center gap-2 py-12 text-xs text-ink-muted">
                <Loader2 className="h-5 w-5 animate-spin text-accent" />
                Cargando páginas del manual...
              </div>
            }
          >
            <div className="overflow-hidden rounded-xl border border-border bg-white shadow-card">
              <Page
                pageNumber={paginaActual}
                scale={escala}
                renderTextLayer
                renderAnnotationLayer
              />
            </div>
          </Document>
        ) : null}
      </div>
    </div>
  );
}
