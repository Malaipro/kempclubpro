import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { moscowCalendarDay, parseMoscowDate, selectIntensiveStart } from '@/lib/intensiveStart';

export function useIntensiveStart(streamId?: string | null): Date | null {
  const { data: startDate, isSuccess } = useQuery({
    // undefined selects the public start; null means the member has no assigned stream.
    queryKey: ['intensive-start', streamId === undefined ? 'public' : streamId],
    enabled: streamId !== null,
    staleTime: 60_000,
    refetchInterval: 60_000,
    queryFn: async () => {
      const today = moscowCalendarDay(new Date());
      const query = supabase.from('streams').select('start_date')
        .eq('stream_type', 'intensive')
        .eq('is_active', true)
        .gte('start_date', today);
      if (streamId) query.eq('id', streamId);

      // Two rows are enough to detect an ambiguous public date.
      const { data, error } = await query.limit(2);
      if (error) throw error;
      return selectIntensiveStart(data ?? [], today);
    },
  });

  if (streamId === null || !isSuccess || !startDate || startDate < moscowCalendarDay(new Date())) return null;
  return parseMoscowDate(startDate);
}
