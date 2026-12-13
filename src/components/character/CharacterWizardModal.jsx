import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Loader2,
  Lock,
  Sparkles,
  Swords,
} from 'lucide-react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useManuals } from '../../context/ManualsContext';
import {
  ANILLOS_L5R_META,
  ATRIBUTOS_DND,
  calcularModificadorDnd,
  construirObjetoDesdeManual,
  formatearModificador,
} from '../../lib/characterStats';

const PASOS = [
  'Identidad',
  'Arquetipo',
  'Atributos',
  'Habilidades y Equipo',
  'Retrato e Historia',
];

export default function CharacterWizardModal({
  abierto,
  onClose,
  campana,
  onCreado,
}) {
  const { user } = useAuth();
  const { entradas } = useManuals();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [sistemaManual, setSistemaManual] = useState('dnd5e');
  const sistema = campana?.sistema_juego
    ? campana.sistema_juego === 'l5r'
      ? 'l5r'
      : 'dnd5e'
    : sistemaManual;

  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState('');

  // Arquetipo D&D
  const [razaId, setRazaId] = useState('');
  const [claseId, setClaseId] = useState('');
  // Arquetipo L5R
  const [clanId, setClanId] = useState('');
  const [familiaTexto, setFamiliaTexto] = useState('');
  const [escuelaId, setEscuelaId] = useState('');

  // Atributos D&D
  const [statsDnd, setStatsDnd] = useState({
    FUE: 15,
    DES: 14,
    CON: 13,
    INT: 12,
    SAB: 10,
    CAR: 8,
  });

  // Anillos L5R
  const [anillosL5r, setAnillosL5r] = useState({
    tierra: 2,
    agua: 2,
    fuego: 2,
    aire: 2,
    vacio: 2,
  });

  // Selecciones paso 4
  const [habilidadesIds, setHabilidadesIds] = useState([]);
  const [equipoIds, setEquipoIds] = useState([]);

  // Paso 5
  const [archivoRetrato, setArchivoRetrato] = useState(null);
  const [previewRetrato, setPreviewRetrato] = useState('');
  const [historiaPublica, setHistoriaPublica] = useState('');
  const [historiaSecreta, setHistoriaSecreta] = useState('');

  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);

  const entradasSistema = useMemo(
    () => entradas.filter((e) => e.sistema_juego === sistema),
    [entradas, sistema]
  );

  const razas = useMemo(
    () => entradasSistema.filter((e) => e.categoria === 'raza'),
    [entradasSistema]
  );
  const clases = useMemo(
    () => entradasSistema.filter((e) => e.categoria === 'clase'),
    [entradasSistema]
  );
  const clanes = useMemo(
    () => entradasSistema.filter((e) => e.categoria === 'clan'),
    [entradasSistema]
  );
  const escuelas = useMemo(
    () => entradasSistema.filter((e) => e.categoria === 'escuela'),
    [entradasSistema]
  );
  const poderes = useMemo(
    () =>
      entradasSistema.filter((e) =>
        sistema === 'dnd5e'
          ? e.categoria === 'conjuro' || e.categoria === 'regla'
          : e.categoria === 'tecnica' || e.categoria === 'regla'
      ),
    [entradasSistema, sistema]
  );
  const equipos = useMemo(
    () => entradasSistema.filter((e) => e.categoria === 'equipo'),
    [entradasSistema]
  );

  useEffect(() => {
    if (!abierto) return;
    setPaso(0);
    setNombre('');
    setRazaId(razas[0]?.id || '');
    setClaseId(clases[0]?.id || '');
    setClanId(clanes[0]?.id || '');
    setFamiliaTexto('');
    setEscuelaId(escuelas[0]?.id || '');
    setStatsDnd({ FUE: 15, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 8 });
    setAnillosL5r({ tierra: 2, agua: 2, fuego: 2, aire: 2, vacio: 2 });
    setHabilidadesIds([]);
    setEquipoIds([]);
    setArchivoRetrato(null);
    setPreviewRetrato('');
    setHistoriaPublica('');
    setHistoriaSecreta('');
    setError('');
  }, [abierto, sistema]);

  const razaSeleccionada = razas.find((r) => r.id === razaId);
  const claseSeleccionada = clases.find((c) => c.id === claseId);
  const clanSeleccionado = clanes.find((c) => c.id === clanId);
  const escuelaSeleccionada = escuelas.find((e) => e.id === escuelaId);

  // Cálculos derivados en tiempo real
  const pvBaseDnd = useMemo(() => {
    const dadoBase = Number(claseSeleccionada?.datos_mecanicos_json?.pv_base || 10);
    return Math.max(1, dadoBase + calcularModificadorDnd(statsDnd.CON));
  }, [claseSeleccionada, statsDnd.CON]);

  const aguanteL5r = (anillosL5r.tierra + anillosL5r.fuego) * 2;
  const composturaL5r = (anillosL5r.tierra + anillosL5r.agua) * 2;

  const toggleId = (lista, setLista, id) => {
    setLista(
      lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]
    );
  };

  const handleSeleccionarRetrato = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('El retrato no puede superar los 2 MB.');
      return;
    }
    setError('');
    setArchivoRetrato(file);
    setPreviewRetrato(URL.createObjectURL(file));
  };

  const siguientePaso = () => {
    setError('');
    if (paso === 0 && nombre.trim().length < 2) {
      setError('Escribe un nombre para tu personaje (mínimo 2 caracteres).');
      return;
    }
    setPaso((p) => Math.min(PASOS.length - 1, p + 1));
  };

  const handleCrear = async () => {
    if (!supabase || !user?.id) return;
    setError('');
    setCreando(true);

    try {
      let avatarUrl = null;
      if (archivoRetrato) {
        const ext = archivoRetrato.name.split('.').pop()?.toLowerCase() || 'png';
        const ruta = `${user.id}/personaje-${Date.now()}.${ext}`;
        const { error: errUp } = await supabase.storage
          .from('avatares')
          .upload(ruta, archivoRetrato, { upsert: true });

        if (!errUp) {
          const {
            data: { publicUrl },
          } = supabase.storage.from('avatares').getPublicUrl(ruta);
          avatarUrl = publicUrl;
        }
      }

      const objetosIniciales = equipos
        .filter((eq) => equipoIds.includes(eq.id))
        .map((eq, idx) => ({
          ...construirObjetoDesdeManual(eq),
          equipado: idx < 2, // Equipa automáticamente los 2 primeros objetos seleccionados
        }));

      const habilidadesIniciales = [];
      if (sistema === 'dnd5e' && claseSeleccionada) {
        habilidadesIniciales.push({
          entrada_id: claseSeleccionada.id,
          titulo: claseSeleccionada.titulo,
          categoria: claseSeleccionada.categoria,
        });
      }
      if (sistema === 'l5r' && escuelaSeleccionada) {
        habilidadesIniciales.push({
          entrada_id: escuelaSeleccionada.id,
          titulo: escuelaSeleccionada.titulo,
          categoria: escuelaSeleccionada.categoria,
        });
      }
      poderes
        .filter((p) => habilidadesIds.includes(p.id))
        .forEach((p) => {
          habilidadesIniciales.push({
            entrada_id: p.id,
            titulo: p.titulo,
            categoria: p.categoria,
          });
        });

      const dadoGolpeClase =
        claseSeleccionada?.datos_mecanicos_json?.dado_golpe || 'd10';

      const payload =
        sistema === 'dnd5e'
          ? {
              campana_id: campana?.id || null,
              usuario_id: user.id,
              nombre: nombre.trim(),
              sistema_juego: 'dnd5e',
              avatar_url: avatarUrl,
              nivel_o_rango: 1,
              atributos_json: {
                raza: razaSeleccionada?.titulo || 'Humano',
                clase: claseSeleccionada?.titulo || 'Guerrero',
                subclase: '',
                trasfondo: '',
                alineamiento: 'Neutral',
                experiencia: 0,
                dado_golpe: dadoGolpeClase,
                velocidad:
                  razaSeleccionada?.datos_mecanicos_json?.velocidad || 30,
                aptitud_magica: 'INT',
                salvaciones: {
                  FUE: false,
                  DES: false,
                  CON: false,
                  INT: false,
                  SAB: false,
                  CAR: false,
                },
                habilidades_competencias: {
                  atletismo: 'competente',
                  percepcion: 'competente',
                },
                competencias_idiomas: 'Común',
                personalidad: {
                  rasgos: '',
                  ideales: '',
                  vinculos: '',
                  defectos: '',
                },
                ...statsDnd,
              },
              recursos_json: {
                pv_actual: pvBaseDnd,
                pv_max: pvBaseDnd,
                pv_temporal: 0,
                inspiracion: false,
                dados_golpe_tipo: dadoGolpeClase,
                dados_golpe_actual: 1,
                dados_golpe_max: 1,
                muerte_exitos: 0,
                muerte_fallos: 0,
                estados: [],
                espacios_conjuro: {
                  1: { actual: 2, max: 2 },
                },
                espacios_conjuro_actual: 2,
                espacios_conjuro_max: 2,
              },
              habilidades_json: habilidadesIniciales,
              inventario_json: {
                monedas: { PP: 0, PO: 15, PE: 0, PL: 0, PC: 0 },
                objetos: objetosIniciales,
              },
              historia_publica: historiaPublica.trim() || null,
              historia_secreta: historiaSecreta.trim() || null,
            }
          : {
              campana_id: campana?.id || null,
              usuario_id: user.id,
              nombre: nombre.trim(),
              sistema_juego: 'l5r',
              avatar_url: avatarUrl,
              nivel_o_rango: 1,
              atributos_json: {
                clan: clanSeleccionado?.titulo || 'Clan del León',
                familia: familiaTexto.trim() || 'Familia Principal',
                escuela: escuelaSeleccionada?.titulo || 'Escuela Bushi Akodo',
                rasgos: {
                  resistencia: anillosL5r.tierra,
                  voluntad: anillosL5r.tierra,
                  fuerza: anillosL5r.agua,
                  percepcion: anillosL5r.agua,
                  agilidad: anillosL5r.fuego,
                  inteligencia: anillosL5r.fuego,
                  reflejos: anillosL5r.aire,
                  consciencia: anillosL5r.aire,
                  vacio: anillosL5r.vacio,
                },
                anillos: anillosL5r,
                honor: 4.5,
                gloria: 1.0,
                estatus: 1.0,
                mancha: 0.0,
                px_disponibles: 12,
                px_totales: 40,
                habilidades_lista: [
                  {
                    id: 'hab-kenjutsu',
                    nombre: 'Kenjutsu',
                    rango: 1,
                    rasgo: 'agilidad',
                    es_escuela: true,
                    enfasis: 'Katana',
                  },
                  {
                    id: 'hab-etiqueta',
                    nombre: 'Etiqueta',
                    rango: 1,
                    rasgo: 'consciencia',
                    es_escuela: true,
                    enfasis: 'Cortesía',
                  },
                  {
                    id: 'hab-meditacion',
                    nombre: 'Meditación',
                    rango: 1,
                    rasgo: 'vacio',
                    es_escuela: false,
                    enfasis: '',
                  },
                ],
                ventajas_desventajas: [],
              },
              recursos_json: {
                heridas_actuales: 0,
                vacio_actual: anillosL5r.vacio,
                fatiga_actual: 0,
                aguante_max: anillosL5r.tierra * 19,
                confusion_actual: 0,
                compostura_max: anillosL5r.tierra * 5,
                puntos_vacio_actual: anillosL5r.vacio,
                puntos_vacio_max: anillosL5r.vacio,
              },
              habilidades_json: habilidadesIniciales,
              inventario_json: {
                monedas: { Koku: 4, Bu: 2, Zeni: 0 },
                objetos: objetosIniciales,
              },
              historia_publica: historiaPublica.trim() || null,
              historia_secreta: historiaSecreta.trim() || null,
            };

      const { data, error: errIns } = await supabase
        .from('personajes')
        .insert(payload)
        .select('id')
        .single();

      if (errIns) throw errIns;

      onCreado?.(data.id);
      onClose();
      navigate(`/personaje/${data.id}`);
    } catch (err) {
      setError(err?.message || 'No se pudo crear el personaje.');
    } finally {
      setCreando(false);
    }
  };

  return (
    <Modal
      abierto={abierto}
      onClose={() => !creando && onClose()}
      titulo="Asistente de Creación de Personaje"
      subtitulo={`Paso ${paso + 1} de ${PASOS.length}: ${PASOS[paso]}`}
    >
      {/* Barra de progreso */}
      <div className="mb-5 flex items-center gap-1.5">
        {PASOS.map((etiqueta, idx) => (
          <div
            key={etiqueta}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              idx <= paso ? 'bg-accent' : 'bg-surface-elevated'
            }`}
          />
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="max-h-[58vh] space-y-4 overflow-y-auto pr-1">
        {/* PASO 1: IDENTIDAD */}
        {paso === 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-contrast">
                  {sistema === 'dnd5e' ? (
                    <Swords className="h-5 w-5" />
                  ) : (
                    <Flame className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {campana?.id ? 'Sistema de la campaña' : 'Elige el sistema de juego'}
                  </p>
                  <p className="font-display text-sm font-bold text-ink">
                    {sistema === 'dnd5e'
                      ? 'Dungeons & Dragons 5ª Edición'
                      : 'La Leyenda de los 5 Anillos (4ª Ed.)'}
                  </p>
                </div>
              </div>

              {!campana?.id && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSistemaManual('dnd5e')}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      sistema === 'dnd5e'
                        ? 'bg-accent text-accent-contrast'
                        : 'border border-border bg-surface text-ink-muted'
                    }`}
                  >
                    D&D 5e
                  </button>
                  <button
                    type="button"
                    onClick={() => setSistemaManual('l5r')}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      sistema === 'l5r'
                        ? 'bg-accent text-accent-contrast'
                        : 'border border-border bg-surface text-ink-muted'
                    }`}
                  >
                    L5A 4ª Ed.
                  </button>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="wiz-nombre"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Nombre del personaje *
              </label>
              <input
                id="wiz-nombre"
                type="text"
                autoFocus
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder={
                  sistema === 'dnd5e'
                    ? 'Ej: Lyra Vientoplateado'
                    : 'Ej: Doji Satsuki'
                }
                className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* PASO 2: ARQUETIPO */}
        {paso === 1 &&
          (sistema === 'dnd5e' ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Raza (desde Manuales)
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {razas.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRazaId(r.id)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        razaId === r.id
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-surface-elevated hover:border-accent/60'
                      }`}
                    >
                      <p className="text-sm font-bold text-ink">{r.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                        {r.resumen}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Clase (desde Manuales)
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {clases.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setClaseId(c.id)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        claseId === c.id
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-surface-elevated hover:border-accent/60'
                      }`}
                    >
                      <p className="text-sm font-bold text-ink">{c.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                        {c.resumen}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Clan de Rokugán
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {clanes.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setClanId(c.id)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        clanId === c.id
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-surface-elevated hover:border-accent/60'
                      }`}
                    >
                      <p className="text-sm font-bold text-ink">{c.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                        {c.resumen}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="wiz-familia"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
                >
                  Familia
                </label>
                <input
                  id="wiz-familia"
                  type="text"
                  value={familiaTexto}
                  onChange={(e) => setFamiliaTexto(e.target.value)}
                  placeholder="Ej: Akodo, Doji, Shiba..."
                  className="w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Escuela
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {escuelas.map((esc) => (
                    <button
                      key={esc.id}
                      type="button"
                      onClick={() => setEscuelaId(esc.id)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        escuelaId === esc.id
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-surface-elevated hover:border-accent/60'
                      }`}
                    >
                      <p className="text-sm font-bold text-ink">{esc.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                        {esc.resumen}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}

        {/* PASO 3: CARACTERÍSTICAS O ANILLOS */}
        {paso === 2 &&
          (sistema === 'dnd5e' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {ATRIBUTOS_DND.map((atr) => {
                  const val = statsDnd[atr.id];
                  const mod = calcularModificadorDnd(val);
                  return (
                    <div
                      key={atr.id}
                      className="rounded-xl border border-border bg-surface-elevated p-3 text-center"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        {atr.id}
                      </p>
                      <p className="text-[10px] text-ink-muted">{atr.nombre}</p>
                      <div className="mt-2 flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setStatsDnd((s) => ({
                              ...s,
                              [atr.id]: Math.max(3, s[atr.id] - 1),
                            }))
                          }
                          className="h-7 w-7 rounded-lg border border-border bg-surface text-sm font-bold hover:border-accent"
                        >
                          -
                        </button>
                        <span className="w-7 font-display text-lg font-bold text-ink">
                          {val}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setStatsDnd((s) => ({
                              ...s,
                              [atr.id]: Math.min(20, s[atr.id] + 1),
                            }))
                          }
                          className="h-7 w-7 rounded-lg border border-border bg-surface text-sm font-bold hover:border-accent"
                        >
                          +
                        </button>
                      </div>
                      <span className="mt-1.5 inline-block rounded-md bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent">
                        {formatearModificador(mod)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-accent/40 bg-surface-elevated p-3 text-center text-xs">
                <div>
                  <span className="text-ink-muted">PV iniciales calculados</span>
                  <p className="font-display text-xl font-bold text-accent">
                    {pvBaseDnd}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">CA base sin armadura</span>
                  <p className="font-display text-xl font-bold text-ink">
                    {10 + calcularModificadorDnd(statsDnd.DES)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {ANILLOS_L5R_META.map((anillo) => (
                  <div
                    key={anillo.id}
                    className="rounded-xl border border-border bg-surface-elevated p-3 text-center"
                  >
                    <p className="font-display text-sm font-bold text-ink">
                      {anillo.nombre}
                    </p>
                    <div className="mt-2 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAnillosL5r((a) => ({
                            ...a,
                            [anillo.id]: Math.max(1, a[anillo.id] - 1),
                          }))
                        }
                        className="h-7 w-7 rounded-lg border border-border bg-surface text-sm font-bold hover:border-accent"
                      >
                        -
                      </button>
                      <span className="w-6 font-display text-xl font-bold text-accent">
                        {anillosL5r[anillo.id]}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAnillosL5r((a) => ({
                            ...a,
                            [anillo.id]: Math.min(5, a[anillo.id] + 1),
                          }))
                        }
                        className="h-7 w-7 rounded-lg border border-border bg-surface text-sm font-bold hover:border-accent"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-accent/40 bg-surface-elevated p-3 text-center text-xs">
                <div>
                  <span className="text-ink-muted">Aguante calculado</span>
                  <p className="font-display text-xl font-bold text-accent">
                    {aguanteL5r}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Compostura calculada</span>
                  <p className="font-display text-xl font-bold text-secondary">
                    {composturaL5r}
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* PASO 4: CONJUROS / TÉCNICAS Y EQUIPO INICIAL */}
        {paso === 3 && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {sistema === 'dnd5e'
                  ? 'Conjuros y rasgos iniciales'
                  : 'Técnicas iniciales (Kata / Shuji)'}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {poderes.map((p) => {
                  const marcado = habilidadesIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleId(habilidadesIds, setHabilidadesIds, p.id)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                        marcado
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-surface-elevated hover:border-accent/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink">{p.titulo}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                          {p.resumen}
                        </p>
                      </div>
                      {marcado && <Check className="h-4 w-4 shrink-0 text-accent" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Equipo inicial (armas, armaduras y escudos)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {equipos.map((eq) => {
                  const marcado = equipoIds.includes(eq.id);
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => toggleId(equipoIds, setEquipoIds, eq.id)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                        marcado
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-surface-elevated hover:border-accent/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink">{eq.titulo}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                          {eq.resumen}
                        </p>
                      </div>
                      {marcado && <Check className="h-4 w-4 shrink-0 text-accent" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PASO 5: RETRATO E HISTORIA */}
        {paso === 4 && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-border bg-surface-elevated p-3.5">
              <div className="relative">
                {previewRetrato ? (
                  <img
                    src={previewRetrato}
                    alt="Retrato"
                    className="h-16 w-16 rounded-full border-2 border-accent object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-surface font-display text-xl font-bold text-accent">
                    {(nombre || 'P').charAt(0).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Subir retrato"
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-contrast"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleSeleccionarRetrato}
                  className="hidden"
                />
              </div>
              <div className="text-xs text-ink-muted">
                <p className="font-semibold text-ink">Retrato del personaje</p>
                <p>Opcional · JPG, PNG o WebP hasta 2 MB.</p>
              </div>
            </div>

            <div>
              <label
                htmlFor="wiz-hist-pub"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Historia pública (visible para toda la mesa)
              </label>
              <textarea
                id="wiz-hist-pub"
                rows={3}
                value={historiaPublica}
                onChange={(e) => setHistoriaPublica(e.target.value)}
                placeholder="Qué saben tus compañeros sobre tu origen y apariencia..."
                className="w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="wiz-hist-sec"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent"
              >
                <Lock className="h-3.5 w-3.5" />
                Historia secreta (solo tú y el Máster)
              </label>
              <textarea
                id="wiz-hist-sec"
                rows={3}
                value={historiaSecreta}
                onChange={(e) => setHistoriaSecreta(e.target.value)}
                placeholder="Secretos, deudas ocultas o motivaciones que los demás jugadores NO podrán leer..."
                className="w-full rounded-xl border border-accent/40 bg-surface-elevated px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Navegación del Wizard */}
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => (paso === 0 ? onClose() : setPaso((p) => p - 1))}
          disabled={creando}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
        >
          <ChevronLeft className="h-4 w-4" />
          {paso === 0 ? 'Cancelar' : 'Anterior'}
        </button>

        {paso < PASOS.length - 1 ? (
          <button
            type="button"
            onClick={siguientePaso}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCrear}
            disabled={creando}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-60"
          >
            {creando ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {creando ? 'Creando ficha...' : 'Finalizar y abrir ficha'}
          </button>
        )}
      </div>
    </Modal>
  );
}
