'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useState } from 'react';
import { useAccount } from 'wagmi';

interface Strategy {
  type: string;
  description: string;
  riskAssessment?: {
    level: string;
  };
}

interface Action {
  type: string;
  description: string;
}

export function useExecute() {
  const queryClient = useQueryClient();
  const { address } = useAccount();
  const [strategy, setStrategy] = useState<Strategy | null>(null);
  const [actions, setActions] = useState<Action[]>([]);

  // Full flow: parse intent + generate strategy
  const generateStrategy = useMutation({
    mutationFn: (userInput: string) => apiClient.fullStrategy(userInput),
    onSuccess: (data: { strategy: Strategy; actions: Action[] }) => {
      console.log('✅ Strategy generated:', data);
      setStrategy(data.strategy);
      setActions(data.actions || []);
    },
    onError: (error: any) => {
      console.error('❌ Strategy generation failed:', error);
    },
  });

  // Simulate strategy
  const simulate = useMutation({
    mutationFn: () => {
      console.log('🔍 Simulating strategy:', { strategy, actions });
      return apiClient.simulateStrategy(strategy!, actions);
    },
    onSuccess: (data) => {
      console.log('✅ Simulation complete:', data);
    },
    onError: (error: any) => {
      console.error('❌ Simulation failed:', error);
    },
  });

  // Execute strategy
  const execute = useMutation({
    mutationFn: () => {
      console.log('🚀 Executing strategy:', { strategy, actions });
      return apiClient.executeStrategy(strategy!, actions);
    },
    onSuccess: (data) => {
      console.log('✅ Execution complete:', data);
      queryClient.invalidateQueries({ queryKey: ['portfolio'] });
    },
    onError: (error: any) => {
      console.error('❌ Execution failed:', error);
    },
  });

  // Full flow: parse + generate + execute in one call
  const executeFullFlow = useMutation({
    mutationFn: (userInput: string) => apiClient.fullFlow(userInput, true),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio'] });
    },
  });

  return {
    strategy,
    actions,
    generateStrategy,
    simulate,
    execute,
    executeFullFlow,
    clearStrategy: () => {
      setStrategy(null);
      setActions([]);
    },
  };
}
