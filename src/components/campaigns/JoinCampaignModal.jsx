import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import Modal from '../ui/Modal';
import { useCampaign } from '../../context/CampaignContext';

export default function JoinCampaignModal({ abierto, onClose }) {
  const { unirsePorCodigo } = useCampaign();
  const navigate = useNavigate();

  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [uniendo, setUniendo] = useState(false);

  const handleCerrar = () => {
    if (uniendo) return;
    setCodigo('');
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!codigo.trim()) {
      setError('Introduce el código que te ha compartido tu Director de Juego.');
      return;
    }

    setUniendo(true);
    const res = await unirsePorCodigo(codigo);
    setUniendo(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setCodigo('');
    onClose();
    navigate(`/campana/${res.campana_id}`);
  };

  return (
    <Modal
      abierto={abierto}
      onClose={handleCerrar}
      titulo="Unirse a una campaña"
      subtitulo="Introduce el código de invitación para entrar como Jugador."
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
            htmlFor="join-code"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Código de invitación
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="join-code"
              type="text"
              required
              autoFocus
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              placeholder="Ej: DND-4K9M2"
              className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-10 pr-4 font-mono text-sm font-semibold uppercase tracking-widest text-ink placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            Tu rol en esta campaña será <strong>Jugador</strong>. Puedes ser
            Máster en otras campañas simultáneamente.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleCerrar}
            disabled={uniendo}
            className="rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={uniendo}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast shadow-card transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {uniendo && <Loader2 className="h-4 w-4 animate-spin" />}
            {uniendo ? 'Comprobando...' : 'Unirme a la mesa'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
