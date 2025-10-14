'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAccount } from 'wagmi';

export function useSessions() {
  const { address, isConnected } = useAccount();
  const queryClient = useQueryClient();

  const { data: sessions, isLoading, error } = useQuery({
    queryKey: ['sessions', address],
    queryFn: () => apiClient.getSessions(address),
    enabled: isConnected && !!address,
    refetchInterval: 10000, // Refetch every 10 seconds
    staleTime: 5000, // Consider data stale after 5 seconds
    retry: 1, // Only retry once
    retryDelay: 1000, // Wait 1s before retry
  });

  const startSession = useMutation({
    mutationFn: ({ userPrompt, checkIntervalMinutes }: { userPrompt: string; checkIntervalMinutes: number }) =>
      apiClient.startSession(address as string, userPrompt, checkIntervalMinutes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', address] });
    },
  });

  const stopSession = useMutation({
    mutationFn: (sessionId: string) => apiClient.stopSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', address] });
    },
  });

  const pauseSession = useMutation({
    mutationFn: (sessionId: string) => apiClient.pauseSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', address] });
    },
  });

  const resumeSession = useMutation({
    mutationFn: (sessionId: string) => apiClient.resumeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', address] });
    },
  });

  return {
    sessions,
    isLoading,
    startSession,
    stopSession,
    pauseSession,
    resumeSession,
  };
}
