/**
 * Session Manager - Tracks all active autonomous AI sessions
 * Each session represents a user's ongoing strategy (copy trading, yield optimization, etc.)
 */

class SessionManager {
  constructor() {
    this.sessions = new Map(); // sessionId → session object
  }

  /**
   * Create a new autonomous session
   */
  createSession(userId, intent, config = {}) {
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const session = {
      id: sessionId,
      userId,
      type: intent.type,
      status: 'active', // active | paused | stopped
      config: {
        targetWallet: intent.preferences?.walletToCopy || config.targetWallet || null,
        amount: intent.amount || config.amount || null,
        tokenSymbol: intent.tokenSymbol || config.tokenSymbol || null,
        riskTolerance: intent.riskTolerance || 'moderate',
        checkInterval: config.checkInterval || 5 * 60 * 1000, // Default 5 minutes
        preferences: intent.preferences || {},
        ...config
      },
      context: {
        lastResult: null,
        lastError: null,
        initialState: null
      },
      metrics: {
        checksPerformed: 0,
        actionsExecuted: 0,
        tradesExecuted: 0,
        totalProfit: 0,
        totalGasSpent: 0,
        successRate: 100
      },
      history: [],
      createdAt: new Date().toISOString(),
      lastCheck: new Date().toISOString(),
      nextCheck: new Date(Date.now() + (config.checkInterval || 5 * 60 * 1000)).toISOString()
    };
    
    this.sessions.set(sessionId, session);
    console.log(`📝 Created session: ${sessionId} (Type: ${intent.type})`);
    
    return session;
  }

  /**
   * Get a session by ID
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * Update a session
   */
  updateSession(sessionId, updates) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // Merge updates
    Object.assign(session, updates);
    session.lastCheck = new Date().toISOString();
    
    return session;
  }

  /**
   * Update session metrics
   */
  updateMetrics(sessionId, metricUpdates) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    Object.assign(session.metrics, metricUpdates);
    session.metrics.checksPerformed = (session.metrics.checksPerformed || 0) + 1;
  }

  /**
   * Add entry to session history
   */
  addHistory(sessionId, entry) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    session.history.push({
      timestamp: new Date().toISOString(),
      ...entry
    });

    // Keep only last 100 history entries
    if (session.history.length > 100) {
      session.history = session.history.slice(-100);
    }
  }

  /**
   * Stop a session
   */
  stopSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'stopped';
      session.stoppedAt = new Date().toISOString();
      console.log(`🛑 Stopped session: ${sessionId}`);
    }
    return session;
  }

  /**
   * Pause a session
   */
  pauseSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'paused';
      session.pausedAt = new Date().toISOString();
      console.log(`⏸️  Paused session: ${sessionId}`);
    }
    return session;
  }

  /**
   * Resume a paused session
   */
  resumeSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session && session.status === 'paused') {
      session.status = 'active';
      session.resumedAt = new Date().toISOString();
      console.log(`▶️  Resumed session: ${sessionId}`);
    }
    return session;
  }

  /**
   * Get all sessions for a user
   */
  getUserSessions(userId) {
    return Array.from(this.sessions.values())
      .filter(s => s.userId === userId);
  }

  /**
   * Get all active sessions
   */
  getActiveSessions() {
    return Array.from(this.sessions.values())
      .filter(s => s.status === 'active');
  }

  /**
   * Get session summary
   */
  getSessionSummary(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    const runtime = Date.now() - new Date(session.createdAt).getTime();
    const runtimeMinutes = Math.floor(runtime / (1000 * 60));

    return {
      id: session.id,
      userId: session.userId,
      type: session.type,
      status: session.status,
      runtime: `${Math.floor(runtimeMinutes / 60)}h ${runtimeMinutes % 60}m`,
      runtimeMs: runtime,
      metrics: session.metrics,
      config: {
        checkIntervalMinutes: Math.floor(session.config.checkInterval / (1000 * 60)),
        ...session.config
      },
      lastCheck: session.lastCheck,
      nextCheck: session.nextCheck,
      recentHistory: session.history.slice(-5) // Last 5 actions
    };
  }

  /**
   * Get all sessions summary
   */
  getAllSessionsSummary(userId = null) {
    const sessions = userId 
      ? this.getUserSessions(userId)
      : Array.from(this.sessions.values());

    return sessions.map(s => this.getSessionSummary(s.id));
  }

  /**
   * Delete a session (cleanup)
   */
  deleteSession(sessionId) {
    const deleted = this.sessions.delete(sessionId);
    if (deleted) {
      console.log(`🗑️  Deleted session: ${sessionId}`);
    }
    return deleted;
  }

  /**
   * Get total number of sessions
   */
  getSessionCount() {
    return this.sessions.size;
  }

  /**
   * Get statistics
   */
  getStats() {
    const allSessions = Array.from(this.sessions.values());
    
    return {
      total: allSessions.length,
      active: allSessions.filter(s => s.status === 'active').length,
      paused: allSessions.filter(s => s.status === 'paused').length,
      stopped: allSessions.filter(s => s.status === 'stopped').length,
      byType: {
        copy_trading: allSessions.filter(s => s.type === 'copy_trading').length,
        yield_farming: allSessions.filter(s => s.type === 'yield_farming').length,
        portfolio_rebalancing: allSessions.filter(s => s.type === 'portfolio_rebalancing').length,
        swap: allSessions.filter(s => s.type === 'swap').length
      },
      totalActionsExecuted: allSessions.reduce((sum, s) => sum + s.metrics.actionsExecuted, 0),
      totalProfit: allSessions.reduce((sum, s) => sum + s.metrics.totalProfit, 0)
    };
  }
}

module.exports = new SessionManager();
