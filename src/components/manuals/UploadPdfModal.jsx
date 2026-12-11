import { useRef, useState } from 'react';
import { AlertCircle, FileUp, Loader2 } from 'lucide-react';
import Modal from '../ui/Modal';
import { useManuals } from '../../context/ManualsContext';

export default function UploadPdfModal({ abierto, onClose }) {
  const { subirPdf } = useManuals();
  const inputRef = useRef(null);

  const [archivo, setArchivo] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [sistemaJuego, setSistemaJuego] = useState('dnd5e');
  const [error, setError] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  const resetear = () => {
    setArchivo(null);
    setTitulo('');
    setSistemaJuego('dnd5e');
    setError('');
  };

  const handleCerrar = () => {
    if (subiendo) return;
    resetear();
    onClose();
  };

  const handleCambioArchivo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setArchivo(file);
    if (!titulo.trim()) {
      setTitulo(file.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!archivo) {
      setError('Selecciona un archivo PDF primero.');
      return;
    }

    setSubiendo(true);
    const res = await subirPdf({ archivo, titulo, sistemaJuego });
    setSubiendo(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    resetear();
    onClose();
  };

  return (
    <Modal
      abierto={abierto}
      onClose={handleCerrar}
      titulo="Subir manual PDF privado"
      subtitulo="El archivo se almacena en tu carpeta privada de Supabase Storage y solo tú puedes verlo."
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            onChange={handleCambioArchivo}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-surface-elevated px-4 py-6 text-center transition-colors hover:border-accent"
          >
            <FileUp className="h-7 w-7 text-accent" />
            <span className="text-sm font-semibold text-ink">
              {archivo ? archivo.name : 'Seleccionar archivo PDF'}
            </span>
            <span className="text-xs text-ink-muted">
              {archivo
                ? `${(archivo.size / (1024 * 1024)).toFixed(2)} MB`
                : 'Solo formato .pdf (máximo 50 MB)'}
            </span>
          </button>
        </div>

        <div>
          <label
            htmlFor="pdf-titulo"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Título del manual
          </label>
          <input
            id="pdf-titulo"
            type="text"
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Manual del Jugador 5e (Personal)"
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="pdf-sistema"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Sistema asociado
          </label>
          <select
            id="pdf-sistema"
            value={sistemaJuego}
            onChange={(e) => setSistemaJuego(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="dnd5e">Dungeons &amp; Dragons 5e</option>
            <option value="l5r">La Leyenda de los 5 Anillos (L5R)</option>
            <option value="otro">Otro sistema / Genérico</option>
          </select>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleCerrar}
            disabled={subiendo}
            className="rounded-xl border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-ink hover:border-accent"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={subiendo}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
          >
            {subiendo && <Loader2 className="h-4 w-4 animate-spin" />}
            {subiendo ? 'Subiendo PDF...' : 'Subir manual'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
