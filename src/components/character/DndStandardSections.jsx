import { Heart, Shield, Sparkles, Skull, Dices } from 'lucide-react';
import {
  ATRIBUTOS_DND,
  ESTADOS_DND_COMUNES,
  formatearModificador,
} from '../../lib/characterStats';

const NIVELES_CONJURO = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function DndStandardSections({
  personaje,
  stats,
  puedeEditar,
  edicionLibre,
  onActualizar,
  onAjustarRecurso,
  onTirarFormula,
}) {
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};
  const personalidad = atributos.personalidad || {};
  const espaciosPorNivel = recursos.espacios_conjuro || {};

  const toggleSalvacion = (atrId) => {
    if (!edicionLibre || !puedeEditar) return;
    const prev = atributos.salvaciones || {};
    onActualizar({
      atributos_json: {
        ...atributos,
        salvaciones: { ...prev, [atrId]: !prev[atrId] },
      },
    });
  };

  const ciclarCompetenciaHabilidad = (habId) => {
    if (!edicionLibre || !puedeEditar) return;
    const prev = atributos.habilidades_competencias || {};
    const actual = prev[habId] || 'ninguna';
    const siguiente =
      actual === 'ninguna'
        ? 'competente'
        : actual === 'competente'
          ? 'pericia'
          : 'ninguna';
    onActualizar({
      atributos_json: {
        ...atributos,
        habilidades_competencias: { ...prev, [habId]: siguiente },
      },
    });
  };

  const toggleEstado = (estado) => {
    if (!puedeEditar) return;
    const lista = Array.isArray(recursos.estados) ? recursos.estados : [];
    const nueva = lista.includes(estado)
      ? lista.filter((e) => e !== estado)
      : [...lista, estado];
    onActualizar({
      recursos_json: { ...recursos, estados: nueva },
    });
  };

  const ajustarMuerte = (campo, valor) => {
    if (!puedeEditar) return;
    const actual = Number(recursos[campo] || 0);
    const nuevo = actual === valor ? valor - 1 : valor;
    onActualizar({
      recursos_json: { ...recursos, [campo]: Math.max(0, Math.min(3, nuevo)) },
    });
  };

  const ajustarEspacioNivel = (nivel, campo, delta) => {
    if (!puedeEditar) return;
    const actual = espaciosPorNivel[nivel] || { actual: 0, max: 0 };
    const max =
      campo === 'max'
        ? Math.max(0, Math.min(6, Number(actual.max || 0) + delta))
        : Number(actual.max || 0);
    const act =
      campo === 'actual'
        ? Math.max(0, Math.min(max, Number(actual.actual || 0) + delta))
        : Math.min(max, Number(actual.actual || 0));

    onActualizar({
      recursos_json: {
        ...recursos,
        espacios_conjuro: {
          ...espaciosPorNivel,
          [nivel]: { actual: act, max },
        },
      },
    });
  };

  const actualizarAtributoTexto = (campo, valor) => {
    onActualizar({
      atributos_json: { ...atributos, [campo]: valor },
    });
  };

  const actualizarPersonalidad = (campo, valor) => {
    onActualizar({
      atributos_json: {
        ...atributos,
        personalidad: { ...personalidad, [campo]: valor },
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Identidad, Trasfondo, Inspiración y Percepción Pasiva */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Trasfondo
            </p>
            {edicionLibre ? (
              <input
                type="text"
                value={atributos.trasfondo || ''}
                onChange={(e) => actualizarAtributoTexto('trasfondo', e.target.value)}
                placeholder="Ej. Soldado, Sabio..."
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
              />
            ) : (
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {atributos.trasfondo || '—'}
              </p>
            )}
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Alineamiento
            </p>
            {edicionLibre ? (
              <input
                type="text"
                value={atributos.alineamiento || ''}
                onChange={(e) => actualizarAtributoTexto('alineamiento', e.target.value)}
                placeholder="Ej. Legal Bueno"
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
              />
            ) : (
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {atributos.alineamiento || 'Neutral'}
              </p>
            )}
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Experiencia (PX)
            </p>
            {edicionLibre ? (
              <input
                type="number"
                min={0}
                value={atributos.experiencia ?? 0}
                onChange={(e) =>
                  actualizarAtributoTexto('experiencia', Number(e.target.value || 0))
                }
                className="mt-1 w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
              />
            ) : (
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {atributos.experiencia ?? 0} PX
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3 py-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Percepción Pasiva
              </p>
              <p className="font-display text-lg font-bold text-ink">
                {stats.percepcionPasiva}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!puedeEditar}
            onClick={() =>
              onActualizar({
                recursos_json: {
                  ...recursos,
                  inspiracion: !stats.inspiracion,
                },
              })
            }
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
              stats.inspiracion
                ? 'border-accent bg-accent/15 text-accent'
                : 'border-border bg-surface-elevated text-ink-muted hover:border-accent'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Inspiración: {stats.inspiracion ? 'SÍ' : 'No'}
          </button>
        </div>
      </section>

      {/* Salvaciones, Salud Detallada y Habilidades (18 estándar) */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Columna izquierda: Salvaciones + Dados de Golpe + Muerte + Estados */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">Tiradas de Salvación</h3>
              {edicionLibre && (
                <span className="text-[10px] text-accent">Pulsa para marcar competencia</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ATRIBUTOS_DND.map((atr) => {
                const salv = stats.salvaciones[atr.id];
                return (
                  <div
                    key={atr.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSalvacion(atr.id)}
                      className={`flex items-center gap-2 text-xs font-semibold ${
                        edicionLibre ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span
                        className={`h-3 w-3 rounded-full border ${
                          salv.competente
                            ? 'border-accent bg-accent'
                            : 'border-ink-muted'
                        }`}
                      />
                      <span className="text-ink">{atr.nombre}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onTirarFormula(
                          `Salvación ${atr.nombre}`,
                          `1d20${formatearModificador(salv.bono)}`
                        )
                      }
                      className="font-mono text-xs font-bold text-accent hover:underline"
                    >
                      {formatearModificador(salv.bono)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* PV Temporales, Dados de Golpe y Salvaciones contra Muerte */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-surface-elevated p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  PV Temporales
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-display text-xl font-bold text-accent">
                    {stats.pvTemporal}
                  </span>
                  {puedeEditar && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onAjustarRecurso('pv_temporal', -1, 0, 200)}
                        className="h-7 w-7 rounded border border-border bg-surface text-xs font-bold"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => onAjustarRecurso('pv_temporal', 1, 0, 200)}
                        className="h-7 w-7 rounded border border-border bg-surface text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-elevated p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  Dados de Golpe ({stats.dadosGolpeTipo})
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-display text-xl font-bold text-ink">
                    {stats.dadosGolpeActual}/{stats.dadosGolpeMax}
                  </span>
                  {puedeEditar && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onAjustarRecurso('dados_golpe_actual', -1, 0, stats.dadosGolpeMax)
                        }
                        className="h-7 w-7 rounded border border-border bg-surface text-xs font-bold"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAjustarRecurso('dados_golpe_actual', 1, 0, stats.dadosGolpeMax)
                        }
                        className="h-7 w-7 rounded border border-border bg-surface text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Salvaciones contra Muerte */}
            <div className="rounded-xl border border-border bg-surface-elevated p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                <Skull className="h-3.5 w-3.5 text-danger" />
                Salvaciones contra Muerte
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-success">Éxitos</span>
                  {[1, 2, 3].map((n) => (
                    <button
                      key={`ex-${n}`}
                      type="button"
                      disabled={!puedeEditar}
                      onClick={() => ajustarMuerte('muerte_exitos', n)}
                      className={`h-5 w-5 rounded-full border ${
                        stats.muerteExitos >= n
                          ? 'border-success bg-success text-white'
                          : 'border-border bg-surface'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-danger">Fallos</span>
                  {[1, 2, 3].map((n) => (
                    <button
                      key={`fa-${n}`}
                      type="button"
                      disabled={!puedeEditar}
                      onClick={() => ajustarMuerte('muerte_fallos', n)}
                      className={`h-5 w-5 rounded-full border ${
                        stats.muerteFallos >= n
                          ? 'border-danger bg-danger text-white'
                          : 'border-border bg-surface'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Estados / Condiciones */}
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Estados / Condiciones activas
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ESTADOS_DND_COMUNES.map((est) => {
                  const activo = stats.estados.includes(est);
                  if (!activo && !puedeEditar) return null;
                  return (
                    <button
                      key={est}
                      type="button"
                      disabled={!puedeEditar}
                      onClick={() => toggleEstado(est)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                        activo
                          ? 'border-danger bg-danger/15 text-danger'
                          : 'border-border bg-surface-elevated text-ink-muted hover:border-accent'
                      }`}
                    >
                      {est}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha: Las 18 Habilidades de D&D 5e */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">
                Habilidades Estándar (18)
              </h3>
              <p className="text-[11px] text-ink-muted">
                {edicionLibre
                  ? 'Pulsa el círculo para alternar: Sin competencia → Competente → Pericia (×2).'
                  : 'Pulsa cualquier bonificador para lanzar 1d20 + habilidad.'}
              </p>
            </div>
          </div>

          <div className="grid gap-1.5 sm:grid-cols-2">
            {stats.habilidades.map((hab) => (
              <div
                key={hab.id}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => ciclarCompetenciaHabilidad(hab.id)}
                  className={`flex items-center gap-2 text-left ${
                    edicionLibre ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span
                    title={hab.nivelCompetencia}
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[9px] font-bold ${
                      hab.nivelCompetencia === 'pericia'
                        ? 'border-accent bg-accent text-accent-contrast'
                        : hab.nivelCompetencia === 'competente'
                          ? 'border-accent bg-accent/40 text-ink'
                          : 'border-ink-muted'
                    }`}
                  >
                    {hab.nivelCompetencia === 'pericia' ? '2' : ''}
                  </span>
                  <span className="font-medium text-ink">{hab.nombre}</span>
                  <span className="text-[10px] text-ink-muted">({hab.atributo})</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onTirarFormula(
                      `Habilidad · ${hab.nombre}`,
                      `1d20${formatearModificador(hab.bono)}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono font-bold text-accent hover:bg-accent/10"
                >
                  <Dices className="h-3 w-3" />
                  {formatearModificador(hab.bono)}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Aptitud Mágica y Espacios de Conjuro por Nivel (1º–9º) */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-ink">
              Aptitud Mágica y Espacios de Conjuro
            </h3>
            <p className="text-xs text-ink-muted">
              CD de Salvación: <strong className="text-accent">{stats.cdConjuros}</strong> ·
              Ataque con Conjuros:{' '}
              <strong className="text-accent">
                {formatearModificador(stats.bonoAtaqueConjuros)}
              </strong>
            </p>
          </div>
          {edicionLibre && (
            <select
              value={stats.aptitudMagica}
              onChange={(e) => actualizarAtributoTexto('aptitud_magica', e.target.value)}
              className="rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-ink"
            >
              <option value="INT">Aptitud: Inteligencia (INT)</option>
              <option value="SAB">Aptitud: Sabiduría (SAB)</option>
              <option value="CAR">Aptitud: Carisma (CAR)</option>
            </select>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
          {NIVELES_CONJURO.map((niv) => {
            const slot = espaciosPorNivel[niv] || { actual: 0, max: 0 };
            return (
              <div
                key={niv}
                className="rounded-xl border border-border bg-surface-elevated p-2.5 text-center"
              >
                <p className="text-[10px] font-bold uppercase text-ink-muted">
                  Nivel {niv}
                </p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">
                  {slot.actual}
                  <span className="text-xs font-normal text-ink-muted">/{slot.max}</span>
                </p>
                {puedeEditar && (
                  <div className="mt-1.5 flex justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => ajustarEspacioNivel(niv, 'actual', -1)}
                      className="h-6 w-6 rounded border border-border bg-surface text-xs font-bold"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => ajustarEspacioNivel(niv, 'actual', 1)}
                      className="h-6 w-6 rounded border border-border bg-surface text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                )}
                {edicionLibre && (
                  <div className="mt-1 flex justify-center gap-1 text-[10px] text-ink-muted">
                    <button
                      type="button"
                      onClick={() => ajustarEspacioNivel(niv, 'max', -1)}
                      className="hover:text-danger"
                    >
                      Máx-
                    </button>
                    <button
                      type="button"
                      onClick={() => ajustarEspacioNivel(niv, 'max', 1)}
                      className="hover:text-accent"
                    >
                      Máx+
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Competencias, Idiomas y Personalidad */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <h3 className="mb-2 text-sm font-bold text-ink">
            Competencias e Idiomas
          </h3>
          {edicionLibre ? (
            <textarea
              rows={4}
              value={atributos.competencias_idiomas || ''}
              onChange={(e) =>
                actualizarAtributoTexto('competencias_idiomas', e.target.value)
              }
              placeholder="Armaduras, armas, herramientas e idiomas..."
              className="w-full rounded-xl border border-border bg-surface-elevated p-3 text-xs text-ink"
            />
          ) : (
            <p className="whitespace-pre-line text-xs text-ink-muted">
              {atributos.competencias_idiomas || 'Sin competencias detalladas.'}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-2.5">
          <h3 className="text-sm font-bold text-ink">
            Rasgos de Personalidad, Ideales, Vínculos y Defectos
          </h3>
          {[
            ['rasgos', 'Rasgos de personalidad'],
            ['ideales', 'Ideales'],
            ['vinculos', 'Vínculos'],
            ['defectos', 'Defectos'],
          ].map(([campo, etiqueta]) => (
            <div key={campo}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                {etiqueta}
              </p>
              {edicionLibre ? (
                <input
                  type="text"
                  value={personalidad[campo] || ''}
                  onChange={(e) => actualizarPersonalidad(campo, e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-xs text-ink"
                />
              ) : (
                <p className="text-xs text-ink">{personalidad[campo] || '—'}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
