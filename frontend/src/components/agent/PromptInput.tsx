'use client';

import { useState } from 'react';
import { useExecute } from '@/hooks/useExecute';
import { useSessions } from '@/hooks/useSessions';

type SessionType = 'one-time' | 'autonomous';

interface PromptInputProps {
  onStrategyGenerated?: (strategy: any, actions: any[]) => void;
}

export function PromptInput({ onStrategyGenerated }: PromptInputProps) {
  const [userInput, setUserInput] = useState('');
  const [sessionType, setSessionType] = useState<SessionType>('one-time');
  const [interval, setInterval] = useState(60); // minutes
  const [showSimulation, setShowSimulation] = useState(false);

  const { generateStrategy, simulate, execute, strategy, actions, clearStrategy } = useExecute();
  const { startSession } = useSessions();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    if (sessionType === 'autonomous') {
      // Start autonomous session
      await startSession.mutateAsync({
        userPrompt: userInput,
        checkIntervalMinutes: interval,
      });
      setUserInput('');
    } else {
      // Generate strategy for one-time execution
      await generateStrategy.mutateAsync(userInput);
      setShowSimulation(true);
      if (onStrategyGenerated) {
        onStrategyGenerated(strategy, actions);
      }
    }
  };

  const handleSimulate = async () => {
    await simulate.mutateAsync();
  };

  const handleExecute = async () => {
    await execute.mutateAsync();
    setShowSimulation(false);
    setUserInput('');
    clearStrategy();
  };

  const handleCancel = () => {
    setShowSimulation(false);
    clearStrategy();
  };

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <h2 className="text-xl font-bold mb-4 text-white">AI DeFi Agent</h2>

      {!showSimulation ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              What would you like to do?
            </label>
            <textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="e.g., Swap 0.1 AVAX to USDC, Supply 100 USDC to Aave, Copy trade wallet 0x123..."
              className="w-full bg-gray-800 text-white rounded-lg p-3 border border-gray-700 focus:border-blue-500 focus:outline-none min-h-[100px]"
              disabled={generateStrategy.isPending || startSession.isPending}
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Execution Mode
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSessionType('one-time')}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    sessionType === 'one-time'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  Execute Once
                </button>
                <button
                  type="button"
                  onClick={() => setSessionType('autonomous')}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                    sessionType === 'autonomous'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  Monitor & Execute
                </button>
              </div>
            </div>

            {sessionType === 'autonomous' && (
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Check Interval (minutes)
                </label>
                <input
                  type="number"
                  value={interval}
                  onChange={(e) => setInterval(parseInt(e.target.value) || 60)}
                  min="1"
                  max="1440"
                  className="w-full bg-gray-800 text-white rounded-lg p-2 border border-gray-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!userInput.trim() || generateStrategy.isPending || startSession.isPending}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generateStrategy.isPending || startSession.isPending
              ? 'Processing...'
              : sessionType === 'autonomous'
              ? 'Start Monitoring'
              : 'Generate Strategy'}
          </button>

          {(generateStrategy.error || startSession.error) && (
            <p className="text-red-400 text-sm">
              Error: {(generateStrategy.error as any)?.message || (startSession.error as any)?.message}
            </p>
          )}
        </form>
      ) : (
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="font-bold text-white mb-2">Generated Strategy</h3>
            {strategy && (
              <div className="text-gray-300 text-sm space-y-2">
                <p><strong>Type:</strong> {strategy.type}</p>
                <p><strong>Risk:</strong> {strategy.riskAssessment?.level || 'N/A'}</p>
                <p><strong>Description:</strong> {strategy.description}</p>
                {actions && actions.length > 0 && (
                  <div>
                    <p><strong>Actions:</strong></p>
                    <ul className="list-disc list-inside ml-4">
                      {actions.map((action: any, i: number) => (
                        <li key={i}>{action.type}: {action.description}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleSimulate}
              disabled={simulate.isPending}
              className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50"
            >
              {simulate.isPending ? 'Simulating...' : 'Simulate'}
            </button>
            <button
              onClick={handleExecute}
              disabled={execute.isPending}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50"
            >
              {execute.isPending ? 'Executing...' : 'Execute'}
            </button>
            <button
              onClick={handleCancel}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>

          {simulate.data && (
            <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-4">
              <h4 className="font-bold text-blue-400 mb-2">Simulation Results</h4>
              <pre className="text-xs text-gray-300 overflow-auto">
                {JSON.stringify(simulate.data, null, 2)}
              </pre>
            </div>
          )}

          {(simulate.error || execute.error) && (
            <p className="text-red-400 text-sm">
              Error: {(simulate.error as any)?.message || (execute.error as any)?.message}
            </p>
          )}

          {execute.data && (
            <div className="bg-green-900/20 border border-green-500 rounded-lg p-4">
              <h4 className="font-bold text-green-400 mb-2">✓ Execution Successful</h4>
              <p className="text-sm text-gray-300">
                Transaction Hash: {(execute.data as any)?.txHash || 'N/A'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
