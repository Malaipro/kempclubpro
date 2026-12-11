import React from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Medal, Award, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface DetailedLeaderboardEntry {
  display_name: string;
  rank_position: number;
  total_points: number;
}

const fetchLeaderboardData = async (): Promise<DetailedLeaderboardEntry[]> => {
  const { data, error } = await supabase
    .rpc('get_kemp_private_leaderboard');

  if (error) {
    throw error;
  }

  return (data || []).map((entry: DetailedLeaderboardEntry) => ({
    display_name: entry.display_name,
    rank_position: entry.rank_position,
    total_points: entry.total_points,
  }));
};

export const DetailedLeaderboard: React.FC = () => {
  const { user } = useAuth();

  // Используем React Query с кешированием
  const { data: leaderboard = [], isLoading: loading, isError, error, refetch } = useQuery({
    queryKey: ['private-leaderboard', user?.id],
    enabled: !!user,
    queryFn: fetchLeaderboardData,
    staleTime: 30000, // Данные считаются свежими 30 секунд
    gcTime: 5 * 60 * 1000, // Кеш хранится 5 минут
    refetchOnWindowFocus: true, // Обновляем при фокусе на окне
    retry: 2,
  });

  const handleRefresh = async () => {
    try {
      await refetch();
    } catch {
      toast.error('Ошибка загрузки рейтинга');
    }
  };

  const getRankIcon = (position: number) => {
    if (position === 1) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (position === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (position === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold">{position}</span>;
  };

  return (
    <Card className="bg-white border-gray-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Trophy className="w-5 h-5 text-kamp-accent" />
            Рейтинг участников
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            title="Обновить рейтинг"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-kamp-accent border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-sm text-gray-500">Загрузка рейтинга...</p>
          </div>
        ) : isError ? (
          <div role="alert" className="text-center py-8">
            <h3 className="font-semibold text-gray-800">
              Не удалось загрузить рейтинг
            </h3>
            <p className="text-sm text-gray-500 mt-2">
              {String((error as { code?: string })?.code) === '42501'
                ? 'У вас нет доступа к этому рейтингу.'
                : 'Ошибка загрузки данных. Попробуйте обновить рейтинг.'}
            </p>
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-8">
            <Trophy className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold mb-2 text-gray-700">Нет утвержденных участников</h3>
            <p className="text-sm text-gray-500">
              Участники появятся здесь после их утверждения администратором
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {leaderboard.map((entry, index) => (
              <div
                key={`${entry.rank_position}-${index}`}
                className="border rounded-lg p-4 bg-gray-50 border-gray-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getRankIcon(entry.rank_position || index + 1)}
                      <div>
                        <p className="font-semibold text-gray-900">
                          {entry.display_name}

                        </p>
                        <p className="text-sm text-gray-500">
                          Место: {entry.rank_position || index + 1}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg text-kamp-accent">
                        {entry.total_points}
                      </p>
                      <p className="text-sm text-gray-500">баллов</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
