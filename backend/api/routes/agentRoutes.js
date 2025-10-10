/**
 * Agent API Routes
 * Endpoints for starting, stopping, and monitoring autonomous AI sessions
 */

const express = require('express');
const router = express.Router();
const autonomousAgent = require('../../services/aiAgent/autonomousAgent');
const sessionManager = require('../../services/aiAgent/sessionManager');
const intentParser = require('../../services/ai/intentParser');

/**
 * GET /api/agent/test
 * Test route to verify agent service is working
 */
router.get('/test', (req, res) => {
  const status = autonomousAgent.getStatus();
  res.json({ 
    message: 'Autonomous Agent API is working!',
    ...status
  });
});

/**
 * POST /api/agent/start
 * Start a new autonomous session from user prompt
 * 
 * Body:
 * {
 *   "userAddress": "0x...",
 *   "userPrompt": "Copy trade from 0x9f8c...",
 *   "checkIntervalMinutes": 5 (optional)
 * }
 */
router.post('/start', async (req, res) => {
  try {
    const { userAddress, userPrompt, checkIntervalMinutes } = req.body;

    if (!userAddress || !userPrompt) {
      return res.status(400).json({
        success: false,
        error: 'userAddress and userPrompt are required'
      });
    }

    console.log(`\n🚀 Starting new autonomous session...`);
    console.log(`   User: ${userAddress}`);
    console.log(`   Prompt: "${userPrompt}"`);

    // Step 1: Parse intent from prompt
    console.log(`   Parsing intent...`);
    const intentResult = await intentParser.parseIntent(userPrompt);
    
    if (!intentResult.success) {
      console.error(`   ❌ Intent parsing failed:`, intentResult.error);
      return res.status(400).json({
        success: false,
        error: `Failed to parse intent: ${intentResult.error}`
      });
    }
    
    const intent = intentResult.intent;
    console.log(`   ✅ Parsed Intent: ${intent.type}`);

    // Step 2: Create session
    const session = sessionManager.createSession(userAddress, intent, {
      checkInterval: (checkIntervalMinutes || 5) * 60 * 1000,
      originalPrompt: userPrompt
    });

    // Step 3: Start autonomous monitoring
    await autonomousAgent.startSession(session.id);

    res.json({
      success: true,
      message: 'Autonomous session started',
      session: sessionManager.getSessionSummary(session.id)
    });
  } catch (error) {
    console.error('Error starting session:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/agent/stop/:sessionId
 * Stop an autonomous session
 */
router.post('/stop/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const stopped = autonomousAgent.stopSession(sessionId);
    
    if (stopped) {
      res.json({
        success: true,
        message: 'Session stopped',
        session: sessionManager.getSessionSummary(sessionId)
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Session not found or already stopped'
      });
    }
  } catch (error) {
    console.error('Error stopping session:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/agent/pause/:sessionId
 * Pause an autonomous session
 */
router.post('/pause/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const paused = autonomousAgent.pauseSession(sessionId);
    
    if (paused) {
      res.json({
        success: true,
        message: 'Session paused',
        session: sessionManager.getSessionSummary(sessionId)
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Session not found or already paused'
      });
    }
  } catch (error) {
    console.error('Error pausing session:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/agent/resume/:sessionId
 * Resume a paused session
 */
router.post('/resume/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    await autonomousAgent.resumeSession(sessionId);
    
    res.json({
      success: true,
      message: 'Session resumed',
      session: sessionManager.getSessionSummary(sessionId)
    });
  } catch (error) {
    console.error('Error resuming session:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/agent/sessions
 * Get all sessions (optionally filter by user)
 */
router.get('/sessions', (req, res) => {
  try {
    const { userAddress } = req.query;
    
    const sessions = userAddress
      ? sessionManager.getAllSessionsSummary(userAddress)
      : sessionManager.getAllSessionsSummary();

    res.json({
      success: true,
      count: sessions.length,
      sessions
    });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/agent/session/:sessionId
 * Get detailed session information
 */
router.get('/session/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = sessionManager.getSession(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }

    res.json({
      success: true,
      session
    });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/agent/status
 * Get autonomous agent status
 */
router.get('/status', (req, res) => {
  try {
    const agentStatus = autonomousAgent.getStatus();
    const stats = sessionManager.getStats();

    res.json({
      success: true,
      agent: agentStatus,
      sessions: stats
    });
  } catch (error) {
    console.error('Error fetching status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/agent/session/:sessionId
 * Delete a session (cleanup)
 */
router.delete('/session/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    
    // Stop first if running
    autonomousAgent.stopSession(sessionId);
    
    // Then delete
    const deleted = sessionManager.deleteSession(sessionId);
    
    if (deleted) {
      res.json({
        success: true,
        message: 'Session deleted'
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
