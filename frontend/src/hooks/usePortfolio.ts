'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAccount } from 'wagmi';

export function usePortfolio() {
  const { address, isConnected } = useAccount();

  return useQuery({
    queryKey: ['portfolio', address],
    queryFn: () => apiClient.getPortfolio(address as string),
    enabled: isConnected && !!address,
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 20000, // Consider data stale after 20 seconds
    retry: 1, // Only retry once
    retryDelay: 1000, // Wait 1s before retry
  });
}
