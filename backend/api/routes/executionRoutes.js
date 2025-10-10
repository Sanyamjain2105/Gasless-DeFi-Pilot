/**
 * Execution API Routes
 * Endpoints for executing DeFi strategies and monitoring transactions
 */

const express = require('express');
const router = express.Router();
const executionEngine = require('../../services/execution/executionEngine');
const strategyPlanner = require('../../services/ai/strategyPlanner');
const intentParser = require('../../services/ai/intentParser');

/**
 * GET /api/execute/test
 * Test route to verify execution service is working
 */
router.get('/test', (req, res) => {
  res.json({ 
    message: 'Execution routes are working!',
    wallet: executionEngine.getWalletAddress()
  });
});

/**
 * POST /api/execute/strategy
 * Execute a complete DeFi strategy
 * 
 * Body:
 * {
 *   "strategy": { ... },  // Strategy object from Strategy Planner
 *   "actions": [ ... ],   // Action array from Strategy Planner
 *   "userAddress": "0x..." (optional)
 * }
 */
router.post('/strategy', async (req, res) => {
  try {
    const { strategy, actions, userAddress } = req.body;

    if (!strategy || !actions) {
      return res.status(400).json({
        success: false,
        error: 'strategy and actions are required'
      });
    }

    console.log(`\n🚀 Executing strategy: ${strategy.title || strategy.type}`);

    const result = await executionEngine.executeStrategy(strategy, actions, userAddress);

    res.json(result);
  } catch (error) {
    console.error('Error executing strategy:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/execute/simulate
 * Simulate strategy execution (dry run, no actual transactions)
 * 
 * Body:
 * {
 *   "strategy": { ... },
 *   "actions": [ ... ],
 *   "userAddress": "0x..." (optional)
 * }
 */
router.post('/simulate', async (req, res) => {
  try {
    const { strategy, actions, userAddress } = req.body;

    if (!strategy || !actions) {
      return res.status(400).json({
        success: false,
        error: 'strategy and actions are required'
      });
    }

    const result = await executionEngine.simulateStrategy(strategy, actions, userAddress);

    res.json(result);
  } catch (error) {
    console.error('Error simulating strategy:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/execute/status/:txHash
 * Check transaction status
 */
router.get('/status/:txHash', async (req, res) => {
  try {
    const { txHash } = req.params;

    const status = await executionEngine.getTransactionStatus(txHash);

    res.json({
      success: true,
      txHash,
      ...status
    });
  } catch (error) {
    console.error('Error checking transaction status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/execute/wallet
 * Get wallet information
 */
router.get('/wallet', async (req, res) => {
  try {
    const address = executionEngine.getWalletAddress();
    const balance = await executionEngine.getWalletBalance();

    res.json({
      success: true,
      wallet: {
        address,
        balance: `${balance} AVAX`,
        network: 'Avalanche Fuji Testnet'
      }
    });
  } catch (error) {
    console.error('Error fetching wallet info:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/execute/full-flow
 * Complete flow: parse intent → generate strategy → simulate/execute
 * 
 * Body:
 * {
 *   "userInput": "I want to invest $1000 in yield farming",
 *   "executeImmediately": false (default: false, set true to execute)
 * }
 */
router.post('/full-flow', async (req, res) => {
  try {
    const { userInput, executeImmediately = false } = req.body;

    if (!userInput) {
      return res.status(400).json({
        success: false,
        error: 'userInput is required'
      });
    }

    console.log('\n🤖 Full execution flow starting...');
    console.log('  User input:', userInput);
    console.log('  Execute:', executeImmediately ? 'YES' : 'SIMULATE ONLY');

    // Step 1: Parse intent
    const intentResult = await intentParser.parseIntent(userInput);
    if (!intentResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Failed to parse intent',
        details: intentResult.error
      });
    }

    // Step 2: Generate strategy
    const strategyResult = await strategyPlanner.generateStrategy(intentResult.intent);
    if (!strategyResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to generate strategy',
        details: strategyResult.error,
        intent: intentResult.intent
      });
    }

    // Step 3: Execute or simulate
    let executionResult;
    if (executeImmediately) {
      console.log('  🚀 Executing strategy...');
      executionResult = await executionEngine.executeStrategy(
        strategyResult.strategy,
        strategyResult.actions
      );
    } else {
      console.log('  🔍 Simulating strategy...');
      executionResult = await executionEngine.simulateStrategy(
        strategyResult.strategy,
        strategyResult.actions
      );
    }

    // Return complete result
    res.json({
      success: true,
      userInput,
      intent: intentResult.intent,
      strategy: strategyResult.strategy,
      actions: strategyResult.actions,
      execution: executionResult,
      executed: executeImmediately,
      riskScore: strategyResult.riskScore,
      riskLevel: strategyResult.riskLevel
    });
  } catch (error) {
    console.error('Error in full execution flow:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
