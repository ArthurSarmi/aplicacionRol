import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Save } from 'lucide-react';
import Modal from '../ui/Modal';
import { useCampaign } from '../../context/CampaignContext';

export default function EditCampaignModal({ abierto, onClose, campana }) {
  const { actualizarCampana } = useCampaign();

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!campana) return;
    setTitulo(campana.titulo || '');
    setDescripcion(campana.descripcion || '');
    setError('');
  }, [campana, abierto]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);
    const res = await actualizarCampana(campana.id, { titulo, descripcion });
    setGuardando(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onClose();
  };

  return (
    <Modal
      abierto={abierto}
      onClose={() => !guardando && onClose()}
      titulo="Editar campaña"
      subtitulo="Actualiza el título o la sinopsis visible para los participantes."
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
          <label
            htmlFor="edit-camp-titulo"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Título *
          </label>
          <input
            id="edit-camp-titulo"
            type="text"
            required
            maxLength={80}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="edit-camp-desc"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Sinopsis
          </label>
          <textarea
            id="edit-camp-desc"
            rows={4}
            maxLength={350}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {guardando ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
