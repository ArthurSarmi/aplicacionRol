import { useMemo, useState } from 'react';
import { Dices, Heart, Plus, Search, Star, Trash2 } from 'lucide-react';
import {
  ANILLOS_L5R_META,
  HABILIDADES_L5A_4E_CATALOGO,
  RASGOS_L5A_LISTA,
} from '../../lib/characterStats';

export default function L5a4eStandardSections({
  personaje,
  stats,
  puedeEditar,
  edicionLibre,
  onActualizar,
  onTirar4e,
}) {
  const atributos = personaje?.atributos_json || {};
  const recursos = personaje?.recursos_json || {};

  const [nuevaHabNombre, setNuevaHabNombre] = useState('');
  const [nuevaHabRasgo, setNuevaHabRasgo] = useState('agilidad');
  const [nuevaHabRango, setNuevaHabRango] = useState(1);
  const [nuevaHabEnfasis, setNuevaHabEnfasis] = useState('');
  const [nuevaHabEscuela, setNuevaHabEscuela] = useState(false);
  const [filtroCatHab, setFiltroCatHab] = useState('Todas');
  const [soloAprendidas, setSoloAprendidas] = useState(false);
  const [busquedaHab, setBusquedaHab] = useState('');

  const [nuevaVentNombre, setNuevaVentNombre] = useState('');
  const [nuevaVentTipo, setNuevaVentTipo] = useState('ventaja');
  const [nuevaVentCoste, setNuevaVentCoste] = useState(3);
  const [nuevaVentDesc, setNuevaVentDesc] = useState('');

  const ventajasDesventajas = Array.isArray(atributos.ventajas_desventajas)
    ? atributos.ventajas_desventajas
    : [];

  // Fusión del catálogo estándar de L5A 4ª Ed. con las habilidades guardadas del personaje
  const todasHabilidades = useMemo(() => {
    const guardadasPorClave = new Map();
    stats.habilidadesLista.forEach((h) => {
      guardadasPorClave.set(h.id, h);
      guardadasPorClave.set(h.nombre.toLowerCase(), h);
    });

    const combinadas = HABILIDADES_L5A_4E_CATALOGO.map((cat) => {
      const guardada =
        guardadasPorClave.get(cat.id) ||
        guardadasPorClave.get(cat.nombre.toLowerCase());
      return guardada
        ? { ...cat, ...guardada, categoria: cat.categoria }
        : { ...cat, rango: 0, es_escuela: false, enfasis: '' };
    });

    // Añadir habilidades personalizadas que no estén en el catálogo base
    stats.habilidadesLista.forEach((h) => {
      const yaEsta = combinadas.some(
        (c) => c.id === h.id || c.nombre.toLowerCase() === h.nombre.toLowerCase()
      );
      if (!yaEsta) {
        combinadas.push({ categoria: 'Personalizada', ...h });
      }
    });

    return combinadas;
  }, [stats.habilidadesLista]);

  const habilidadesFiltradas = useMemo(() => {
    const q = busquedaHab.trim().toLowerCase();
    return todasHabilidades.filter((h) => {
      if (soloAprendidas && Number(h.rango || 0) <= 0) return false;
      if (filtroCatHab !== 'Todas' && h.categoria !== filtroCatHab) return false;
      if (q && !h.nombre.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [todasHabilidades, soloAprendidas, filtroCatHab, busquedaHab]);

  const actualizarHabilidadCatalogo = (habBase, parche) => {
    const listaActual = [...stats.habilidadesLista];
    const idx = listaActual.findIndex(
      (h) =>
        h.id === habBase.id ||
        h.nombre.toLowerCase() === habBase.nombre.toLowerCase()
    );

    const actualizado = {
      id: habBase.id,
      nombre: habBase.nombre,
      rasgo: habBase.rasgo,
      rango: Number(habBase.rango || 0),
      es_escuela: Boolean(habBase.es_escuela),
      enfasis: habBase.enfasis || '',
      ...parche,
    };

    if (idx >= 0) {
      if (
        actualizado.rango <= 0 &&
        !actualizado.es_escuela &&
        !actualizado.enfasis
      ) {
        listaActual.splice(idx, 1);
      } else {
        listaActual[idx] = actualizado;
      }
    } else if (
      actualizado.rango > 0 ||
      actualizado.es_escuela ||
      actualizado.enfasis
    ) {
      listaActual.push(actualizado);
    }

    onActualizar({
      atributos_json: {
        ...atributos,
        habilidades_lista: listaActual,
      },
    });
  };

  const cambiarRasgo = (rasgoId, valor) => {
    const num = Math.max(1, Math.min(10, Number(valor) || 1));
    const nuevosRasgos = { ...stats.rasgos, [rasgoId]: num };
    const nuevosAnillos = {
      tierra: Math.min(nuevosRasgos.resistencia, nuevosRasgos.voluntad),
      agua: Math.min(nuevosRasgos.fuerza, nuevosRasgos.percepcion),
      fuego: Math.min(nuevosRasgos.agilidad, nuevosRasgos.inteligencia),
      aire: Math.min(nuevosRasgos.reflejos, nuevosRasgos.consciencia),
      vacio: nuevosRasgos.vacio,
    };
    onActualizar({
      atributos_json: {
        ...atributos,
        rasgos: nuevosRasgos,
        anillos: nuevosAnillos,
      },
    });
  };

  const cambiarDatoSocial = (campo, valor) => {
    onActualizar({
      atributos_json: { ...atributos, [campo]: valor },
    });
  };

  const ajustarHeridas = (delta) => {
    if (!puedeEditar) return;
    const nuevas = Math.max(0, Math.min(stats.heridasMax, stats.heridasActuales + delta));
    onActualizar({
      recursos_json: {
        ...recursos,
        heridas_actuales: nuevas,
        fatiga_actual: nuevas,
      },
    });
  };

  const ajustarVacio = (delta) => {
    if (!puedeEditar) return;
    const nuevo = Math.max(0, Math.min(stats.vacioMax, stats.vacioActual + delta));
    onActualizar({
      recursos_json: {
        ...recursos,
        vacio_actual: nuevo,
        puntos_vacio_actual: nuevo,
      },
    });
  };

  const agregarHabilidad = (e) => {
    e.preventDefault();
    if (!nuevaHabNombre.trim()) return;
    const nueva = {
      id: `hab-${Date.now()}`,
      nombre: nuevaHabNombre.trim(),
      rango: Math.max(1, Math.min(10, Number(nuevaHabRango) || 1)),
      rasgo: nuevaHabRasgo,
      es_escuela: nuevaHabEscuela,
      enfasis: nuevaHabEnfasis.trim(),
    };
    onActualizar({
      atributos_json: {
        ...atributos,
        habilidades_lista: [...stats.habilidadesLista, nueva],
      },
    });
    setNuevaHabNombre('');
    setNuevaHabEnfasis('');
    setNuevaHabRango(1);
    setNuevaHabEscuela(false);
  };

  const eliminarHabilidad = (habId) => {
    onActualizar({
      atributos_json: {
        ...atributos,
        habilidades_lista: stats.habilidadesLista.filter((h) => h.id !== habId),
      },
    });
  };

  const agregarVentaja = (e) => {
    e.preventDefault();
    if (!nuevaVentNombre.trim()) return;
    const nueva = {
      id: `vd-${Date.now()}`,
      nombre: nuevaVentNombre.trim(),
      tipo: nuevaVentTipo,
      coste_px: Number(nuevaVentCoste || 0),
      descripcion: nuevaVentDesc.trim(),
    };
    onActualizar({
      atributos_json: {
        ...atributos,
        ventajas_desventajas: [...ventajasDesventajas, nueva],
      },
    });
    setNuevaVentNombre('');
    setNuevaVentDesc('');
  };

  const eliminarVentaja = (id) => {
    onActualizar({
      atributos_json: {
        ...atributos,
        ventajas_desventajas: ventajasDesventajas.filter((v) => v.id !== id),
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Reconocimiento, Honor, Gloria, Estatus y Mancha */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
              Reconocimiento
            </p>
            <p className="font-display text-2xl font-bold text-ink">
              {stats.reconocimiento}
            </p>
            <p className="text-[10px] text-ink-muted">
              Rango {stats.rangoReconocimiento}
            </p>
          </div>

          {[
            ['honor', 'Honor'],
            ['gloria', 'Gloria'],
            ['estatus', 'Estatus'],
            ['mancha', 'Mancha'],
          ].map(([campo, etiqueta]) => (
            <div
              key={campo}
              className="rounded-xl border border-border bg-surface-elevated p-3 text-center"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                {etiqueta}
              </p>
              {edicionLibre ? (
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={stats[campo]}
                  onChange={(e) =>
                    cambiarDatoSocial(campo, Number(e.target.value || 0))
                  }
                  className="mt-1 w-20 rounded-lg border border-accent bg-surface py-0.5 text-center font-display text-lg font-bold text-ink"
                />
              ) : (
                <p className="mt-0.5 font-display text-2xl font-bold text-ink">
                  {Number(stats[campo]).toFixed(1)}
                </p>
              )}
            </div>
          ))}

          <div className="rounded-xl border border-border bg-surface-elevated p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Puntos de Vacío
            </p>
            <p className="mt-0.5 font-display text-2xl font-bold text-accent">
              {stats.vacioActual}
              <span className="text-sm font-normal text-ink-muted">
                /{stats.vacioMax}
              </span>
            </p>
            {puedeEditar && (
              <div className="mt-1 flex justify-center gap-1">
                <button
                  type="button"
                  onClick={() => ajustarVacio(-1)}
                  className="h-6 w-6 rounded border border-border bg-surface text-xs font-bold"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => ajustarVacio(1)}
                  className="h-6 w-6 rounded border border-border bg-surface text-xs font-bold"
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Los 5 Anillos y sus 8 Rasgos (Roll & Keep) */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Los 5 Anillos y Rasgos (4ª Edición)
            </h2>
            <p className="text-xs text-ink-muted">
              Cada Anillo equivale al menor de sus dos Rasgos. Pulsa cualquier Rasgo o Anillo para tirar{' '}
              <span className="font-mono font-semibold text-accent">XgG</span>.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ANILLOS_L5R_META.map((anillo) => {
            const valorAnillo = stats.anillos[anillo.id] ?? 2;
            return (
              <div
                key={anillo.id}
                className="rounded-2xl border border-border bg-surface-elevated p-4"
              >
                <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                  <div>
                    <p className="font-display text-base font-bold text-ink">
                      {anillo.nombre}
                    </p>
                    <p className="text-[10px] text-ink-muted">{anillo.enfoque}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onTirar4e(
                        `Anillo de ${anillo.nombre}`,
                        valorAnillo,
                        valorAnillo
                      )
                    }
                    title={`Tirar ${valorAnillo}g${valorAnillo}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/50 bg-accent/15 font-display text-xl font-bold text-accent hover:bg-accent hover:text-accent-contrast"
                  >
                    {valorAnillo}
                  </button>
                </div>

                {anillo.rasgos.length > 0 ? (
                  <div className="mt-3 space-y-2">
                    {anillo.rasgos.map((rasgo) => {
                      const val = stats.rasgos[rasgo.id] ?? 2;
                      return (
                        <div
                          key={rasgo.id}
                          className="flex items-center justify-between rounded-xl border border-border bg-surface px-2.5 py-1.5"
                        >
                          <span className="text-xs font-semibold text-ink">
                            {rasgo.nombre}
                          </span>
                          {edicionLibre ? (
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={val}
                              onChange={(e) =>
                                cambiarRasgo(rasgo.id, e.target.value)
                              }
                              className="w-12 rounded border border-accent bg-surface-elevated py-0.5 text-center font-mono text-xs font-bold text-ink"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onTirar4e(`Rasgo · ${rasgo.nombre}`, val, val)
                              }
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold text-accent hover:bg-accent/10"
                            >
                              {val}g{val}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-surface px-2.5 py-1.5">
                    <span className="text-xs font-semibold text-ink">
                      Rango de Vacío
                    </span>
                    {edicionLibre ? (
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={stats.rasgos.vacio}
                        onChange={(e) => cambiarRasgo('vacio', e.target.value)}
                        className="w-12 rounded border border-accent bg-surface-elevated py-0.5 text-center font-mono text-xs font-bold text-ink"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onTirar4e(
                            'Anillo de Vacío',
                            stats.rasgos.vacio,
                            stats.rasgos.vacio
                          )
                        }
                        className="font-mono text-xs font-bold text-accent hover:underline"
                      >
                        {stats.rasgos.vacio}g{stats.rasgos.vacio}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Niveles de Heridas (L5A 4ª Ed.) y Habilidades */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Tabla de Heridas */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                <Heart className="h-4 w-4 text-danger" />
                Niveles de Heridas
              </h3>
              <p className="text-[11px] text-ink-muted">
                Estado actual:{' '}
                <strong className="text-accent">
                  {stats.nivelHeridaActual.nombre}
                </strong>{' '}
                (Penalización +{stats.penalizacionHeridas}) · Curación{' '}
                {stats.ritmoCuracion}/día
              </p>
            </div>
            {puedeEditar && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => ajustarHeridas(-2)}
                  className="rounded-lg border border-border bg-surface-elevated px-2 py-1 text-xs font-bold hover:border-success"
                >
                  -2
                </button>
                <button
                  type="button"
                  onClick={() => ajustarHeridas(-1)}
                  className="rounded-lg border border-border bg-surface-elevated px-2 py-1 text-xs font-bold hover:border-success"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => ajustarHeridas(1)}
                  className="rounded-lg border border-border bg-surface-elevated px-2 py-1 text-xs font-bold hover:border-danger"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => ajustarHeridas(5)}
                  className="rounded-lg border border-border bg-surface-elevated px-2 py-1 text-xs font-bold hover:border-danger"
                >
                  +5
                </button>
              </div>
            )}
          </div>

          <div className="mb-3 flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs">
            <span className="font-semibold text-ink-muted">Heridas acumuladas</span>
            <span className="font-display text-lg font-bold text-ink">
              {stats.heridasActuales} / {stats.heridasMax}
            </span>
          </div>

          <div className="space-y-1">
            {stats.nivelesHerida.map((niv) => {
              const esActual = niv.nombre === stats.nivelHeridaActual.nombre;
              return (
                <div
                  key={niv.nombre}
                  className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs ${
                    esActual
                      ? 'border border-accent bg-accent/15 font-bold text-ink'
                      : 'bg-surface-elevated/60 text-ink-muted'
                  }`}
                >
                  <span>{niv.nombre}</span>
                  <div className="flex items-center gap-3 font-mono">
                    <span>
                      {niv.penalizacion >= 99 ? 'Fuera' : `+${niv.penalizacion}`}
                    </span>
                    <span className="w-10 text-right">{niv.umbralMax}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Habilidades de L5A 4ª Ed. (Catálogo completo interactivo) */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">
                Habilidades ({stats.habilidadesLista.filter((h) => h.rango > 0).length} aprendidas · {todasHabilidades.length} totales)
              </h3>
              <p className="text-[11px] text-ink-muted">
                Tirada automática: (Rango + Rasgo)g(Rasgo). {edicionLibre ? 'Usa - / + y ★ Escuela para configurar.' : 'Activa Edición libre para subir rangos o marcar escuela.'}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-border bg-surface-elevated p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setSoloAprendidas(false)}
                className={`rounded-lg px-2.5 py-1 ${
                  !soloAprendidas ? 'bg-accent text-accent-contrast' : 'text-ink-muted'
                }`}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => setSoloAprendidas(true)}
                className={`rounded-lg px-2.5 py-1 ${
                  soloAprendidas ? 'bg-accent text-accent-contrast' : 'text-ink-muted'
                }`}
              >
                Aprendidas
              </button>
            </div>
          </div>

          {/* Buscador y filtro por categoría */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[160px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-ink-muted" />
              <input
                type="search"
                value={busquedaHab}
                onChange={(e) => setBusquedaHab(e.target.value)}
                placeholder="Buscar habilidad..."
                className="w-full rounded-xl border border-border bg-surface-elevated py-1.5 pl-8 pr-2.5 text-xs text-ink outline-none focus:border-accent"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {['Todas', 'Noble', 'Bugei', 'Mercader', 'Baja'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFiltroCatHab(cat)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    filtroCatHab === cat
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
            {habilidadesFiltradas.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-ink-muted">
                No hay habilidades que coincidan con el filtro.
              </p>
            ) : (
              habilidadesFiltradas.map((hab) => {
                const rango = Number(hab.rango || 0);
                const valorRasgo = stats.rasgos[hab.rasgo] ?? 2;
                const tirar = rango + valorRasgo;
                const guardar = valorRasgo;
                const nombreRasgo =
                  RASGOS_L5A_LISTA.find((r) => r.id === hab.rasgo)?.nombre ||
                  hab.rasgo;

                return (
                  <div
                    key={hab.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      rango > 0
                        ? 'border-accent/40 bg-surface-elevated'
                        : 'border-border/70 bg-surface-elevated/50 opacity-85'
                    }`}
                  >
                    <div className="min-w-[180px] flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-ink">{hab.nombre}</span>
                        <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                          {hab.categoria || 'General'}
                        </span>
                        {hab.es_escuela && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Escuela
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        Rango {rango} · {nombreRasgo}
                        {hab.enfasis ? ` · Énfasis: ${hab.enfasis}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {edicionLibre && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              actualizarHabilidadCatalogo(hab, {
                                es_escuela: !hab.es_escuela,
                              })
                            }
                            title="Marcar/desmarcar como Habilidad de Escuela"
                            className={`rounded-lg border p-1 ${
                              hab.es_escuela
                                ? 'border-accent bg-accent/15 text-accent'
                                : 'border-border bg-surface text-ink-muted hover:text-accent'
                            }`}
                          >
                            <Star className="h-3.5 w-3.5" />
                          </button>
                          <div className="flex items-center rounded-lg border border-border bg-surface">
                            <button
                              type="button"
                              onClick={() =>
                                actualizarHabilidadCatalogo(hab, {
                                  rango: Math.max(0, rango - 1),
                                })
                              }
                              className="px-2 py-0.5 font-bold hover:text-danger"
                            >
                              -
                            </button>
                            <span className="px-1.5 font-mono text-[11px] font-bold">
                              {rango}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                actualizarHabilidadCatalogo(hab, {
                                  rango: Math.min(10, rango + 1),
                                })
                              }
                              className="px-2 py-0.5 font-bold hover:text-success"
                            >
                              +
                            </button>
                          </div>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onTirar4e(
                            `Habilidad · ${hab.nombre}${rango === 0 ? ' (Inhábil)' : ''}`,
                            tirar,
                            guardar,
                            -stats.penalizacionHeridas
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-accent/15 px-2.5 py-1 font-mono text-xs font-bold text-accent hover:bg-accent hover:text-accent-contrast"
                      >
                        <Dices className="h-3.5 w-3.5" />
                        {tirar}g{guardar}
                      </button>

                      {edicionLibre && hab.categoria === 'Personalizada' && (
                        <button
                          type="button"
                          onClick={() => eliminarHabilidad(hab.id)}
                          className="rounded p-1 text-ink-muted hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {edicionLibre && (
            <form
              onSubmit={agregarHabilidad}
              className="mt-4 grid gap-2 border-t border-border pt-3 sm:grid-cols-12"
            >
              <input
                type="text"
                value={nuevaHabNombre}
                onChange={(e) => setNuevaHabNombre(e.target.value)}
                placeholder="Habilidad (ej. Iaijutsu)"
                className="sm:col-span-4 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
                required
              />
              <select
                value={nuevaHabRasgo}
                onChange={(e) => setNuevaHabRasgo(e.target.value)}
                className="sm:col-span-3 rounded-xl border border-border bg-surface-elevated px-2 py-1.5 text-xs text-ink"
              >
                {RASGOS_L5A_LISTA.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={10}
                value={nuevaHabRango}
                onChange={(e) => setNuevaHabRango(Number(e.target.value))}
                className="sm:col-span-2 rounded-xl border border-border bg-surface-elevated px-2 py-1.5 text-xs text-ink"
              />
              <input
                type="text"
                value={nuevaHabEnfasis}
                onChange={(e) => setNuevaHabEnfasis(e.target.value)}
                placeholder="Énfasis"
                className="sm:col-span-3 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
              />
              <div className="sm:col-span-12 flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <input
                    type="checkbox"
                    checked={nuevaHabEscuela}
                    onChange={(e) => setNuevaHabEscuela(e.target.checked)}
                  />
                  Habilidad de Escuela
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir habilidad
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Ventajas y Desventajas */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <h3 className="mb-3 text-sm font-bold text-ink">
          Ventajas y Desventajas ({ventajasDesventajas.length})
        </h3>
        {ventajasDesventajas.length === 0 ? (
          <p className="text-xs text-ink-muted">
            Sin ventajas ni desventajas registradas.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ventajasDesventajas.map((vd) => (
              <div
                key={vd.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-border bg-surface-elevated p-3 text-xs"
              >
                <div>
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      vd.tipo === 'ventaja'
                        ? 'bg-success/15 text-success'
                        : 'bg-danger/15 text-danger'
                    }`}
                  >
                    {vd.tipo} · {vd.coste_px} PX
                  </span>
                  <p className="mt-1 font-bold text-ink">{vd.nombre}</p>
                  {vd.descripcion && (
                    <p className="mt-0.5 text-ink-muted">{vd.descripcion}</p>
                  )}
                </div>
                {edicionLibre && (
                  <button
                    type="button"
                    onClick={() => eliminarVentaja(vd.id)}
                    className="rounded p-1 text-ink-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {edicionLibre && (
          <form
            onSubmit={agregarVentaja}
            className="mt-4 grid gap-2 border-t border-border pt-3 sm:grid-cols-12"
          >
            <input
              type="text"
              value={nuevaVentNombre}
              onChange={(e) => setNuevaVentNombre(e.target.value)}
              placeholder="Nombre (ej. Aliados, Mala Fama)"
              className="sm:col-span-4 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
              required
            />
            <select
              value={nuevaVentTipo}
              onChange={(e) => setNuevaVentTipo(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-border bg-surface-elevated px-2 py-1.5 text-xs text-ink"
            >
              <option value="ventaja">Ventaja</option>
              <option value="desventaja">Desventaja</option>
            </select>
            <input
              type="number"
              value={nuevaVentCoste}
              onChange={(e) => setNuevaVentCoste(Number(e.target.value))}
              placeholder="PX"
              className="sm:col-span-2 rounded-xl border border-border bg-surface-elevated px-2 py-1.5 text-xs text-ink"
            />
            <input
              type="text"
              value={nuevaVentDesc}
              onChange={(e) => setNuevaVentDesc(e.target.value)}
              placeholder="Descripción breve"
              className="sm:col-span-4 rounded-xl border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
            />
            <div className="sm:col-span-12 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-accent-contrast"
              >
                <Plus className="h-3.5 w-3.5" />
                Añadir rasgo narrativo
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
