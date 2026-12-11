import { useMemo } from 'react';
import {
  calcularEstadisticasDnd,
  calcularEstadisticasL5r,
} from '../lib/characterStats';

export function useCharacterStats(personaje) {
  return useMemo(() => {
    if (!personaje) return null;
    if (personaje.sistema_juego === 'l5r') {
      return calcularEstadisticasL5r(personaje);
    }
    return calcularEstadisticasDnd(personaje);
  }, [personaje]);
}
