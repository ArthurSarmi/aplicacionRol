import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Shield, Sparkles, User } from 'lucide-react';

/**
 * Tarjeta visual de acceso rápido a un personaje desde el Dashboard.
 * Muestra el retrato/avatar del personaje, su sistema, campaña y estado vital.
 */
export default function MyCharacterCard({ personaje }) {
  const esDnd = personaje.sistema_juego === 'dnd5e';
  const atr = personaje.atributos_json || {};
  const rec = personaje.recursos_json || {};

  const subtitulo = esDnd
    ? [atr.raza, atr.clase].filter(Boolean).join(' · ') || 'Aventurero'
    : [atr.clan, atr.escuela].filter(Boolean).join(' · ') || 'Samurái';

  const etiquetaNivel = esDnd
    ? `Niv. ${personaje.nivel_o_rango || 1}`
    : `Rango ${personaje.nivel_o_rango || 1}`;

  const nombreCampana = personaje.campanas?.titulo || 'Campaña';

  const pvActual = esDnd
    ? rec.pv_actual ?? rec.pv_max ?? '—'
    : rec.aguante_max != null
      ? `${Math.max(0, (rec.aguante_max || 0) - (rec.heridas_actuales || 0))}`
      : '—';
  const pvMax = esDnd ? rec.pv_max ?? '—' : rec.aguante_max ?? '—';

  return (
    <Link
      to={`/personaje/${personaje.id}`}
      className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-accent"
    >
      {/* Avatar / Retrato visual del personaje */}
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-sm">
        {personaje.avatar_url ? (
          <img
            src={personaje.avatar_url}
            alt={`Retrato de ${personaje.nombre}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-accent/15 to-secondary/15 text-accent">
            <User className="h-8 w-8 opacity-80" />
          </div>
        )}
        <span
          className={`absolute bottom-1 right-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow ${
            esDnd
              ? 'bg-amber-950/90 text-amber-200 border border-amber-500/40'
              : 'bg-teal-950/90 text-teal-200 border border-teal-500/40'
          }`}
        >
          {esDnd ? 'D&D' : 'L5R'}
        </span>
      </div>

      {/* Datos del personaje */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-display text-base font-bold text-ink group-hover:text-accent">
            {personaje.nombre}
          </h3>
          <span className="shrink-0 rounded-full border border-border bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-accent">
            {etiquetaNivel}
          </span>
        </div>

        <p className="truncate text-xs font-medium text-ink-muted">{subtitulo}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1 truncate">
            {esDnd ? (
              <Shield className="h-3 w-3 shrink-0 text-accent" />
            ) : (
              <Sparkles className="h-3 w-3 shrink-0 text-secondary" />
            )}
            <span className="truncate">{nombreCampana}</span>
          </span>

          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Heart className="h-3 w-3 text-danger" />
            {pvActual}/{pvMax}
          </span>
        </div>
      </div>

      <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  );
}
