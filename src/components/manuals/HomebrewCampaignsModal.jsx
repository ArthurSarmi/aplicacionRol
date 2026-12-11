import { useState } from 'react';
import { AlertCircle, Check, Crown, Loader2 } from 'lucide-react';
import Modal from '../ui/Modal';
import { useCampaign } from '../../context/CampaignContext';
import { useManuals } from '../../context/ManualsContext';

export default function HomebrewCampaignsModal({ entrada, onClose }) {
  const { misCampanas } = useCampaign();
  const { vinculosHomebrew, alternarHomebrewEnCampana } = useManuals();

  const [procesandoId, setProcesandoId] = useState(null);
  const [error, setError] = useState('');

  const campanasComoMaster = misCampanas.filter((c) => c.miRol === 'master');

  const handleToggle = async (campanaId) => {
    if (!entrada) return;
    setError('');
    setProcesandoId(campanaId);
    const res = await alternarHomebrewEnCampana(entrada.id, campanaId);
    setProcesandoId(null);
    if (!res.ok) {
      setError(res.error || 'No se pudo actualizar el vínculo.');
    }
  };

  return (
    <Modal
      abierto={Boolean(entrada)}
      onClose={onClose}
      titulo="Importar Homebrew en campañas"
      subtitulo={
        entrada
          ? `Selecciona en qué campañas (donde eres Máster) estará disponible "${entrada.titulo}".`
          : ''
      }
    >
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {campanasComoMaster.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-ink-muted">
          Aún no diriges ninguna campaña propia. Crea una campaña en el panel
          para poder importar tus reglas Homebrew en ella.
        </p>
      ) : (
        <ul className="space-y-2">
          {campanasComoMaster.map((campana) => {
            const vinculado = Boolean(
              entrada &&
                vinculosHomebrew.some(
                  (v) =>
                    v.entrada_id === entrada.id && v.campana_id === campana.id
                )
            );
            const cargando = procesandoId === campana.id;

            return (
              <li
                key={campana.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {campana.titulo}
                  </p>
                  <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <Crown className="h-3 w-3 text-accent" />
                    {campana.sistema_juego === 'dnd5e' ? 'D&D 5e' : 'L5R'}
                    {entrada && campana.sistema_juego !== entrada.sistema_juego && (
                      <span className="text-accent">· Otro sistema</span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={cargando}
                  onClick={() => handleToggle(campana.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    vinculado
                      ? 'bg-accent text-accent-contrast hover:bg-accent-hover'
                      : 'border border-border bg-surface text-ink hover:border-accent'
                  }`}
                >
                  {cargando ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : vinculado ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Importado
                    </>
                  ) : (
                    'Importar'
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
        >
          Listo
        </button>
      </div>
    </Modal>
  );
}
