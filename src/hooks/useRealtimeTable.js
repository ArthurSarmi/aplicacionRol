import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';

/**
 * Suscribe a cambios en tiempo real (INSERT, UPDATE, DELETE) de una tabla
 * filtrada por campana_id mediante Supabase Realtime.
 */
export function useRealtimeTable({
  tabla,
  campanaId,
  habilitado = true,
  onCambio,
}) {
  const callbackRef = useRef(onCambio);
  callbackRef.current = onCambio;

  useEffect(() => {
    if (!supabase || !habilitado || !tabla || !campanaId) return undefined;

    const canal = supabase
      .channel(`rt-${tabla}-${campanaId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: tabla,
          filter: `campana_id=eq.${campanaId}`,
        },
        (payload) => {
          callbackRef.current?.(payload);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [tabla, campanaId, habilitado]);
}
