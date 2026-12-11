import { useState } from 'react';
import { ArrowUpCircle, Check, Sparkles } from 'lucide-react';
import Modal from '../ui/Modal';
import {
  ANILLOS_L5R_META,
  calcularCostePxAnillo,
  calcularCostePxHabilidad,
  calcularModificadorDnd,
} from '../../lib/characterStats';

export default function LevelUpModal({
  abierto,
  onClose,
  personaje,
  entradasManual = [],
  onAplicarProgresion,
}) {
  const sistema = personaje?.sistema_juego || 'dnd5e';
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};
  const habilidades = personaje?.habilidades_json || [];

  const [nuevoPoderId, setNuevoPoderId] = useState('');
  const [incrementoPv, setIncrementoPv] = useState(() => {
    const dado = Number(
      String(atributos.dado_golpe || 'd10').replace('d', '') || 8
    );
    const media = Math.floor(dado / 2) + 1;
    return Math.max(1, media + calcularModificadorDnd(atributos.CON ?? 10));
  });

  if (!personaje) return null;

  const poderesDisponibles = entradasManual.filter(
    (e) =>
      e.sistema_juego === sistema &&
      (sistema === 'dnd5e' ? e.categoria === 'conjuro' : e.categoria === 'tecnica') &&
      !habilidades.some((h) => h.entrada_id === e.id)
  );

  // Progresión D&D 5e: subir nivel
  const handleSubirNivelDnd = () => {
    const nuevoNivel = Number(personaje.nivel_o_rango || 1) + 1;
    const nuevoPvMax = Number(recursos.pv_max || 10) + Number(incrementoPv || 1);
    const nuevoPvActual =
      Number(recursos.pv_actual || 10) + Number(incrementoPv || 1);

    const nuevasHabilidades = [...habilidades];
    if (nuevoPoderId) {
      const encontrado = poderesDisponibles.find((p) => p.id === nuevoPoderId);
      if (encontrado) {
        nuevasHabilidades.push({
          entrada_id: encontrado.id,
          titulo: encontrado.titulo,
          categoria: encontrado.categoria,
        });
      }
    }

    onAplicarProgresion({
      nivel_o_rango: nuevoNivel,
      recursos_json: {
        ...recursos,
        pv_max: nuevoPvMax,
        pv_actual: nuevoPvActual,
        espacios_conjuro_max: Number(recursos.espacios_conjuro_max || 2) + 1,
        espacios_conjuro_actual:
          Number(recursos.espacios_conjuro_actual || 2) + 1,
      },
      habilidades_json: nuevasHabilidades,
    });
    setNuevoPoderId('');
    onClose();
  };

  // Progresión L5R: invertir PX
  const pxDisponibles = Number(atributos.px_disponibles ?? 0);
  const anillos = atributos.anillos || {
    tierra: 2,
    agua: 2,
    fuego: 2,
    aire: 2,
    vacio: 2,
  };
  const habilidadesRango = atributos.habilidades_rango || {};

  const gastarPxEnAnillo = (anilloId) => {
    const actual = Number(anillos[anilloId] ?? 1);
    const coste = calcularCostePxAnillo(actual);
    if (pxDisponibles < coste || actual >= 5) return;

    const nuevosAnillos = { ...anillos, [anilloId]: actual + 1 };
    onAplicarProgresion({
      atributos_json: {
        ...atributos,
        anillos: nuevosAnillos,
        px_disponibles: pxDisponibles - coste,
      },
      recursos_json: {
        ...recursos,
        aguante_max: (nuevosAnillos.tierra + nuevosAnillos.fuego) * 2,
        compostura_max: (nuevosAnillos.tierra + nuevosAnillos.agua) * 2,
        puntos_vacio_max: nuevosAnillos.vacio,
      },
    });
  };

  const gastarPxEnHabilidad = (nombreHab) => {
    const actual = Number(habilidadesRango[nombreHab] ?? 0);
    const coste = calcularCostePxHabilidad(actual);
    if (pxDisponibles < coste || actual >= 5) return;

    onAplicarProgresion({
      atributos_json: {
        ...atributos,
        px_disponibles: pxDisponibles - coste,
        habilidades_rango: {
          ...habilidadesRango,
          [nombreHab]: actual + 1,
        },
      },
    });
  };

  const sumarPx = (cantidad) => {
    onAplicarProgresion({
      atributos_json: {
        ...atributos,
        px_disponibles: Math.max(0, pxDisponibles + cantidad),
      },
    });
  };

  return (
    <Modal
      abierto={abierto}
      onClose={onClose}
      titulo={
        sistema === 'dnd5e'
          ? `Subir a Nivel ${Number(personaje.nivel_o_rango || 1) + 1}`
          : 'Asistente de Inversión de PX (L5R)'
      }
      subtitulo={
        sistema === 'dnd5e'
          ? 'Incrementa tus Puntos de Golpe máximos y aprende nuevos conjuros.'
          : 'Invierte Puntos de Experiencia con cálculo automático de coste por rango.'
      }
    >
      {sistema === 'dnd5e' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface-elevated p-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Incremento de Puntos de Golpe (Dado {atributos.dado_golpe || 'd10'} + mod. CON)
            </label>
            <input
              type="number"
              min={1}
              max={25}
              value={incrementoPv}
              onChange={(e) => setIncrementoPv(Number(e.target.value))}
              className="w-28 rounded-xl border border-border bg-surface px-3 py-2 font-display text-lg font-bold text-accent focus:border-accent focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-ink-muted">
              PV máximos pasarán de <strong>{recursos.pv_max ?? 10}</strong> a{' '}
              <strong className="text-accent">
                {Number(recursos.pv_max ?? 10) + Number(incrementoPv || 0)}
              </strong>
              .
            </p>
          </div>

          {poderesDisponibles.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Aprender nuevo conjuro del manual (opcional)
              </label>
              <select
                value={nuevoPoderId}
                onChange={(e) => setNuevoPoderId(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="">— Ninguno por ahora —</option>
                {poderesDisponibles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.titulo}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubirNivelDnd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              <ArrowUpCircle className="h-4 w-4" />
              Confirmar subida de nivel
            </button>
          </div>
        </div>
      ) : (
        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          <div className="flex items-center justify-between rounded-xl border border-accent/40 bg-surface-elevated p-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Experiencia disponible
              </p>
              <p className="font-display text-2xl font-bold text-accent">
                {pxDisponibles} PX
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => sumarPx(3)}
                className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                +3 PX
              </button>
              <button
                type="button"
                onClick={() => sumarPx(6)}
                className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                +6 PX
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Subir Anillo Elemental (Coste = nuevo rango × 3 PX)
            </p>
            <div className="space-y-1.5">
              {ANILLOS_L5R_META.map((anillo) => {
                const actual = Number(anillos[anillo.id] ?? 2);
                const coste = calcularCostePxAnillo(actual);
                const puede = pxDisponibles >= coste && actual < 5;

                return (
                  <div
                    key={anillo.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3.5 py-2"
                  >
                    <div>
                      <span className="text-sm font-bold text-ink">
                        {anillo.nombre}
                      </span>
                      <span className="ml-2 text-xs text-ink-muted">
                        Rango {actual} → {Math.min(5, actual + 1)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!puede}
                      onClick={() => gastarPxEnAnillo(anillo.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-40"
                    >
                      <Sparkles className="h-3 w-3" />
                      {actual >= 5 ? 'Máx.' : `${coste} PX`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {Object.keys(habilidadesRango).length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Subir Habilidad (Coste = nuevo rango × 2 PX)
              </p>
              <div className="space-y-1.5">
                {Object.entries(habilidadesRango).map(([hab, rango]) => {
                  const coste = calcularCostePxHabilidad(rango);
                  const puede = pxDisponibles >= coste && rango < 5;
                  return (
                    <div
                      key={hab}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3.5 py-2"
                    >
                      <div>
                        <span className="text-xs font-semibold text-ink">
                          {hab}
                        </span>
                        <span className="ml-2 text-[11px] text-ink-muted">
                          Rango {rango} → {Math.min(5, rango + 1)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!puede}
                        onClick={() => gastarPxEnHabilidad(hab)}
                        className="rounded-lg bg-accent px-3 py-1 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-40"
                      >
                        {rango >= 5 ? 'Máx.' : `${coste} PX`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast"
            >
              <Check className="h-4 w-4" />
              Terminar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
