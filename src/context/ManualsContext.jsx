import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { supabase } from '../lib/supabaseClient';
import { COLECCIONES_POR_DEFECTO } from '../lib/manualsUtils';
import { useAuth } from './AuthContext';

const ManualsContext = createContext(null);

export function ManualsProvider({ children }) {
  const { user } = useAuth();

  const [entradas, setEntradas] = useState([]);
  const [vinculosHomebrew, setVinculosHomebrew] = useState([]);
  const [pdfs, setPdfs] = useState([]);
  const [colecciones, setColecciones] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errorManuales, setErrorManuales] = useState('');

  // Estado global de UI (Paleta Ctrl+K, Detalle de Regla, Visor PDF)
  const [paletaAbierta, setPaletaAbierta] = useState(false);
  const [entradaActiva, setEntradaActiva] = useState(null);
  const [pdfVisorActivo, setPdfVisorActivo] = useState(null); // { pdf, paginaInicial }

  const inicializandoColeccionesRef = useRef(false);

  const cargarTodo = useCallback(async () => {
    if (!supabase || !user?.id) {
      setEntradas([]);
      setVinculosHomebrew([]);
      setPdfs([]);
      setColecciones([]);
      setFavoritos([]);
      return;
    }

    setCargando(true);
    setErrorManuales('');
    try {
      const cargarTodasEntradas = async () => {
        const PAGE_SIZE = 1000;
        const acumuladas = [];
        let desde = 0;

        while (true) {
          const { data, error } = await supabase
            .from('manuales_entradas')
            .select('*')
            .order('es_oficial', { ascending: false })
            .order('titulo', { ascending: true })
            .range(desde, desde + PAGE_SIZE - 1);

          if (error) return { data: null, error };
          if (data && data.length > 0) acumuladas.push(...data);
          if (!data || data.length < PAGE_SIZE) break;
          desde += PAGE_SIZE;
        }

        return { data: acumuladas, error: null };
      };

      const [resEntradas, resVinculos, resPdfs, resColecciones] =
        await Promise.all([
          cargarTodasEntradas(),
          supabase.from('campana_homebrew').select('*'),
          supabase
            .from('manuales_pdf')
            .select('*')
            .eq('usuario_id', user.id)
            .order('creado_en', { ascending: false }),
          supabase
            .from('favoritos_colecciones')
            .select('*')
            .eq('usuario_id', user.id)
            .order('creado_en', { ascending: true }),
        ]);

      if (resEntradas.error) throw resEntradas.error;
      if (resPdfs.error) throw resPdfs.error;
      if (resColecciones.error) throw resColecciones.error;

      let listaColecciones = resColecciones.data || [];

      // Inicializar colecciones por defecto una sola vez si el usuario aún no tiene ninguna
      if (listaColecciones.length === 0 && !inicializandoColeccionesRef.current) {
        inicializandoColeccionesRef.current = true;
        const { data: creadas, error: errInit } = await supabase
          .from('favoritos_colecciones')
          .insert(
            COLECCIONES_POR_DEFECTO.map((c) => ({
              usuario_id: user.id,
              nombre: c.nombre,
              icono: c.icono,
            }))
          )
          .select();

        if (!errInit && creadas) {
          listaColecciones = creadas;
        }
        inicializandoColeccionesRef.current = false;
      }

      const { data: itemsFav, error: errItems } = await supabase
        .from('favoritos_items')
        .select('*')
        .order('anclado_rapido', { ascending: false })
        .order('creado_en', { ascending: false });

      if (errItems) throw errItems;

      setEntradas(resEntradas.data || []);
      setVinculosHomebrew(resVinculos.data || []);
      setPdfs(resPdfs.data || []);
      setColecciones(listaColecciones);
      setFavoritos(itemsFav || []);
    } catch (err) {
      setErrorManuales(
        err?.message ||
          'No se pudo cargar la biblioteca. Asegúrate de haber ejecutado la migración SQL de la Fase 3.'
      );
    } finally {
      setCargando(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      cargarTodo();
    } else {
      setEntradas([]);
      setVinculosHomebrew([]);
      setPdfs([]);
      setColecciones([]);
      setFavoritos([]);
      setPaletaAbierta(false);
      setEntradaActiva(null);
      setPdfVisorActivo(null);
    }
  }, [user?.id, cargarTodo]);

  // Atajo global Ctrl + K / Cmd + K
  useEffect(() => {
    if (!user?.id) return undefined;

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletaAbierta((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user?.id]);

  // ==================== HOMEBREW ====================
  const crearHomebrew = async ({
    sistemaJuego,
    categoria,
    titulo,
    resumen,
    contenidoMd,
    datosMecanicos,
  }) => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Debes iniciar sesión.' };
    }

    const { data, error } = await supabase
      .from('manuales_entradas')
      .insert({
        sistema_juego: sistemaJuego,
        categoria,
        titulo: titulo.trim(),
        resumen: resumen?.trim() || null,
        contenido_md: contenidoMd.trim(),
        datos_mecanicos_json: datosMecanicos || {},
        es_oficial: false,
        creador_id: user.id,
      })
      .select()
      .single();

    if (error) return { ok: false, error: error.message };

    setEntradas((prev) => [...prev, data]);
    return { ok: true, entrada: data };
  };

  const actualizarHomebrew = async (id, cambios) => {
    if (!supabase || !user?.id) return { ok: false, error: 'Sin sesión.' };

    const { data, error } = await supabase
      .from('manuales_entradas')
      .update({
        sistema_juego: cambios.sistemaJuego,
        categoria: cambios.categoria,
        titulo: cambios.titulo.trim(),
        resumen: cambios.resumen?.trim() || null,
        contenido_md: cambios.contenidoMd.trim(),
        datos_mecanicos_json: cambios.datosMecanicos || {},
      })
      .eq('id', id)
      .eq('creador_id', user.id)
      .select()
      .single();

    if (error) return { ok: false, error: error.message };

    setEntradas((prev) => prev.map((e) => (e.id === id ? data : e)));
    if (entradaActiva?.id === id) setEntradaActiva(data);
    return { ok: true, entrada: data };
  };

  const eliminarHomebrew = async (id) => {
    if (!supabase || !user?.id) return { ok: false, error: 'Sin sesión.' };

    const { error } = await supabase
      .from('manuales_entradas')
      .delete()
      .eq('id', id)
      .eq('creador_id', user.id);

    if (error) return { ok: false, error: error.message };

    setEntradas((prev) => prev.filter((e) => e.id !== id));
    setVinculosHomebrew((prev) => prev.filter((v) => v.entrada_id !== id));
    if (entradaActiva?.id === id) setEntradaActiva(null);
    return { ok: true };
  };

  const alternarHomebrewEnCampana = async (entradaId, campanaId) => {
    if (!supabase) return { ok: false, error: 'Sin conexión.' };

    const existe = vinculosHomebrew.some(
      (v) => v.entrada_id === entradaId && v.campana_id === campanaId
    );

    if (existe) {
      const { error } = await supabase
        .from('campana_homebrew')
        .delete()
        .eq('entrada_id', entradaId)
        .eq('campana_id', campanaId);
      if (error) return { ok: false, error: error.message };

      setVinculosHomebrew((prev) =>
        prev.filter(
          (v) => !(v.entrada_id === entradaId && v.campana_id === campanaId)
        )
      );
      return { ok: true, vinculado: false };
    }

    const { data, error } = await supabase
      .from('campana_homebrew')
      .insert({ entrada_id: entradaId, campana_id: campanaId })
      .select()
      .single();

    if (error) return { ok: false, error: error.message };

    setVinculosHomebrew((prev) => [...prev, data]);
    return { ok: true, vinculado: true };
  };

  // ==================== PDFs PRIVADOS ====================
  const subirPdf = async ({ archivo, titulo, sistemaJuego }) => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Debes iniciar sesión.' };
    }

    if (archivo.type !== 'application/pdf') {
      return { ok: false, error: 'Solo se permiten archivos en formato PDF.' };
    }

    if (archivo.size > 50 * 1024 * 1024) {
      return { ok: false, error: 'El PDF no puede superar los 50 MB.' };
    }

    const nombreSeguro = archivo.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '_');
    const rutaStorage = `${user.id}/${Date.now()}-${nombreSeguro}`;

    const { error: uploadError } = await supabase.storage
      .from('manuales-pdf')
      .upload(rutaStorage, archivo, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadError) {
      return { ok: false, error: `Error al subir PDF: ${uploadError.message}` };
    }

    const { data, error } = await supabase
      .from('manuales_pdf')
      .insert({
        usuario_id: user.id,
        sistema_juego: sistemaJuego || 'otro',
        titulo: titulo.trim() || archivo.name.replace(/\.pdf$/i, ''),
        ruta_storage: rutaStorage,
      })
      .select()
      .single();

    if (error) {
      await supabase.storage.from('manuales-pdf').remove([rutaStorage]);
      return { ok: false, error: error.message };
    }

    setPdfs((prev) => [data, ...prev]);
    return { ok: true, pdf: data };
  };

  const actualizarTotalPaginasPdf = async (pdfId, totalPaginas) => {
    if (!supabase || !pdfId || !totalPaginas) return;
    await supabase
      .from('manuales_pdf')
      .update({ total_paginas: totalPaginas })
      .eq('id', pdfId);

    setPdfs((prev) =>
      prev.map((p) =>
        p.id === pdfId ? { ...p, total_paginas: totalPaginas } : p
      )
    );
  };

  const eliminarPdf = async (pdf) => {
    if (!supabase || !user?.id || !pdf) {
      return { ok: false, error: 'PDF no válido.' };
    }

    const { error: dbError } = await supabase
      .from('manuales_pdf')
      .delete()
      .eq('id', pdf.id)
      .eq('usuario_id', user.id);

    if (dbError) return { ok: false, error: dbError.message };

    await supabase.storage.from('manuales-pdf').remove([pdf.ruta_storage]);
    setPdfs((prev) => prev.filter((p) => p.id !== pdf.id));
    setFavoritos((prev) => prev.filter((f) => f.manual_pdf_id !== pdf.id));
    if (pdfVisorActivo?.pdf?.id === pdf.id) setPdfVisorActivo(null);
    return { ok: true };
  };

  const obtenerUrlFirmadaPdf = async (rutaStorage) => {
    if (!supabase || !rutaStorage) {
      return { ok: false, error: 'Ruta de archivo no válida.' };
    }
    const { data, error } = await supabase.storage
      .from('manuales-pdf')
      .createSignedUrl(rutaStorage, 3600);

    if (error) return { ok: false, error: error.message };
    return { ok: true, url: data.signedUrl };
  };

  const abrirVisorPdf = useCallback((pdf, paginaInicial = 1) => {
    setPdfVisorActivo({ pdf, paginaInicial: Math.max(1, paginaInicial || 1) });
  }, []);

  const cerrarVisorPdf = useCallback(() => {
    setPdfVisorActivo(null);
  }, []);

  // ==================== FAVORITOS Y MARCADORES ====================
  const crearColeccion = async ({ nombre, icono = 'bookmark' }) => {
    if (!supabase || !user?.id) return { ok: false, error: 'Sin sesión.' };
    const limpia = nombre.trim();
    if (limpia.length < 2) {
      return { ok: false, error: 'El nombre debe tener al menos 2 caracteres.' };
    }

    const { data, error } = await supabase
      .from('favoritos_colecciones')
      .insert({ usuario_id: user.id, nombre: limpia, icono })
      .select()
      .single();

    if (error) return { ok: false, error: error.message };
    setColecciones((prev) => [...prev, data]);
    return { ok: true, coleccion: data };
  };

  const eliminarColeccion = async (coleccionId) => {
    if (!supabase || !user?.id) return { ok: false, error: 'Sin sesión.' };
    const { error } = await supabase
      .from('favoritos_colecciones')
      .delete()
      .eq('id', coleccionId)
      .eq('usuario_id', user.id);

    if (error) return { ok: false, error: error.message };
    setColecciones((prev) => prev.filter((c) => c.id !== coleccionId));
    setFavoritos((prev) => prev.filter((f) => f.coleccion_id !== coleccionId));
    return { ok: true };
  };

  const guardarFavorito = async ({
    coleccionId,
    tipoItem,
    entradaManualId = null,
    manualPdfId = null,
    paginaPdf = null,
    notaPersonal = '',
    ancladoRapido = false,
  }) => {
    if (!supabase || !coleccionId) {
      return { ok: false, error: 'Selecciona una colección válida.' };
    }

    const { data, error } = await supabase
      .from('favoritos_items')
      .insert({
        coleccion_id: coleccionId,
        tipo_item: tipoItem,
        entrada_manual_id: entradaManualId,
        manual_pdf_id: manualPdfId,
        pagina_pdf: paginaPdf,
        nota_personal: notaPersonal?.trim() || null,
        anclado_rapido: ancladoRapido,
      })
      .select()
      .single();

    if (error) return { ok: false, error: error.message };
    setFavoritos((prev) => [data, ...prev]);
    return { ok: true, item: data };
  };

  const alternarAncladoFavorito = async (item) => {
    if (!supabase || !item) return { ok: false };
    const nuevoEstado = !item.anclado_rapido;
    const { data, error } = await supabase
      .from('favoritos_items')
      .update({ anclado_rapido: nuevoEstado })
      .eq('id', item.id)
      .select()
      .single();

    if (error) return { ok: false, error: error.message };
    setFavoritos((prev) => prev.map((f) => (f.id === item.id ? data : f)));
    return { ok: true, item: data };
  };

  const eliminarFavorito = async (itemId) => {
    if (!supabase) return { ok: false };
    const { error } = await supabase
      .from('favoritos_items')
      .delete()
      .eq('id', itemId);

    if (error) return { ok: false, error: error.message };
    setFavoritos((prev) => prev.filter((f) => f.id !== itemId));
    return { ok: true };
  };

  const value = {
    entradas,
    vinculosHomebrew,
    pdfs,
    colecciones,
    favoritos,
    cargando,
    errorManuales,
    paletaAbierta,
    setPaletaAbierta,
    entradaActiva,
    setEntradaActiva,
    pdfVisorActivo,
    abrirVisorPdf,
    cerrarVisorPdf,
    cargarTodo,
    crearHomebrew,
    actualizarHomebrew,
    eliminarHomebrew,
    alternarHomebrewEnCampana,
    subirPdf,
    actualizarTotalPaginasPdf,
    eliminarPdf,
    obtenerUrlFirmadaPdf,
    crearColeccion,
    eliminarColeccion,
    guardarFavorito,
    alternarAncladoFavorito,
    eliminarFavorito,
  };

  return (
    <ManualsContext.Provider value={value}>{children}</ManualsContext.Provider>
  );
}

export function useManuals() {
  const ctx = useContext(ManualsContext);
  if (!ctx) {
    throw new Error('useManuals debe utilizarse dentro de un ManualsProvider.');
  }
  return ctx;
}
