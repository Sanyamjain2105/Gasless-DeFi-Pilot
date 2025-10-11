/**
 * Reasoning Agent - Specialized AI for complex analytical tasks
 * The main autonomous agent can delegate reasoning tasks here
 * This agent analyzes data, makes recommendations, and solves complex problems
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class ReasoningAgent {
  constructor() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Use a more powerful model for reasoning tasks
    this.model = genAI.getGenerativeModel({ 
      model: 'gemini-pro-latest',
      generationConfig: {
        temperature: 0.3, // Lower temperature for more analytical responses
        topP: 0.8,
        topK: 40,
      }
    });
    
    console.log('✅ Reasoning Agent initialized with Gemini Pro');
  }

  /**
   * Analyze portfolio and identify least liquid assets
   * @param {Object} portfolio - Complete portfolio data
   * @param {Array} liquidityData - Optional liquidity data from DEX
   * @returns {Promise<Object>} Analysis with least liquid asset identified
   */
  async findLeastLiquidAsset(portfolio, liquidityData = null) {
    try {
      console.log('🧠 Reasoning Agent: Analyzing portfolio liquidity...');

      const prompt = `You are a DeFi liquidity analyst. Analyze this portfolio and identify the LEAST LIQUID asset.

**PORTFOLIO:**
${JSON.stringify(portfolio, null, 2)}

${liquidityData ? `**DEX LIQUIDITY DATA:**
${JSON.stringify(liquidityData, null, 2)}` : ''}

**YOUR TASK:**
1. Analyze each asset's liquidity characteristics:
   - Trading volume (if available)
   - Pool depth/liquidity (if available)
   - Market cap and popularity
   - Ease of conversion to other assets

2. Consider these factors:
   - Native tokens (AVAX) are typically most liquid
   - Stablecoins (USDC, DAI) are highly liquid
   - Major tokens (WETH, WBTC) are liquid
   - Aave interest-bearing tokens (aTokens) require unwrapping first
   - Small-cap or exotic tokens are least liquid

3. Identify the LEAST LIQUID asset from the portfolio

**OUTPUT FORMAT (JSON only):**
{
  "leastLiquidAsset": {
    "symbol": "TOKEN_SYMBOL",
    "address": "0x...",
    "balance": "amount",
    "reason": "Why this is least liquid"
  },
  "liquidityRanking": [
    {"symbol": "TOKEN1", "liquidityScore": 10, "reason": "..."},
    {"symbol": "TOKEN2", "liquidityScore": 8, "reason": "..."}
  ],
  "recommendation": "What to do with this asset"
}

Return ONLY valid JSON, no markdown or extra text.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      // Clean response and parse JSON
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Least liquid asset identified:', analysis.leastLiquidAsset.symbol);
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }

  /**
   * Analyze and recommend best yield opportunity
   * @param {Object} portfolio - User's portfolio
   * @param {Array} aavePools - Aave pool data with APYs
   * @param {Array} dexPools - DEX pool data
   * @returns {Promise<Object>} Best yield opportunity
   */
  async findBestYieldOpportunity(portfolio, aavePools, dexPools = null) {
    try {
      console.log('🧠 Reasoning Agent: Finding best yield opportunity...');

      const prompt = `You are a DeFi yield optimizer. Analyze available opportunities and recommend the BEST yield strategy.

**USER'S PORTFOLIO:**
${JSON.stringify(portfolio, null, 2)}

**AAVE LENDING POOLS:**
${JSON.stringify(aavePools, null, 2)}

${dexPools ? `**DEX LIQUIDITY POOLS:**
${JSON.stringify(dexPools, null, 2)}` : ''}

**YOUR TASK:**
1. Consider user's idle assets that can earn yield
2. Compare APY rates across Aave lending pools
3. Consider safety (Aave is safer than exotic DEX pools)
4. Factor in gas costs vs returns
5. Recommend the SINGLE BEST opportunity

**OUTPUT FORMAT (JSON only):**
{
  "bestOpportunity": {
    "protocol": "Aave | TraderJoe | etc",
    "asset": "TOKEN_SYMBOL",
    "action": "supply | provide_liquidity | stake",
    "expectedAPY": "5.2%",
    "reason": "Why this is the best option",
    "riskLevel": "LOW | MEDIUM | HIGH"
  },
  "alternativeOptions": [
    {
      "protocol": "...",
      "asset": "...",
      "apy": "...",
      "reason": "..."
    }
  ],
  "recommendation": "Detailed recommendation for the user"
}

Return ONLY valid JSON, no markdown.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Best opportunity found:', analysis.bestOpportunity.asset, 'on', analysis.bestOpportunity.protocol);
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }

  /**
   * Analyze optimal swap path for converting assets
   * @param {string} fromToken - Source token
   * @param {string} toToken - Destination token
   * @param {string} amount - Amount to swap
   * @param {Object} marketData - Market and liquidity data
   * @returns {Promise<Object>} Optimal swap strategy
   */
  async analyzeOptimalSwapPath(fromToken, toToken, amount, marketData) {
    try {
      console.log('🧠 Reasoning Agent: Analyzing swap path...');

      const prompt = `You are a DeFi trading optimizer. Find the BEST swap path for this trade.

**SWAP REQUEST:**
From: ${fromToken} (amount: ${amount})
To: ${toToken}

**MARKET DATA:**
${JSON.stringify(marketData, null, 2)}

**YOUR TASK:**
1. Determine if direct swap is available and efficient
2. Consider multi-hop routes (e.g., TOKEN -> WAVAX -> USDC -> TARGET)
3. Compare slippage on different paths
4. Factor in gas costs for multi-hop vs direct
5. Recommend the OPTIMAL path

**OUTPUT FORMAT (JSON only):**
{
  "optimalPath": {
    "route": ["TOKEN1", "TOKEN2", "TOKEN3"],
    "expectedOutput": "amount after swap",
    "estimatedSlippage": "0.5%",
    "gasEstimate": "0.001 AVAX",
    "reason": "Why this path is optimal"
  },
  "alternativePaths": [
    {
      "route": ["..."],
      "expectedOutput": "...",
      "reason": "..."
    }
  ]
}

Return ONLY valid JSON.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Optimal path found:', analysis.optimalPath.route.join(' -> '));
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }

  /**
   * Analyze portfolio rebalancing needs
   * @param {Object} portfolio - Current portfolio
   * @param {Object} targetAllocation - Desired allocation percentages
   * @returns {Promise<Object>} Rebalancing strategy
   */
  async analyzeRebalancingNeeds(portfolio, targetAllocation = null) {
    try {
      console.log('🧠 Reasoning Agent: Analyzing rebalancing needs...');

      const prompt = `You are a portfolio manager. Analyze this portfolio and determine if rebalancing is needed.

**CURRENT PORTFOLIO:**
${JSON.stringify(portfolio, null, 2)}

${targetAllocation ? `**TARGET ALLOCATION:**
${JSON.stringify(targetAllocation, null, 2)}` : '**TARGET:** Balanced portfolio with risk diversification'}

**YOUR TASK:**
1. Calculate current allocation percentages
2. Identify over-weighted and under-weighted positions
3. Determine if rebalancing is needed (>10% deviation)
4. Recommend specific trades to rebalance
5. Consider gas costs vs benefit

**OUTPUT FORMAT (JSON only):**
{
  "needsRebalancing": true/false,
  "currentAllocation": [
    {"asset": "USDC", "percentage": 45, "target": 33, "deviation": +12}
  ],
  "rebalancingActions": [
    {
      "action": "swap",
      "from": "USDC",
      "to": "WETH",
      "amount": "1000",
      "reason": "Reduce USDC overweight"
    }
  ],
  "recommendation": "Overall recommendation"
}

Return ONLY valid JSON.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Rebalancing analysis complete. Needs rebalancing:', analysis.needsRebalancing);
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }

  /**
   * Generic reasoning task - handle ANY analytical question
   * @param {string} task - Description of the reasoning task
   * @param {Object} context - All relevant data for the task
   * @returns {Promise<Object>} Analysis result
   */
  async performReasoningTask(task, context) {
    try {
      console.log('🧠 Reasoning Agent: Performing custom task...');
      console.log('📋 Task:', task);

      const prompt = `You are an expert DeFi analyst with deep knowledge of:
- Portfolio management and optimization
- Liquidity analysis across DEXes
- Yield farming strategies
- Risk assessment
- Token economics and trading

**TASK:**
${task}

**CONTEXT DATA:**
${JSON.stringify(context, null, 2)}

**YOUR TASK:**
Analyze the context data and provide a comprehensive answer to the task.
Be specific, quantitative, and actionable.
Consider risks, costs, and benefits.

**OUTPUT FORMAT (JSON only):**
{
  "analysis": "Detailed analysis of the situation",
  "recommendation": "Clear actionable recommendation",
  "supportingData": {
    "key findings or calculations"
  },
  "risks": ["Risk 1", "Risk 2"],
  "nextSteps": ["Step 1", "Step 2"]
}

Return ONLY valid JSON, no markdown.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Reasoning task complete');
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }

  /**
   * Analyze copy trading opportunity
   * @param {Array} smartWallets - Top performing wallets
   * @param {Array} recentTrades - Recent trades from target wallet
   * @param {Object} userPortfolio - User's current portfolio
   * @returns {Promise<Object>} Copy trading analysis
   */
  async analyzeCopyTradingOpportunity(smartWallets, recentTrades, userPortfolio) {
    try {
      console.log('🧠 Reasoning Agent: Analyzing copy trading opportunity...');

      const prompt = `You are a copy trading analyst. Evaluate whether the user should mirror these trades.

**TOP SMART WALLETS:**
${JSON.stringify(smartWallets, null, 2)}

**RECENT TRADES FROM TARGET:**
${JSON.stringify(recentTrades, null, 2)}

**USER'S PORTFOLIO:**
${JSON.stringify(userPortfolio, null, 2)}

**YOUR TASK:**
1. Evaluate the smart wallet's performance and credibility
2. Analyze recent trades for profitability and risk
3. Check if user has sufficient assets to mirror trades
4. Assess if the trades align with user's portfolio strategy
5. Recommend whether to copy or wait

**OUTPUT FORMAT (JSON only):**
{
  "shouldCopy": true/false,
  "selectedWallet": {
    "address": "0x...",
    "score": 95,
    "reason": "Why this wallet"
  },
  "tradesToMirror": [
    {
      "from": "USDC",
      "to": "WETH",
      "amount": "1000",
      "expectedProfit": "+5%",
      "reason": "..."
    }
  ],
  "risks": ["Risk 1", "Risk 2"],
  "recommendation": "Copy now | Wait | Don't copy - detailed reason"
}

Return ONLY valid JSON.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Copy trading analysis complete. Should copy:', analysis.shouldCopy);
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }

  /**
   * Comprehensive portfolio health check
   * @param {Object} portfolio - Complete portfolio with Aave positions
   * @param {Object} marketData - Current market conditions
   * @returns {Promise<Object>} Health assessment and recommendations
   */
  async performHealthCheck(portfolio, marketData) {
    try {
      console.log('🧠 Reasoning Agent: Performing portfolio health check...');

      const prompt = `You are a DeFi risk analyst. Perform a comprehensive health check on this portfolio.

**PORTFOLIO:**
${JSON.stringify(portfolio, null, 2)}

**MARKET DATA:**
${JSON.stringify(marketData, null, 2)}

**YOUR TASK:**
1. Assess overall portfolio health (diversification, risk level)
2. Check Aave health factor and debt levels
3. Identify idle assets not earning yield
4. Spot over-concentration in single assets
5. Flag any immediate risks or opportunities

**OUTPUT FORMAT (JSON only):**
{
  "healthScore": 85,
  "riskLevel": "LOW | MEDIUM | HIGH",
  "findings": [
    {
      "category": "Diversification | Yield | Risk | Liquidity",
      "status": "GOOD | WARNING | CRITICAL",
      "message": "Detailed finding",
      "impact": "What this means"
    }
  ],
  "opportunities": [
    {
      "type": "Yield | Swap | Rebalance",
      "description": "...",
      "expectedBenefit": "..."
    }
  ],
  "urgentActions": ["Action 1 if any risks"],
  "recommendation": "Overall portfolio strategy recommendation"
}

Return ONLY valid JSON.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const analysis = JSON.parse(cleanResponse);
      
      console.log('✅ Health check complete. Score:', analysis.healthScore);
      return analysis;

    } catch (error) {
      console.error('❌ Reasoning Agent error:', error);
      throw new Error(`Reasoning Agent failed: ${error.message}`);
    }
  }
}

module.exports = ReasoningAgent;
