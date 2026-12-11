import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Plus,
  Shield,
  Swords,
  Trash2,
} from 'lucide-react';
import { construirObjetoDesdeManual } from '../../lib/characterStats';

export default function InventorySection({
  personaje,
  entradasManual = [],
  puedeEditar = false,
  esModoEnPartida = false,
  onActualizarInventario,
}) {
  const sistema = personaje.sistema_juego;
  const inventario = personaje.inventario_json || { monedas: {}, objetos: [] };
  const objetos = inventario.objetos || [];
  const monedas =
    inventario.monedas ||
    (sistema === 'l5r'
      ? { Koku: 0, Bu: 0, Zeni: 0 }
      : { PO: 0, PP: 0, PC: 0 });

  const divisas =
    sistema === 'l5r' ? ['Koku', 'Bu', 'Zeni'] : ['PO', 'PP', 'PC'];

  const [mostrarAgregar, setMostrarAgregar] = useState(false);
  const [modoCustom, setModoCustom] = useState(false);
  const [nombreCustom, setNombreCustom] = useState('');
  const [tipoCustom, setTipoCustom] = useState('arma');
  const [dadoCustom, setDadoCustom] = useState('1d8');
  const [bonoCaCustom, setBonoCaCustom] = useState('2');
  const [caBaseCustom, setCaBaseCustom] = useState('14');

  const equiposManual = useMemo(
    () =>
      entradasManual.filter(
        (e) => e.sistema_juego === sistema && e.categoria === 'equipo'
      ),
    [entradasManual, sistema]
  );

  const actualizarObjetos = (nuevosObjetos) => {
    onActualizarInventario({
      ...inventario,
      monedas,
      objetos: nuevosObjetos,
    });
  };

  const toggleEquipado = (itemId) => {
    if (!puedeEditar) return;
    const itemTarget = objetos.find((o) => o.id === itemId);
    if (!itemTarget) return;

    const nuevoEstado = !itemTarget.equipado;
    const actualizados = objetos.map((o) => {
      // En D&D y L5R solo se equipa 1 armadura a la vez para evitar sumar dos bases
      if (nuevoEstado && itemTarget.tipo === 'armadura' && o.tipo === 'armadura') {
        return { ...o, equipado: o.id === itemId };
      }
      if (o.id === itemId) {
        return { ...o, equipado: nuevoEstado };
      }
      return o;
    });

    actualizarObjetos(actualizados);
  };

  const eliminarObjeto = (itemId) => {
    if (!puedeEditar) return;
    actualizarObjetos(objetos.filter((o) => o.id !== itemId));
  };

  const agregarDesdeManual = (entrada) => {
    const nuevo = construirObjetoDesdeManual(entrada);
    actualizarObjetos([...objetos, nuevo]);
    setMostrarAgregar(false);
  };

  const agregarPersonalizado = (e) => {
    e.preventDefault();
    if (!nombreCustom.trim()) return;

    const nuevo = {
      id: `custom-${Date.now()}`,
      nombre: nombreCustom.trim(),
      tipo: tipoCustom,
      equipado: false,
      ...(tipoCustom === 'arma'
        ? sistema === 'dnd5e'
          ? { dado_dano: dadoCustom || '1d6', atributo: 'FUE', tipo_dano: 'físico' }
          : { dano_base: 4, letalidad: 4, alcance: 1 }
        : {}),
      ...(tipoCustom === 'armadura'
        ? sistema === 'dnd5e'
          ? { ca_base: Number(caBaseCustom || 12), max_mod_des: 2 }
          : { bonificador_defensa: Number(bonoCaCustom || 3) }
        : {}),
      ...(tipoCustom === 'escudo'
        ? {
            bonificador_ca: Number(bonoCaCustom || 2),
            bonificador_defensa: Number(bonoCaCustom || 2),
          }
        : {}),
    };

    actualizarObjetos([...objetos, nuevo]);
    setNombreCustom('');
    setMostrarAgregar(false);
  };

  const cambiarMoneda = (divisa, delta) => {
    if (!puedeEditar) return;
    const actual = Number(monedas[divisa] || 0);
    onActualizarInventario({
      ...inventario,
      objetos,
      monedas: {
        ...monedas,
        [divisa]: Math.max(0, actual + delta),
      },
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Inventario y Equipo de Combate
          </h2>
          <p className="text-xs text-ink-muted">
            Marca armas, armaduras o escudos como <strong>Equipado</strong> para
            recalcular tu defensa y botones de combate automáticamente.
          </p>
        </div>

        {puedeEditar && !esModoEnPartida && (
          <button
            type="button"
            onClick={() => setMostrarAgregar((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            Añadir equipo
          </button>
        )}
      </div>

      {/* Panel para añadir objeto del manual o personalizado */}
      {mostrarAgregar && puedeEditar && (
        <div className="space-y-3 rounded-xl border border-accent/40 bg-surface-elevated p-4">
          <div className="flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => setModoCustom(false)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                !modoCustom
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-border bg-surface text-ink-muted'
              }`}
            >
              Desde el Manual ({equiposManual.length})
            </button>
            <button
              type="button"
              onClick={() => setModoCustom(true)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                modoCustom
                  ? 'bg-accent text-accent-contrast'
                  : 'border border-border bg-surface text-ink-muted'
              }`}
            >
              Objeto personalizado
            </button>
          </div>

          {!modoCustom ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {equiposManual.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => agregarDesdeManual(eq)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-left transition-colors hover:border-accent"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink">
                      {eq.titulo}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {eq.resumen}
                    </p>
                  </div>
                  <Plus className="h-4 w-4 shrink-0 text-accent" />
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={agregarPersonalizado} className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={nombreCustom}
                onChange={(e) => setNombreCustom(e.target.value)}
                placeholder="Nombre del objeto..."
                className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none sm:col-span-2"
              />
              <select
                value={tipoCustom}
                onChange={(e) => setTipoCustom(e.target.value)}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="arma">Arma</option>
                <option value="armadura">Armadura</option>
                <option value="escudo">Escudo / Accesorio CA</option>
                <option value="objeto">Objeto general</option>
              </select>

              {tipoCustom === 'arma' && sistema === 'dnd5e' && (
                <input
                  type="text"
                  value={dadoCustom}
                  onChange={(e) => setDadoCustom(e.target.value)}
                  placeholder="Dado daño (ej. 1d8)"
                  className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              )}
              {tipoCustom === 'armadura' && sistema === 'dnd5e' && (
                <input
                  type="number"
                  value={caBaseCustom}
                  onChange={(e) => setCaBaseCustom(e.target.value)}
                  placeholder="CA base (ej. 14)"
                  className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              )}
              {(tipoCustom === 'escudo' ||
                (tipoCustom === 'armadura' && sistema === 'l5r')) && (
                <input
                  type="number"
                  value={bonoCaCustom}
                  onChange={(e) => setBonoCaCustom(e.target.value)}
                  placeholder="Bonificador defensa (+2)"
                  className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-ink"
                />
              )}

              <button
                type="submit"
                className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                Guardar en inventario
              </button>
            </form>
          )}
        </div>
      )}

      {/* Lista de objetos */}
      {objetos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-ink-muted">
          Sin objetos en el inventario todavía.
        </p>
      ) : (
        <ul className="space-y-2">
          {objetos.map((obj) => (
            <li
              key={obj.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                obj.equipado
                  ? 'border-accent/60 bg-accent/10'
                  : 'border-border bg-surface-elevated'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {obj.tipo === 'arma' ? (
                  <Swords className="h-4 w-4 shrink-0 text-accent" />
                ) : (
                  <Shield className="h-4 w-4 shrink-0 text-accent" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {obj.nombre}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {obj.tipo === 'arma' && obj.dado_dano && `Daño ${obj.dado_dano}`}
                    {obj.tipo === 'arma' &&
                      obj.dano_base !== undefined &&
                      `Daño ${obj.dano_base} · Letalidad ${obj.letalidad ?? 4}`}
                    {obj.ca_base !== undefined && `CA base ${obj.ca_base}`}
                    {obj.bonificador_ca !== undefined &&
                      `+${obj.bonificador_ca} CA`}
                    {obj.bonificador_defensa !== undefined &&
                      `+${obj.bonificador_defensa} Defensa`}
                    {obj.tipo === 'objeto' && 'Equipo general'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!puedeEditar}
                  onClick={() => toggleEquipado(obj.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    obj.equipado
                      ? 'bg-accent text-accent-contrast'
                      : 'border border-border bg-surface text-ink-muted hover:border-accent hover:text-ink'
                  } disabled:opacity-60`}
                >
                  {obj.equipado && <Check className="h-3.5 w-3.5" />}
                  {obj.equipado ? 'Equipado' : 'Equipar'}
                </button>

                {puedeEditar && !esModoEnPartida && (
                  <button
                    type="button"
                    onClick={() => eliminarObjeto(obj.id)}
                    aria-label="Eliminar objeto"
                    className="rounded-lg border border-border bg-surface p-1.5 text-ink-muted hover:border-danger hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Dinero simplificado */}
      <div className="border-t border-border/70 pt-4">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <Coins className="h-4 w-4 text-accent" />
          Dinero ({divisas.join(' / ')})
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {divisas.map((divisa) => (
            <div
              key={divisa}
              className="flex flex-col items-center rounded-xl border border-border bg-surface-elevated p-2.5"
            >
              <span className="text-[11px] font-bold text-accent">{divisa}</span>
              <div className="mt-1.5 flex items-center gap-2">
                {puedeEditar && (
                  <button
                    type="button"
                    onClick={() => cambiarMoneda(divisa, -1)}
                    className="h-6 w-6 rounded-md border border-border bg-surface text-xs font-bold hover:border-accent"
                  >
                    -
                  </button>
                )}
                <span className="min-w-[2rem] text-center font-display text-base font-bold text-ink">
                  {monedas[divisa] ?? 0}
                </span>
                {puedeEditar && (
                  <button
                    type="button"
                    onClick={() => cambiarMoneda(divisa, 1)}
                    className="h-6 w-6 rounded-md border border-border bg-surface text-xs font-bold hover:border-accent"
                  >
                    +
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
