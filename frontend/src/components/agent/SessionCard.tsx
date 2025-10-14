'use client';

import { useSessions } from '@/hooks/useSessions';

export function SessionCard() {
  const { sessions, isLoading, stopSession, pauseSession, resumeSession } = useSessions();

  if (isLoading) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold mb-4 text-white">Active Sessions</h2>
        <p className="text-gray-400">Loading sessions...</p>
      </div>
    );
  }

  const activeSessions = sessions?.sessions?.filter((s: any) => s.status === 'active') || [];

  if (activeSessions.length === 0) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold mb-4 text-white">Active Sessions</h2>
        <p className="text-gray-400">No active autonomous sessions</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <h2 className="text-xl font-bold mb-4 text-white">Active Sessions ({activeSessions.length})</h2>

      <div className="space-y-3">
        {activeSessions.map((session: any) => (
          <div key={session.sessionId} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="flex justify-between items-start mb-2">
              <div className="flex-1">
                <h3 className="font-medium text-white">{session.intent?.type || 'Unknown'}</h3>
                <p className="text-sm text-gray-400 mt-1">{session.userPrompt}</p>
              </div>
              <div className="flex gap-2">
                {session.status === 'active' ? (
                  <>
                    <button
                      onClick={() => pauseSession.mutate(session.sessionId)}
                      disabled={pauseSession.isPending}
                      className="px-3 py-1 text-xs bg-yellow-600 hover:bg-yellow-700 text-white rounded transition-colors"
                    >
                      Pause
                    </button>
                    <button
                      onClick={() => stopSession.mutate(session.sessionId)}
                      disabled={stopSession.isPending}
                      className="px-3 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                    >
                      Stop
                    </button>
                  </>
                ) : session.status === 'paused' ? (
                  <>
                    <button
                      onClick={() => resumeSession.mutate(session.sessionId)}
                      disabled={resumeSession.isPending}
                      className="px-3 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                    >
                      Resume
                    </button>
                    <button
                      onClick={() => stopSession.mutate(session.sessionId)}
                      disabled={stopSession.isPending}
                      className="px-3 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                    >
                      Stop
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 mt-2">
              <div>
                <span className="font-medium">Interval:</span> {session.checkIntervalMinutes || 60} min
              </div>
              <div>
                <span className="font-medium">Executions:</span> {session.executionHistory?.length || 0}
              </div>
              <div>
                <span className="font-medium">Started:</span>{' '}
                {new Date(session.createdAt).toLocaleString()}
              </div>
              <div>
                <span className="font-medium">Last Check:</span>{' '}
                {session.lastCheckTime ? new Date(session.lastCheckTime).toLocaleString() : 'N/A'}
              </div>
            </div>

            {session.executionHistory && session.executionHistory.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-700">
                <p className="text-xs font-medium text-gray-300 mb-2">Recent Executions:</p>
                <div className="space-y-1">
                  {session.executionHistory.slice(-3).reverse().map((exec: any, i: number) => (
                    <div key={i} className="text-xs text-gray-400">
                      <span className={exec.success ? 'text-green-400' : 'text-red-400'}>
                        {exec.success ? '✓' : '✗'}
                      </span>{' '}
                      {new Date(exec.timestamp).toLocaleTimeString()} - {exec.action || 'Unknown'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
