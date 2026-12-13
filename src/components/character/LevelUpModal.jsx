import { useState } from 'react';
import { ArrowUpCircle, Check, Sparkles } from 'lucide-react';
import Modal from '../ui/Modal';
import {
  RASGOS_L5A_LISTA,
  calcularCostePxHabilidad4e,
  calcularCostePxRasgo4e,
  calcularCostePxVacio4e,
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
  const habilidades = Array.isArray(personaje?.habilidades_json)
    ? personaje.habilidades_json
    : [];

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
        dados_golpe_max: nuevoNivel,
        dados_golpe_actual: Number(recursos.dados_golpe_actual ?? nuevoNivel - 1) + 1,
        espacios_conjuro_max: Number(recursos.espacios_conjuro_max || 2) + 1,
        espacios_conjuro_actual:
          Number(recursos.espacios_conjuro_actual || 2) + 1,
      },
      habilidades_json: nuevasHabilidades,
    });
    setNuevoPoderId('');
    onClose();
  };

  // Progresión L5A 4ª Edición: invertir PX en Rasgos (x4), Vacío (x6) y Habilidades (x1)
  const pxDisponibles = Number(atributos.px_disponibles ?? 0);
  const anillosLegacy = atributos.anillos || {};
  const rasgosActuales = {
    resistencia: Number(atributos.rasgos?.resistencia ?? anillosLegacy.tierra ?? 2),
    voluntad: Number(atributos.rasgos?.voluntad ?? anillosLegacy.tierra ?? 2),
    fuerza: Number(atributos.rasgos?.fuerza ?? anillosLegacy.agua ?? 2),
    percepcion: Number(atributos.rasgos?.percepcion ?? anillosLegacy.agua ?? 2),
    agilidad: Number(atributos.rasgos?.agilidad ?? anillosLegacy.fuego ?? 2),
    inteligencia: Number(atributos.rasgos?.inteligencia ?? anillosLegacy.fuego ?? 2),
    reflejos: Number(atributos.rasgos?.reflejos ?? anillosLegacy.aire ?? 2),
    consciencia: Number(atributos.rasgos?.consciencia ?? anillosLegacy.aire ?? 2),
    vacio: Number(atributos.rasgos?.vacio ?? anillosLegacy.vacio ?? 2),
  };

  const habilidadesLista = Array.isArray(atributos.habilidades_lista)
    ? atributos.habilidades_lista
    : [];

  const gastarPxEnRasgo = (rasgoId) => {
    const actual = Number(rasgosActuales[rasgoId] ?? 2);
    const coste =
      rasgoId === 'vacio'
        ? calcularCostePxVacio4e(actual)
        : calcularCostePxRasgo4e(actual);
    if (pxDisponibles < coste || actual >= 6) return;

    const nuevosRasgos = { ...rasgosActuales, [rasgoId]: actual + 1 };
    const nuevosAnillos = {
      tierra: Math.min(nuevosRasgos.resistencia, nuevosRasgos.voluntad),
      agua: Math.min(nuevosRasgos.fuerza, nuevosRasgos.percepcion),
      fuego: Math.min(nuevosRasgos.agilidad, nuevosRasgos.inteligencia),
      aire: Math.min(nuevosRasgos.reflejos, nuevosRasgos.consciencia),
      vacio: nuevosRasgos.vacio,
    };

    onAplicarProgresion({
      atributos_json: {
        ...atributos,
        rasgos: nuevosRasgos,
        anillos: nuevosAnillos,
        px_disponibles: pxDisponibles - coste,
      },
      recursos_json: {
        ...recursos,
        puntos_vacio_max: nuevosAnillos.vacio,
      },
    });
  };

  const gastarPxEnHabilidad = (habId) => {
    const target = habilidadesLista.find((h) => h.id === habId);
    if (!target) return;
    const actual = Number(target.rango || 0);
    const coste = calcularCostePxHabilidad4e(actual);
    if (pxDisponibles < coste || actual >= 10) return;

    const nuevaLista = habilidadesLista.map((h) =>
      h.id === habId ? { ...h, rango: actual + 1 } : h
    );

    onAplicarProgresion({
      atributos_json: {
        ...atributos,
        px_disponibles: pxDisponibles - coste,
        habilidades_lista: nuevaLista,
      },
    });
  };

  const sumarPx = (cantidad) => {
    onAplicarProgresion({
      atributos_json: {
        ...atributos,
        px_disponibles: Math.max(0, pxDisponibles + cantidad),
        px_totales: Number(atributos.px_totales ?? 40) + cantidad,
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
          : 'Gasto de PX — L5A 4ª Edición'
      }
      subtitulo={
        sistema === 'dnd5e'
          ? 'Incrementa tus Puntos de Golpe máximos y aprende nuevos conjuros.'
          : 'Rasgos (nuevo rango × 4 PX), Vacío (× 6 PX) y Habilidades (nuevo rango PX).'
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
              Subir Rasgos (× 4 PX) y Vacío (× 6 PX)
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {RASGOS_L5A_LISTA.map((rasgo) => {
                const actual = Number(rasgosActuales[rasgo.id] ?? 2);
                const coste =
                  rasgo.id === 'vacio'
                    ? calcularCostePxVacio4e(actual)
                    : calcularCostePxRasgo4e(actual);
                const puede = pxDisponibles >= coste && actual < 6;

                return (
                  <div
                    key={rasgo.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3 py-2"
                  >
                    <div>
                      <span className="text-xs font-bold text-ink">
                        {rasgo.nombre}
                      </span>
                      <span className="ml-1.5 text-[11px] text-ink-muted">
                        {actual} → {Math.min(6, actual + 1)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!puede}
                      onClick={() => gastarPxEnRasgo(rasgo.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-40"
                    >
                      <Sparkles className="h-3 w-3" />
                      {actual >= 6 ? 'Máx.' : `${coste} PX`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {habilidadesLista.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Subir Habilidad (Coste = nuevo rango PX)
              </p>
              <div className="space-y-1.5">
                {habilidadesLista.map((hab) => {
                  const coste = calcularCostePxHabilidad4e(hab.rango);
                  const puede = pxDisponibles >= coste && hab.rango < 10;
                  return (
                    <div
                      key={hab.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3.5 py-2"
                    >
                      <div>
                        <span className="text-xs font-semibold text-ink">
                          {hab.nombre}
                        </span>
                        <span className="ml-2 text-[11px] text-ink-muted">
                          Rango {hab.rango} → {Math.min(10, hab.rango + 1)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!puede}
                        onClick={() => gastarPxEnHabilidad(hab.id)}
                        className="rounded-lg bg-accent px-3 py-1 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-40"
                      >
                        {hab.rango >= 10 ? 'Máx.' : `${coste} PX`}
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
