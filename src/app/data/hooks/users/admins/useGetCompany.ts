import { useUserData } from '#commonUserHooks/useUserData';
import { useGlobalFastFields } from '@/app/views/context/AppContextProvider';
import { defaultConfig, genericFetcher } from '@services/swr';
import { useEffect } from 'react';
import useSWR from 'swr';

interface UseGetCompanyOptions {
  refreshInterval?: number;
}

export const useGetCompany = ({ refreshInterval = 0 }: UseGetCompanyOptions = {}) => {
  const { logout } = useUserData();
  const { company, user, companies, session } = useGlobalFastFields([
    'user',
    'company',
    'companies',
    'session',
  ]);
  const { data, isLoading, isValidating } = useSWR(
    'companies/index',
    () => genericFetcher(['companies/index', { logout }]),
    {
      ...defaultConfig,
      fallbackData: { companies: [] },
      revalidateOnFocus: true,
      revalidateOnMount: true,
      refreshInterval,
      dedupingInterval: refreshInterval > 0 ? Math.min(refreshInterval, 15_000) : 60_000,
    }
  );

  useEffect(() => {
    if (data?.companies && data?.companies?.length !== companies.get?.length) {
      companies.set(data?.companies);
    }
    if (data?.user) user.set(data?.user);
    if (data?.session) session.set(data?.session);
  }, [data]);



  return {
    data: data?.companies || [],
    isLoading: isLoading || isValidating,
    company,
  };
};
