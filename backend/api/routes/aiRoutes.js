/**
 * AI Routes
 * REST API endpoints for AI-powered strategy generation
 */

const express = require('express');
const router = express.Router();
const intentParser = require('../../services/ai/intentParser');
const strategyPlanner = require('../../services/ai/strategyPlanner');

// Debug route
router.get('/test', (req, res) => {
  res.json({ message: 'AI routes are working!' });
});

/**
 * POST /api/ai/parse-intent
 * Parse natural language input into structured intent
 * 
 * Body:
 * {
 *   "userInput": "I want to invest $1000 in yield farming with low risk",
 *   "userAddress": "0x..." (optional)
 * }
 */
router.post('/parse-intent', async (req, res) => {
  try {
    const { userInput, userAddress } = req.body;

    if (!userInput) {
      return res.status(400).json({
        success: false,
        error: 'userInput is required'
      });
    }

    const result = await intentParser.parseIntent(userInput, userAddress);

    res.json(result);
  } catch (error) {
    console.error('Error parsing intent:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/ai/parse-multiple-intents
 * Parse complex input that may contain multiple strategies
 * 
 * Body:
 * {
 *   "userInput": "Invest $1000 in yield farming and copy the top wallet",
 *   "userAddress": "0x..." (optional)
 * }
 */
router.post('/parse-multiple-intents', async (req, res) => {
  try {
    const { userInput, userAddress } = req.body;

    if (!userInput) {
      return res.status(400).json({
        success: false,
        error: 'userInput is required'
      });
    }

    const result = await intentParser.parseMultipleIntents(userInput, userAddress);

    res.json(result);
  } catch (error) {
    console.error('Error parsing multiple intents:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/ai/generate-strategy
 * Generate complete DeFi strategy from intent
 * 
 * Body:
 * {
 *   "intent": {
 *     "type": "yield_farming",
 *     "amount": 1000,
 *     "tokenSymbol": "USDC",
 *     "riskTolerance": "conservative",
 *     ...
 *   },
 *   "userAddress": "0x..." (optional)
 * }
 */
router.post('/generate-strategy', async (req, res) => {
  try {
    const { intent, userAddress } = req.body;

    if (!intent || !intent.type) {
      return res.status(400).json({
        success: false,
        error: 'Valid intent object with type is required'
      });
    }

    const result = await strategyPlanner.generateStrategy(intent, userAddress);

    res.json(result);
  } catch (error) {
    console.error('Error generating strategy:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/ai/full-strategy
 * Complete flow: parse input → generate strategy
 * 
 * Body:
 * {
 *   "userInput": "I want to invest $1000 in yield farming with low risk",
 *   "userAddress": "0x..." (optional)
 * }
 */
router.post('/full-strategy', async (req, res) => {
  try {
    const { userInput, userAddress } = req.body;

    if (!userInput) {
      return res.status(400).json({
        success: false,
        error: 'userInput is required'
      });
    }

    // Step 1: Parse intent
    console.log('🤖 Parsing user input...');
  const intentResult = await intentParser.parseIntent(userInput, userAddress);

    if (!intentResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Failed to parse intent',
        details: intentResult.error
      });
    }

    // Step 2: Generate strategy
    console.log('📊 Generating strategy...');
    const strategyResult = await strategyPlanner.generateStrategy(
      intentResult.intent,
      userAddress
    );

    if (!strategyResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to generate strategy',
        details: strategyResult.error,
        intent: intentResult.intent
      });
    }

    // Return complete result
    res.json({
      success: true,
      userInput,
      intent: intentResult.intent,
      confidence: intentResult.confidence,
      intentAiFallbackUsed: !!intentResult.aiFallbackUsed,
      strategy: strategyResult.strategy,
      strategyAiFallbackUsed: !!strategyResult.strategy?.aiFallbackUsed,
      actions: strategyResult.actions,
      riskScore: strategyResult.riskScore,
      riskLevel: strategyResult.riskLevel,
      estimatedReturns: strategyResult.estimatedReturns,
      marketData: strategyResult.marketData
    });
  } catch (error) {
    console.error('Error in full strategy flow:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/ai/analyze-strategy
 * Analyze a user-provided strategy for risks and optimization
 * 
 * Body:
 * {
 *   "strategy": {
 *     "type": "yield_farming",
 *     "protocols": ["Aave"],
 *     "allocation": {"USDC": 1000}
 *   }
 * }
 */
router.post('/analyze-strategy', async (req, res) => {
  try {
    const { strategy } = req.body;

    if (!strategy) {
      return res.status(400).json({
        success: false,
        error: 'Strategy object is required'
      });
    }

    // Use Strategy Planner to analyze
    const analysis = await strategyPlanner.analyzeUserStrategy(strategy);

    res.json(analysis);
  } catch (error) {
    console.error('Error analyzing strategy:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/ai/strategy-types
 * Get list of supported strategy types with descriptions
 */
router.get('/strategy-types', (req, res) => {
  try {
    const strategyTypes = Object.values(intentParser.STRATEGY_TYPES).map(type => ({
      type,
      description: intentParser.getStrategyDescription(type),
      riskLevels: intentParser.RISK_LEVELS
    }));

    res.json({
      success: true,
      strategyTypes,
      totalTypes: strategyTypes.length
    });
  } catch (error) {
    console.error('Error fetching strategy types:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/ai/quick-analyze
 * Quick analysis of user input without full strategy generation
 * Returns just the parsed intent and basic feasibility check
 * 
 * Body:
 * {
 *   "userInput": "I want to invest $1000 in yield farming"
 * }
 */
router.post('/quick-analyze', async (req, res) => {
  try {
    const { userInput } = req.body;

    if (!userInput) {
      return res.status(400).json({
        success: false,
        error: 'userInput is required'
      });
    }

    // Parse intent only
    const intentResult = await intentParser.parseIntent(userInput);

    if (!intentResult.success) {
      return res.json(intentResult);
    }

    // Add quick feasibility check
    const feasibility = strategyPlanner.checkFeasibility(intentResult.intent);

    res.json({
      success: true,
      intent: intentResult.intent,
      confidence: intentResult.confidence,
      feasibility,
      nextStep: 'Call /api/ai/generate-strategy to get full action plan'
    });
  } catch (error) {
    console.error('Error in quick analyze:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
