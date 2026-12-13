import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  Flame,
  Sparkles,
  Swords,
  User,
} from 'lucide-react';
import { obtenerInfoSistema } from '../../lib/campaignUtils';

export default function CampaignCard({ campana, esDemo = false, mostrarCodigo = true }) {
  const [copiado, setCopiado] = useState(false);
  const info = obtenerInfoSistema(campana.sistema_juego);
  const esMaster = campana.miRol === 'master';

  const handleCopiarCodigo = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(campana.codigo_invitacion);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sin permiso de portapapeles
    }
  };

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card transition-colors hover:border-accent/70">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-semibold text-ink">
            {campana.sistema_juego === 'dnd5e' ? (
              <Swords className="h-3.5 w-3.5 text-amber-500" />
            ) : (
              <Flame className="h-3.5 w-3.5 text-rose-500" />
            )}
            {info.nombreCorto}
          </span>

          {esDemo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-1 text-[11px] font-semibold text-secondary">
              <Sparkles className="h-3 w-3" />
              Demo interactiva
            </span>
          ) : esMaster ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent">
              <Crown className="h-3 w-3" />
              Director de Juego
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
              <User className="h-3 w-3" />
              Jugador
            </span>
          )}
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-ink transition-colors group-hover:text-accent">
          {campana.titulo}
        </h3>

        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
          {campana.descripcion ||
            'Sin sinopsis todavía. Entra en la campaña para empezar a prepararla.'}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
        {mostrarCodigo && esMaster && !esDemo ? (
          <button
            type="button"
            onClick={handleCopiarCodigo}
            title="Copiar código de invitación"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent"
          >
            {copiado ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" />
                <span className="font-sans text-success">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-ink-muted" />
                {campana.codigo_invitacion}
              </>
            )}
          </button>
        ) : (
          <span className="text-[11px] text-ink-muted">{info.ambientacion}</span>
        )}

        <Link
          to={`/campana/${campana.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
        >
          {esDemo ? 'Explorar' : 'Abrir mesa'}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
