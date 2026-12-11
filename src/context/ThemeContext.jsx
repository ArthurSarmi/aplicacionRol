import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const ThemeContext = createContext(null);

function leerStorage(clave, defecto) {
  try {
    return localStorage.getItem(clave) || defecto;
  } catch {
    return defecto;
  }
}

function guardarStorage(clave, valor) {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // Sin persistencia local en modo privado estricto
  }
}

export function ThemeProvider({ children }) {
  const { perfil } = useAuth();

  // Preferencia base de sistema del usuario (fuera de una campaña concreta)
  const [sistemaBase, setSistemaBase] = useState(() =>
    leerStorage('rollemaster_sistema', 'dnd5e')
  );
  // Cuando el usuario entra en una campaña, esta fuerza su sistema visual
  const [sistemaCampana, setSistemaCampana] = useState(null);

  const [tema, setTemaState] = useState(() =>
    leerStorage('rollemaster_tema', 'oscuro')
  );

  // Estado global obligatorio: 'preparacion' | 'en_partida'
  const [modoEnPartida, setModoEnPartidaState] = useState(() =>
    leerStorage('rollemaster_modo', 'preparacion')
  );

  // Sincronizar preferencias cuando se carga o actualiza el perfil del usuario
  useEffect(() => {
    if (!perfil) return;
    if (perfil.sistema_favorito === 'dnd5e' || perfil.sistema_favorito === 'l5r') {
      setSistemaBase(perfil.sistema_favorito);
      guardarStorage('rollemaster_sistema', perfil.sistema_favorito);
    }
    if (perfil.tema_interfaz === 'claro' || perfil.tema_interfaz === 'oscuro') {
      setTemaState(perfil.tema_interfaz);
      guardarStorage('rollemaster_tema', perfil.tema_interfaz);
    }
  }, [perfil?.sistema_favorito, perfil?.tema_interfaz]);

  const sistemaActivo = sistemaCampana || sistemaBase;
  const esOscuro = tema !== 'claro';
  const esModoEnPartida = modoEnPartida === 'en_partida';

  // Aplicar atributos y clases CSS camaleónicas al <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-system', sistemaActivo);
    root.classList.toggle('dark', esOscuro);
    root.classList.toggle('light', !esOscuro);
  }, [sistemaActivo, esOscuro]);

  const setSistemaVisual = useCallback((nuevoSistema) => {
    const valido = nuevoSistema === 'l5r' ? 'l5r' : 'dnd5e';
    setSistemaBase(valido);
    guardarStorage('rollemaster_sistema', valido);
  }, []);

  const fijarSistemaCampana = useCallback((sistema) => {
    if (sistema === 'dnd5e' || sistema === 'l5r') {
      setSistemaCampana(sistema);
    } else {
      setSistemaCampana(null);
    }
  }, []);

  const setTema = useCallback((nuevoTema) => {
    const valido = nuevoTema === 'claro' ? 'claro' : 'oscuro';
    setTemaState(valido);
    guardarStorage('rollemaster_tema', valido);
  }, []);

  const alternarTema = useCallback(() => {
    setTemaState((prev) => {
      const siguiente = prev === 'claro' ? 'oscuro' : 'claro';
      guardarStorage('rollemaster_tema', siguiente);
      return siguiente;
    });
  }, []);

  const setModoEnPartida = useCallback((nuevoModo) => {
    const valido = nuevoModo === 'en_partida' ? 'en_partida' : 'preparacion';
    setModoEnPartidaState(valido);
    guardarStorage('rollemaster_modo', valido);
  }, []);

  const alternarModoEnPartida = useCallback(() => {
    setModoEnPartidaState((prev) => {
      const siguiente = prev === 'en_partida' ? 'preparacion' : 'en_partida';
      guardarStorage('rollemaster_modo', siguiente);
      return siguiente;
    });
  }, []);

  const value = {
    sistemaActivo,
    sistemaCampana,
    tema,
    esOscuro,
    modoEnPartida,
    esModoEnPartida,
    setSistemaVisual,
    fijarSistemaCampana,
    setTema,
    alternarTema,
    setModoEnPartida,
    alternarModoEnPartida,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme debe utilizarse dentro de un ThemeProvider.');
  }
  return ctx;
}
