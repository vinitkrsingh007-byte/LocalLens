import { useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';

/**
 * Safe Supabase Realtime subscription hook for PostgreSQL row changes.
 * Cleans up automatically on unmount and degrades silently if Realtime
 * is not enabled on the target table yet.
 */
export function useRealtimeTable({ table, filter, event = '*', enabled = true, onChange }) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!enabled || !isSupabaseConfigured || !supabase || !table) return undefined;

    const channelName = `ll:${table}:${filter || 'all'}:${Math.random().toString(36).slice(2, 8)}`;
    const config = {
      event,
      schema: 'public',
      table,
      ...(filter ? { filter } : {}),
    };

    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', config, (payload) => {
        onChangeRef.current?.(payload);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, filter, event, enabled]);
}
