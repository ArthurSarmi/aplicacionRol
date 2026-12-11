import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Flame, Loader2, Swords } from 'lucide-react';
import Modal from '../ui/Modal';
import { useCampaign } from '../../context/CampaignContext';

export default function CreateCampaignModal({ abierto, onClose }) {
  const { crearCampana } = useCampaign();
  const navigate = useNavigate();

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [sistemaJuego, setSistemaJuego] = useState('dnd5e');
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);

  const resetear = () => {
    setTitulo('');
    setDescripcion('');
    setSistemaJuego('dnd5e');
    setError('');
  };

  const handleCerrar = () => {
    if (creando) return;
    resetear();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (titulo.trim().length < 3) {
      setError('Escribe un título de al menos 3 caracteres para tu campaña.');
      return;
    }

    setCreando(true);
    const res = await crearCampana({ titulo, descripcion, sistemaJuego });
    setCreando(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    resetear();
    onClose();
    navigate(`/campana/${res.campana.id}`);
  };

  return (
    <Modal
      abierto={abierto}
      onClose={handleCerrar}
      titulo="Nueva campaña"
      subtitulo="Se te asignará automáticamente el rol de Director de Juego y un código de invitación único."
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
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Sistema de juego *
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSistemaJuego('dnd5e')}
              className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors ${
                sistemaJuego === 'dnd5e'
                  ? 'border-accent bg-accent/15 text-ink'
                  : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <Swords className="h-4 w-4 text-accent" />
                D&amp;D 5e
              </div>
              <span className="text-[11px] leading-snug text-ink-muted">
                Fantasía clásica, clases, conjuros y CA.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSistemaJuego('l5r')}
              className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors ${
                sistemaJuego === 'l5r'
                  ? 'border-accent bg-accent/15 text-ink'
                  : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <Flame className="h-4 w-4 text-accent" />
                L5R (5 Anillos)
              </div>
              <span className="text-[11px] leading-snug text-ink-muted">
                Rokugán, 5 Anillos, clanes, honor y duelos.
              </span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="camp-titulo"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Título de la campaña *
          </label>
          <input
            id="camp-titulo"
            type="text"
            required
            maxLength={80}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder={
              sistemaJuego === 'dnd5e'
                ? 'Ej: La Maldición de Strahd'
                : 'Ej: Invierno en la Corte de Kyuden Bayushi'
            }
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="camp-desc"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Sinopsis / Ambientación
          </label>
          <textarea
            id="camp-desc"
            rows={3}
            maxLength={350}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Breve introducción para tus jugadores..."
            className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleCerrar}
            disabled={creando}
            className="rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {creando && <Loader2 className="h-4 w-4 animate-spin" />}
            {creando ? 'Creando...' : 'Crear campaña'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
