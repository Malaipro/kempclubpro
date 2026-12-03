import { useQuery } from '@tanstack/react-query';
import type { CallApi } from '@/components/app-shared/apiAdapter';

export function residentQueryKey(account: string | null, action: string) {
  return ['resident-web', account, action] as const;
}

export const residentRefreshOptions = {
  staleTime: 10_000,
  refetchInterval: 30_000,
  refetchIntervalInBackground: false,
  refetchOnWindowFocus: 'always',
  retry: 1,
} as const;

export function useResidentQuery<T>(callApi: CallApi, account: string | null, action: string) {
  return useQuery({
    ...residentRefreshOptions,
    queryKey: residentQueryKey(account, action),
    queryFn: () => callApi<T>(action, account === 'preview' ? undefined : { expected_account: account }),
    enabled: account !== null,
  });
}
