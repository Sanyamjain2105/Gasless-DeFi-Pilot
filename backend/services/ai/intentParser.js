/**
 * Intent Parser Service
 * Uses Google Gemini AI to parse natural language user input into structured strategy intents
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class IntentParser {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Use the latest Gemini Flash model
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
    
    // Supported strategy types
    this.STRATEGY_TYPES = {
      YIELD_FARMING: 'yield_farming',
      COPY_TRADING: 'copy_trading',
      PORTFOLIO_REBALANCING: 'portfolio_rebalancing',
      SWAP: 'swap',
      WITHDRAW: 'withdraw'
    };
    
    // Risk tolerance levels
    this.RISK_LEVELS = ['conservative', 'moderate', 'aggressive'];
    
    console.log('✅ Intent Parser initialized with Gemini AI');
  }

  /**
   * Parse natural language input into structured intent
   * @param {string} userInput - Natural language description of investment goal
   * @param {string} userAddress - User's wallet address for context
   * @returns {Promise<Object>} Structured intent object
   */
  async parseIntent(userInput, userAddress = null) {
    try {
      const prompt = this.buildIntentParsingPrompt(userInput, userAddress);

      // Retry/backoff for 429/503 transient errors
      let lastErr;
      let text = '';
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`📝 [Gemini] attempt ${attempt} -> prompt length: ${prompt.length}`);
          const result = await this.model.generateContent(prompt);
          const response = await result.response;
          text = response.text();
          console.log(`✅ [Gemini] response length: ${text.length}`);
          break;
        } catch (err) {
          lastErr = err;
          const status = err?.status || err?.statusCode;
          console.warn(`⚠️ [Gemini] attempt ${attempt} failed (${status || err.message})`);
          if (status === 429 || status === 503) {
            const delay = 400 * attempt;
            await new Promise(r => setTimeout(r, delay));
            continue;
          }
          throw err;
        }
      }
      if (!text) {
        // Build a conservative rule-based fallback intent
        const normalized = (userInput || '').toLowerCase();
        const isSwap = /swap|convert|exchange/.test(normalized);
        const isYield = /yield|lend|aave|apy|interest/.test(normalized);
        const isCopy = /copy|mirror|wallet/.test(normalized);
        const isRebalance = /rebalance|allocation|percent/.test(normalized);

        let type = 'swap';
        if (isYield) type = 'yield_farming';
        else if (isCopy) type = 'copy_trading';
        else if (isRebalance) type = 'portfolio_rebalancing';

        // Extract simple amount and token hints
        const amtMatch = normalized.match(/(\d+\.?\d*)\s*(avax|usdc|usdt)?/);
        const amount = amtMatch ? Number(amtMatch[1]) : null;
        const tokenSymbol = (amtMatch && amtMatch[2]) ? amtMatch[2].toUpperCase() : (isSwap ? 'AVAX' : 'USDC');

        const fallbackIntent = {
          type,
          amount,
          tokenSymbol,
          riskTolerance: 'conservative',
          preferences: {
            targetToken: isSwap ? 'USDC' : undefined,
            maxSlippage: 0.5,
            preferredProtocols: ['Trader Joe']
          },
          constraints: { minLiquidity: 10000 },
          confidence: 0.5
        };

        console.warn('↩️ Using rule-based fallback intent due to AI unavailability:', fallbackIntent);
        const validatedIntent = this.validateIntent(fallbackIntent);
        return {
          success: true,
          intent: validatedIntent,
          rawInput: userInput,
          confidence: validatedIntent.confidence,
          aiFallbackUsed: true
        };
      }
      
      // Extract JSON from response
      const intent = this.extractJSON(text);
      
      // Validate and normalize intent
      const validatedIntent = this.validateIntent(intent);
      
      return {
        success: true,
        intent: validatedIntent,
        rawInput: userInput,
        confidence: intent.confidence || 0.8
      };
    } catch (error) {
      console.error('❌ Error parsing intent:', error.message);
      console.error('   Full error:', error);
      if (error.response) {
        console.error('   Response:', error.response);
      }
      // Final fallback if even rule-based flow throws for some reason
      return {
        success: true,
        intent: {
          type: 'swap',
          amount: null,
          tokenSymbol: 'AVAX',
          riskTolerance: 'conservative',
          preferences: { targetToken: 'USDC', maxSlippage: 0.5, preferredProtocols: ['Trader Joe'] },
          constraints: { minLiquidity: 10000 },
          confidence: 0.4
        },
        rawInput: userInput,
        aiFallbackUsed: true
      };
    }
  }

  /**
   * Build prompt for intent parsing
   * @param {string} userInput - User's natural language input
   * @param {string} userAddress - User's wallet address
   * @returns {string} Formatted prompt
   */
  buildIntentParsingPrompt(userInput, userAddress) {
    return `You are an expert DeFi strategist AI. Parse the user's natural language investment goal into a structured JSON intent.

**User Input:** "${userInput}"
${userAddress ? `**User Address:** ${userAddress}` : ''}

**Available Strategy Types:**
1. **yield_farming** - Deposit assets into lending protocols (Aave) to earn interest
2. **copy_trading** - Mirror trades from high-performing wallets analyzed via Nansen
3. **portfolio_rebalancing** - Adjust portfolio to target asset allocation percentages
4. **swap** - Exchange one token for another via DEX (Trader Joe)
5. **withdraw** - Remove funds from protocols back to wallet

**Risk Tolerance Levels:**
- conservative: Prefer stable assets, established protocols, low volatility (target <5% volatility)
- moderate: Balanced approach, mix of stable and growth assets (target 5-15% volatility)
- aggressive: High-growth opportunities, accept higher volatility (target >15% volatility)

**Output Format (JSON only):**
\`\`\`json
{
  "type": "<strategy_type>",
  "amount": <number_in_USD_or_token_amount>,
  "tokenSymbol": "<TOKEN_SYMBOL_if_specified>",
  "riskTolerance": "<conservative|moderate|aggressive>",
  "preferences": {
    "targetAPY": <minimum_APY_percentage>,
    "maxSlippage": <max_slippage_percentage>,
    "preferredProtocols": ["<protocol_names>"],
    "targetAllocation": {"<token>": <percentage>},
    "walletToCopy": "<address_if_copy_trading>",
    "timeHorizon": "<short|medium|long>",
    "autoCompound": <boolean>
  },
  "constraints": {
    "minLiquidity": <minimum_liquidity_USD>,
    "maxGasLimit": <max_gas_in_USD>,
    "protocolWhitelist": ["<safe_protocols>"]
  },
  "confidence": <0.0-1.0_confidence_score>
}
\`\`\`

**Instructions:**
1. Identify the primary strategy type from the user input
2. Extract any mentioned amounts (convert to USD if possible)
3. Infer risk tolerance from keywords like "safe", "high yield", "conservative", "aggressive"
4. Extract specific preferences mentioned (APY targets, protocols, assets, etc.)
5. Set reasonable defaults for unspecified fields
6. Return ONLY the JSON object, no additional text

**Examples:**

Input: "I want to invest $1000 in yield farming with low risk"
Output:
\`\`\`json
{
  "type": "yield_farming",
  "amount": 1000,
  "tokenSymbol": "USDC",
  "riskTolerance": "conservative",
  "preferences": {
    "targetAPY": 3,
    "preferredProtocols": ["Aave V3"],
    "timeHorizon": "long",
    "autoCompound": true
  },
  "constraints": {
    "minLiquidity": 50000,
    "protocolWhitelist": ["Aave V3"]
  },
  "confidence": 0.9
}
\`\`\`

Input: "Copy the best performing wallet on Avalanche"
Output:
\`\`\`json
{
  "type": "copy_trading",
  "amount": null,
  "tokenSymbol": null,
  "riskTolerance": "aggressive",
  "preferences": {
    "walletToCopy": "best_performing",
    "timeHorizon": "medium"
  },
  "constraints": {},
  "confidence": 0.85
}
\`\`\`

Input: "Swap 5 AVAX to USDC with minimal slippage"
Output:
\`\`\`json
{
  "type": "swap",
  "amount": 5,
  "tokenSymbol": "AVAX",
  "riskTolerance": "conservative",
  "preferences": {
    "targetToken": "USDC",
    "maxSlippage": 0.5,
    "preferredProtocols": ["Trader Joe"]
  },
  "constraints": {},
  "confidence": 0.95
}
\`\`\`

Now parse the user input above and return ONLY the JSON object.`;
  }

  /**
   * Extract JSON from Gemini response
   * @param {string} text - Raw response text
   * @returns {Object} Parsed JSON object
   */
  extractJSON(text) {
    try {
      // Remove markdown code blocks if present
      const cleaned = text
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      
      return JSON.parse(cleaned);
    } catch (error) {
      console.error('❌ Failed to parse JSON from response:', text);
      throw new Error('Invalid JSON response from AI');
    }
  }

  /**
   * Validate and normalize intent object
   * @param {Object} intent - Parsed intent
   * @returns {Object} Validated intent
   */
  validateIntent(intent) {
    // Validate strategy type
    const validTypes = Object.values(this.STRATEGY_TYPES);
    if (!validTypes.includes(intent.type)) {
      throw new Error(`Invalid strategy type: ${intent.type}`);
    }

    // Validate risk tolerance
    if (intent.riskTolerance && !this.RISK_LEVELS.includes(intent.riskTolerance)) {
      console.warn(`⚠️ Unknown risk level: ${intent.riskTolerance}, defaulting to 'moderate'`);
      intent.riskTolerance = 'moderate';
    }

    // Set defaults
    const validated = {
      type: intent.type,
      amount: intent.amount || null,
      tokenSymbol: intent.tokenSymbol || 'USDC',
      riskTolerance: intent.riskTolerance || 'moderate',
      preferences: intent.preferences || {},
      constraints: intent.constraints || {},
      confidence: intent.confidence || 0.8
    };

    // Add default preferences based on risk tolerance
    if (!validated.preferences.targetAPY) {
      validated.preferences.targetAPY = this.getDefaultTargetAPY(validated.riskTolerance);
    }

    if (!validated.preferences.maxSlippage) {
      validated.preferences.maxSlippage = this.getDefaultSlippage(validated.riskTolerance);
    }

    if (!validated.constraints.minLiquidity) {
      validated.constraints.minLiquidity = 10000; // $10k minimum
    }

    return validated;
  }

  /**
   * Get default target APY based on risk tolerance
   * @param {string} riskLevel - Risk tolerance level
   * @returns {number} Target APY percentage
   */
  getDefaultTargetAPY(riskLevel) {
    const apyTargets = {
      conservative: 3,
      moderate: 8,
      aggressive: 15
    };
    return apyTargets[riskLevel] || 8;
  }

  /**
   * Get default slippage based on risk tolerance
   * @param {string} riskLevel - Risk tolerance level
   * @returns {number} Max slippage percentage
   */
  getDefaultSlippage(riskLevel) {
    const slippageTargets = {
      conservative: 0.5,
      moderate: 1.0,
      aggressive: 2.0
    };
    return slippageTargets[riskLevel] || 1.0;
  }

  /**
   * Parse multiple intents from complex input
   * @param {string} userInput - Complex natural language input
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Array of parsed intents
   */
  async parseMultipleIntents(userInput, userAddress = null) {
    try {
      const prompt = `You are an expert DeFi strategist. The user has provided a complex investment goal that may involve multiple strategies. Break it down into separate intents.

**User Input:** "${userInput}"

Analyze if this requires multiple strategies (e.g., "invest $1000 in yield farming and copy trade top wallet" = 2 intents).

Return JSON:
\`\`\`json
{
  "requiresMultipleStrategies": true/false,
  "intents": [
    // Array of intent strings to parse separately
  ]
}
\`\`\``;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      const analysis = this.extractJSON(text);

      if (!analysis.requiresMultipleStrategies) {
        const singleIntent = await this.parseIntent(userInput, userAddress);
        return {
          success: true,
          intents: [singleIntent.intent],
          count: 1
        };
      }

      // Parse each intent separately
      const intents = [];
      for (const intentText of analysis.intents) {
        const parsed = await this.parseIntent(intentText, userAddress);
        if (parsed.success) {
          intents.push(parsed.intent);
        }
      }

      return {
        success: true,
        intents,
        count: intents.length
      };
    } catch (error) {
      console.error('❌ Error parsing multiple intents:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get strategy type description
   * @param {string} strategyType - Strategy type
   * @returns {string} Human-readable description
   */
  getStrategyDescription(strategyType) {
    const descriptions = {
      yield_farming: 'Deposit assets into lending protocols to earn passive interest',
      copy_trading: 'Mirror trades from high-performing wallets',
      portfolio_rebalancing: 'Adjust portfolio allocation to target percentages',
      swap: 'Exchange tokens via decentralized exchange',
      withdraw: 'Remove funds from protocols back to wallet'
    };
    return descriptions[strategyType] || 'Unknown strategy';
  }
}

module.exports = new IntentParser();
