/**
 * Strategy Planner Service
 * Agentic AI that converts parsed intents into executable DeFi action plans
 * Uses real-time data from Aave, Trader Joe, Nansen, and market analytics
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const AaveService = require('../dataPipelines/aaveService');
const TraderJoeService = require('../dataPipelines/traderJoeService');
const fujiConfig = require('../../config/avalanche-fuji');
const NansenService = require('../dataPipelines/nansenService');
const CoinGeckoService = require('../dataPipelines/coinGeckoService');
const PortfolioService = require('../dataPipelines/portfolioService');

// Instantiate services
const aaveService = new AaveService();
const traderJoeService = new TraderJoeService();
const nansenService = new NansenService(process.env.NANSEN_API_KEY);
const coinGeckoService = new CoinGeckoService(process.env.COINGECKO_API_KEY);
const portfolioService = new PortfolioService();

class StrategyPlanner {
  constructor() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
    
    console.log('✅ Strategy Planner initialized with Gemini AI');
  }

  /**
   * Generate executable strategy from parsed intent
   * @param {Object} intent - Parsed intent from intentParser
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Complete strategy with actions
   */
  async generateStrategy(intent, userAddress = null) {
    try {
      console.log(`\n🤖 Generating strategy for: ${intent.type}`);
      
      // 🎯 FETCH USER'S COMPLETE PORTFOLIO FIRST!
      let userPortfolio = null;
      if (userAddress) {
        console.log(`💼 Fetching portfolio for ${userAddress}...`);
        try {
          userPortfolio = await portfolioService.getPortfolioForAI(userAddress);
          console.log(`✅ Portfolio loaded: ${userPortfolio.ownedAssets.length} assets`);
        } catch (error) {
          console.warn(`⚠️  Could not fetch portfolio: ${error.message}`);
        }
      }
      
      // Route to appropriate strategy generator
      switch (intent.type) {
        case 'yield_farming':
          return await this.generateYieldFarmingStrategy(intent, userAddress, userPortfolio);
        
        case 'copy_trading':
          return await this.generateCopyTradingStrategy(intent, userAddress, userPortfolio);
        
        case 'portfolio_rebalancing':
          return await this.generateRebalancingStrategy(intent, userAddress, userPortfolio);
        
        case 'swap':
          return await this.generateSwapStrategy(intent, userAddress, userPortfolio);
        
        case 'withdraw':
          return await this.generateWithdrawStrategy(intent, userAddress, userPortfolio);
        
        default:
          throw new Error(`Unknown strategy type: ${intent.type}`);
      }
    } catch (error) {
      console.error('❌ Error generating strategy:', error);
      return {
        success: false,
        error: error.message,
        intent
      };
    }
  }

  /**
   * Generate Yield Farming Strategy
   * Analyzes Aave pools and recommends best lending opportunities
   */
  async generateYieldFarmingStrategy(intent, userAddress) {
    console.log('📊 Fetching Aave pool data...');
    
    // Initialize Aave service first
    await aaveService.initialize();
    
    // Fetch real-time Aave data
    const allPools = await aaveService.getAllPoolRates();
    const yieldOpportunities = await aaveService.getBestYieldOpportunities(
      intent.preferences.targetAPY || 3
    );
    
    // Get market context
    const stableCoins = await coinGeckoService.getStableTokens();
    
    // Build context for AI
    const marketContext = {
      availablePools: yieldOpportunities.slice(0, 5), // Top 5 pools
      userAmount: intent.amount,
      userToken: intent.tokenSymbol,
      riskTolerance: intent.riskTolerance,
      targetAPY: intent.preferences.targetAPY,
      stableOptions: stableCoins.slice(0, 3).map(c => c.symbol)
    };
    
    // Generate strategy with AI
    const prompt = this.buildYieldFarmingPrompt(marketContext, intent);
    const yieldFallback = {
      title: 'Yield Farming Strategy',
      description: 'Supply a stablecoin to Aave V3 for low-risk yield.',
      selectedPool: marketContext.availablePools?.[0] || { asset: 'USDC', supplyAPY: 3, reason: 'Default low-risk' },
      expectedAPY: marketContext.availablePools?.[0]?.supplyAPY || 3,
      estimatedGas: '$3-5',
      reasoning: 'Fallback plan due to AI service unavailability'
    };
    const { data: strategyJSON, aiFallbackUsed } = await this.safeGenerateJSON(prompt, yieldFallback, 'yield_farming');
    
    // Build action sequence
    const actions = this.buildYieldFarmingActions(strategyJSON, intent);
    
    // Calculate risk score
    const riskScore = this.calculateRiskScore(strategyJSON, intent);
    
    return {
      success: true,
      strategy: {
        type: 'yield_farming',
        title: strategyJSON.title || 'Yield Farming Strategy',
        description: strategyJSON.description,
        targetPool: strategyJSON.selectedPool,
        expectedAPY: strategyJSON.expectedAPY,
        estimatedGasCost: strategyJSON.estimatedGas || '$2-5',
        timeHorizon: intent.preferences.timeHorizon || 'long',
        aiFallbackUsed: !!aiFallbackUsed
      },
      actions,
      riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      estimatedReturns: {
        daily: (intent.amount * strategyJSON.expectedAPY / 100 / 365).toFixed(2),
        monthly: (intent.amount * strategyJSON.expectedAPY / 100 / 12).toFixed(2),
        yearly: (intent.amount * strategyJSON.expectedAPY / 100).toFixed(2)
      },
      marketData: {
        totalPools: allPools.length,
        bestAPY: yieldOpportunities[0]?.supplyAPY || 0,
        averageAPY: this.calculateAverageAPY(allPools)
      }
    };
  }

  /**
   * Generate Copy Trading Strategy
   * Analyzes top wallets via Nansen and creates mirroring plan
   */
  async generateCopyTradingStrategy(intent, userAddress) {
    console.log('📊 Analyzing smart wallets...');
    
    // Mock top wallets since Nansen API doesn't have getTopWallets endpoint
    // In production, you'd aggregate data from multiple wallet analyses
    const mockTopWallets = [
      { address: '0x1234567890123456789012345678901234567890', score: 85, name: 'Top Trader #1' },
      { address: '0x2345678901234567890123456789012345678901', score: 82, name: 'Top Trader #2' },
      { address: '0x3456789012345678901234567890123456789012', score: 78, name: 'Top Trader #3' }
    ];
    
    // Select best wallet based on intent
    const targetWallet = intent.preferences.walletToCopy === 'best_performing' 
      ? mockTopWallets[0]
      : mockTopWallets.find(w => w.address === intent.preferences.walletToCopy) || mockTopWallets[0];
    
    // Analyze wallet holdings and recent trades
    const walletAnalysis = await nansenService.analyzeSmartWallet(targetWallet.address);
    
    // Build context for AI
    const context = {
      targetWallet: targetWallet.address,
      walletScore: walletAnalysis.score,
      topHoldings: walletAnalysis.holdings?.slice(0, 5) || [],
      recentTrades: walletAnalysis.recentActivity?.slice(0, 3) || [],
      profitability: walletAnalysis.profitability,
      userAmount: intent.amount || 'unspecified'
    };
    
    // Generate strategy with AI
    const prompt = this.buildCopyTradingPrompt(context, intent);
    const copyFallback = {
      title: 'Copy Trading Strategy',
      description: 'Mirror trades from a top wallet with conservative sizing.',
      tradesToCopy: [],
      expectedReturns: 'Varies with market conditions',
      riskWarnings: ['Timing risk', 'Slippage risk']
    };
    const { data: strategyJSON, aiFallbackUsed } = await this.safeGenerateJSON(prompt, copyFallback, 'copy_trading');
    
    // Build action sequence
    const actions = this.buildCopyTradingActions(strategyJSON, intent);
    
    const riskScore = 65; // Copy trading is inherently moderate-high risk
    
    return {
      success: true,
      strategy: {
        type: 'copy_trading',
        title: strategyJSON.title || 'Copy Trading Strategy',
        description: strategyJSON.description,
        targetWallet: targetWallet.address,
        walletScore: walletAnalysis.score,
        tradesToCopy: strategyJSON.tradesToCopy || [],
        aiFallbackUsed: !!aiFallbackUsed
      },
      actions,
      riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      estimatedReturns: {
        description: strategyJSON.expectedReturns || 'Varies based on wallet performance'
      },
      marketData: {
        walletProfitability: walletAnalysis.profitability,
        totalTrades: walletAnalysis.totalTrades || 0
      }
    };
  }

  /**
   * Generate Portfolio Rebalancing Strategy
   */
  async generateRebalancingStrategy(intent, userAddress) {
    console.log('📊 Analyzing portfolio allocation...');
    
    // Get current prices
    const avaxPrice = await traderJoeService.getAVAXPrice();
    const prices = {
      AVAX: avaxPrice,
      USDC: 1.0
    };
    
    // Build context
    const context = {
      targetAllocation: intent.preferences.targetAllocation,
      currentPrices: prices,
      userAddress: userAddress || 'unspecified'
    };
    
    // Generate strategy with AI
    const prompt = this.buildRebalancingPrompt(context, intent);
    const rebalanceFallback = {
      title: 'Portfolio Rebalancing',
      description: 'Shift a small portion into stablecoins to reduce volatility.',
      swapsRequired: []
    };
    const { data: strategyJSON, aiFallbackUsed } = await this.safeGenerateJSON(prompt, rebalanceFallback, 'portfolio_rebalancing');
    
    // Build action sequence
    const actions = this.buildRebalancingActions(strategyJSON, intent);
    
    const riskScore = 35; // Rebalancing is typically lower risk
    
    return {
      success: true,
      strategy: {
        type: 'portfolio_rebalancing',
        title: strategyJSON.title || 'Portfolio Rebalancing',
        description: strategyJSON.description,
        targetAllocation: intent.preferences.targetAllocation,
        swapsRequired: strategyJSON.swapsRequired || [],
        aiFallbackUsed: !!aiFallbackUsed
      },
      actions,
      riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      marketData: {
        currentPrices: prices
      }
    };
  }

  /**
   * Generate Swap Strategy
   */
  async generateSwapStrategy(intent, userAddress) {
    console.log(`🧭 Parsed intent: ${JSON.stringify(intent)}`);
    console.log('📊 Calculating swap route on Fuji...');

    // Map symbols to Fuji addresses, normalize AVAX -> WAVAX
    const mapSymbol = (sym) => {
      const S = (sym || '').toString().toUpperCase();
      if (S === 'AVAX') return fujiConfig.TOKENS.WAVAX;
      if (fujiConfig.TOKENS[S]) return fujiConfig.TOKENS[S];
      return fujiConfig.TOKENS.USDC; // safe default
    };

    const fromToken = mapSymbol(intent.tokenSymbol);
    const toToken = mapSymbol(intent.preferences?.targetToken || 'USDC');

    console.log(`🔗 From token address: ${fromToken}`);
    console.log(`🔗 To token address:   ${toToken}`);

    // Get quote - convert amount to string for ethers.js
    const amountStr = (intent.amount ?? '0.1').toString();
    let quote;
    try {
      quote = await traderJoeService.getSwapQuote(amountStr, [fromToken, toToken]);
      console.log(`✅ Quote: ${amountStr} ${intent.tokenSymbol} -> ${quote.amountOut} ${intent.preferences?.targetToken || 'USDC'}`);
    } catch (e) {
      console.error(`❌ Quote failed for ${intent.tokenSymbol}->${intent.preferences?.targetToken}: ${e.message}`);
      throw new Error(`Failed to quote swap on Fuji: ${e.message}`);
    }
    
    // Build context
    const context = {
      fromToken: intent.tokenSymbol,
      toToken: intent.preferences.targetToken,
      amount: intent.amount,
      quote: quote,
      maxSlippage: intent.preferences.maxSlippage
    };
    
    // Generate strategy with AI
    const prompt = this.buildSwapPrompt(context, intent);
    const swapFallback = {
      title: 'Token Swap',
      description: `Swap ${intent.amount} ${intent.tokenSymbol} to ${intent.preferences?.targetToken} on Trader Joe (legacy v2).`,
      priceImpact: 'Low',
      warnings: []
    };
    const { data: strategyJSON, aiFallbackUsed } = await this.safeGenerateJSON(prompt, swapFallback, 'swap');
    
    // Build action sequence
  const actions = this.buildSwapActions(strategyJSON, intent, quote);
    
    const riskScore = 25; // Swaps are typically low risk
    
    return {
      success: true,
      strategy: {
        type: 'swap',
        title: strategyJSON.title || 'Token Swap',
        description: strategyJSON.description,
        fromToken: intent.tokenSymbol,
        toToken: intent.preferences.targetToken,
        amount: intent.amount,
        expectedOutput: quote.amountOut,
        priceImpact: strategyJSON.priceImpact || 'Low',
        aiFallbackUsed: !!aiFallbackUsed
      },
      actions,
      riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      marketData: {
        currentPrice: quote.rate,
        liquidityAvailable: 'Sufficient'
      }
    };
  }

  /**
   * Generate Withdraw Strategy
   */
  async generateWithdrawStrategy(intent, userAddress) {
    // Simplified withdraw - just remove funds from protocol
    return {
      success: true,
      strategy: {
        type: 'withdraw',
        title: 'Withdraw Funds',
        description: 'Remove funds from lending protocol back to wallet'
      },
      actions: [
        {
          step: 1,
          action: 'withdraw',
          protocol: 'Aave V3',
          params: {
            asset: intent.tokenSymbol,
            amount: intent.amount
          }
        }
      ],
      riskScore: 10,
      riskLevel: 'Very Low'
    };
  }

  /**
   * Build Yield Farming AI Prompt
   */
  buildYieldFarmingPrompt(context, intent) {
    return `You are an expert DeFi yield farming strategist. Analyze the market data and create an optimal yield farming strategy.

**Available Pools:**
${JSON.stringify(context.availablePools, null, 2)}

**User Requirements:**
- Amount: $${context.userAmount} ${context.userToken}
- Risk Tolerance: ${context.riskTolerance}
- Target APY: ${context.targetAPY}%
- Time Horizon: ${intent.preferences.timeHorizon}

**Task:** Select the best pool and explain the strategy.

**Output Format (JSON only):**
\`\`\`json
{
  "title": "Yield Farming Strategy Title",
  "description": "2-3 sentence explanation of the strategy",
  "selectedPool": {
    "asset": "USDC",
    "supplyAPY": 5.2,
    "reason": "Why this pool was selected"
  },
  "expectedAPY": 5.2,
  "estimatedGas": "$3-5",
  "reasoning": "Detailed explanation of pool selection"
}
\`\`\`

Return ONLY the JSON object.`;
  }

  /**
   * Build Copy Trading AI Prompt
   */
  buildCopyTradingPrompt(context, intent) {
    return `You are an expert DeFi copy trading strategist. Analyze the target wallet and create a mirroring strategy.

**Target Wallet:**
- Address: ${context.targetWallet}
- Score: ${context.walletScore}/100
- Profitability: ${context.profitability || 'High'}

**Recent Activity:**
${JSON.stringify(context.recentTrades, null, 2)}

**Task:** Create a copy trading plan.

**Output Format (JSON only):**
\`\`\`json
{
  "title": "Copy Trading Strategy Title",
  "description": "Explanation of the copy trading approach",
  "tradesToCopy": [
    {"action": "swap", "from": "AVAX", "to": "USDC", "reason": "Why copy this"}
  ],
  "expectedReturns": "Expected return description",
  "riskWarnings": ["Risk 1", "Risk 2"]
}
\`\`\`

Return ONLY the JSON object.`;
  }

  /**
   * Build Rebalancing AI Prompt
   */
  buildRebalancingPrompt(context, intent) {
    return `Create a portfolio rebalancing strategy.

**Target Allocation:** ${JSON.stringify(context.targetAllocation)}
**Current Prices:** ${JSON.stringify(context.currentPrices)}

**Output Format (JSON only):**
\`\`\`json
{
  "title": "Portfolio Rebalancing",
  "description": "How to achieve target allocation",
  "swapsRequired": [
    {"from": "AVAX", "to": "USDC", "percentage": 25}
  ]
}
\`\`\`

Return ONLY the JSON object.`;
  }

  /**
   * Build Swap AI Prompt
   */
  buildSwapPrompt(context, intent) {
    return `Create a token swap strategy.

**Swap Details:**
- From: ${context.amount} ${context.fromToken}
- To: ${context.toToken}
- Quote: ${context.quote.expectedOutput} ${context.toToken}
- Max Slippage: ${context.maxSlippage}%

**Output Format (JSON only):**
\`\`\`json
{
  "title": "Token Swap",
  "description": "Swap execution plan",
  "priceImpact": "Low/Medium/High",
  "warnings": []
}
\`\`\`

Return ONLY the JSON object.`;
  }

  /**
   * Build action sequence for yield farming
   */
  buildYieldFarmingActions(strategy, intent) {
    return [
      {
        step: 1,
        action: 'approve',
        protocol: 'Aave V3',
        description: `Approve ${intent.tokenSymbol} spending`,
        params: {
          token: intent.tokenSymbol,
          spender: 'Aave V3 Pool',
          amount: intent.amount
        },
        estimatedGas: '$1-2'
      },
      {
        step: 2,
        action: 'supply',
        protocol: 'Aave V3',
        description: `Supply ${intent.amount} ${intent.tokenSymbol} to earn ${strategy.expectedAPY}% APY`,
        params: {
          asset: intent.tokenSymbol,
          amount: intent.amount,
          onBehalfOf: 'user'
        },
        estimatedGas: '$2-3'
      }
    ];
  }

  /**
   * Build action sequence for copy trading
   */
  buildCopyTradingActions(strategy, intent) {
    const actions = [];
    
    strategy.tradesToCopy?.forEach((trade, index) => {
      actions.push({
        step: index + 1,
        action: 'swap',
        protocol: 'Trader Joe',
        description: `Copy trade: ${trade.action} ${trade.from} → ${trade.to}`,
        params: {
          fromToken: trade.from,
          toToken: trade.to,
          amount: 'proportional'
        },
        estimatedGas: '$2-4'
      });
    });
    
    return actions.length > 0 ? actions : [
      {
        step: 1,
        action: 'monitor',
        description: 'Monitor wallet for new trades to copy',
        params: { wallet: strategy.targetWallet }
      }
    ];
  }

  /**
   * Build action sequence for rebalancing
   */
  buildRebalancingActions(strategy, intent) {
    const actions = [];
    
    strategy.swapsRequired?.forEach((swap, index) => {
      actions.push({
        step: index + 1,
        action: 'swap',
        protocol: 'Trader Joe',
        description: `Swap ${swap.percentage}% from ${swap.from} to ${swap.to}`,
        params: swap,
        estimatedGas: '$2-4'
      });
    });
    
    return actions;
  }

  /**
   * Build action sequence for swap
   */
  buildSwapActions(strategy, intent, quote) {
    return [
      {
        step: 1,
        action: 'approve',
        protocol: 'Trader Joe',
        description: `Approve ${intent.tokenSymbol} spending`,
        params: {
          token: intent.tokenSymbol,
          spender: 'Trader Joe Router',
          amount: intent.amount
        },
        estimatedGas: '$1-2'
      },
      {
        step: 2,
        action: 'swap',
        protocol: 'Trader Joe',
        description: `Swap ${intent.amount} ${intent.tokenSymbol} for ${quote.expectedOutput} ${intent.preferences.targetToken}`,
        params: {
          fromToken: intent.tokenSymbol,
          toToken: intent.preferences.targetToken,
          amountIn: intent.amount,
          minAmountOut: quote.minOutput,
          slippageTolerance: intent.preferences.maxSlippage
        },
        estimatedGas: '$2-3'
      }
    ];
  }

  /**
   * Calculate risk score (0-100)
   */
  calculateRiskScore(strategy, intent) {
    let score = 0;
    
    // Risk tolerance baseline
    const riskBaseline = {
      conservative: 20,
      moderate: 50,
      aggressive: 75
    };
    score += riskBaseline[intent.riskTolerance] || 50;
    
    // Adjust based on strategy type
    if (intent.type === 'yield_farming') {
      score -= 10; // Lending is relatively safe
    } else if (intent.type === 'copy_trading') {
      score += 15; // Higher risk
    } else if (intent.type === 'swap') {
      score -= 20; // Swaps are low risk
    }
    
    // Protocol risk
    const safeProtocols = ['Aave V3', 'Compound', 'Curve'];
    if (intent.preferences.preferredProtocols?.some(p => safeProtocols.includes(p))) {
      score -= 5;
    }
    
    // Clamp between 0-100
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Get risk level label
   */
  getRiskLevel(score) {
    if (score < 30) return 'Low';
    if (score < 50) return 'Moderate';
    if (score < 70) return 'High';
    return 'Very High';
  }

  /**
   * Calculate average APY from pools
   */
  calculateAverageAPY(pools) {
    if (!pools || pools.length === 0) return 0;
    const sum = pools.reduce((acc, pool) => acc + (pool.supplyAPY || 0), 0);
    return (sum / pools.length).toFixed(2);
  }

  /**
   * Extract JSON from AI response
   */
  extractJSON(text) {
    try {
      const cleaned = text
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      return JSON.parse(cleaned);
    } catch (error) {
      console.error('❌ Failed to parse JSON from AI response:', text);
      // Return default structure
      return {
        title: 'DeFi Strategy',
        description: 'Strategy generated successfully',
        expectedAPY: 5
      };
    }
  }

  // Safely call Gemini with retries and a fallback JSON; returns { data, aiFallbackUsed }
  async safeGenerateJSON(prompt, fallbackObject, label = 'ai') {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await this.model.generateContent(prompt);
        const response = await result.response;
        return { data: this.extractJSON(response.text()), aiFallbackUsed: false };
      } catch (error) {
        const status = error?.status || error?.code || 'unknown';
        const statusText = error?.statusText || '';
        console.warn(`⚠️ Gemini error (${label}) attempt ${attempt}/${maxAttempts}: ${status} ${statusText} ${error?.message}`);
        if (attempt === maxAttempts) {
          console.warn(`↩️ Using fallback JSON for ${label} after ${maxAttempts} failed attempts.`);
          return { data: fallbackObject, aiFallbackUsed: true };
        }
        const delayMs = 500 * Math.pow(2, attempt - 1);
        await new Promise((res) => setTimeout(res, delayMs));
      }
    }
    return { data: fallbackObject, aiFallbackUsed: true };
  }

  /**
   * Check feasibility of intent
   * Quick validation without full strategy generation
   */
  checkFeasibility(intent) {
    const feasibility = {
      feasible: true,
      warnings: [],
      recommendations: []
    };

    // Check amount
    if (intent.amount && intent.amount < 10) {
      feasibility.warnings.push('Amount very low - gas costs may exceed returns');
    }

    // Check strategy type support
    const supportedTypes = ['yield_farming', 'swap', 'copy_trading', 'portfolio_rebalancing'];
    if (!supportedTypes.includes(intent.type)) {
      feasibility.feasible = false;
      feasibility.warnings.push(`Strategy type '${intent.type}' not yet supported`);
    }

    // Check risk alignment
    if (intent.riskTolerance === 'conservative' && intent.preferences?.targetAPY > 15) {
      feasibility.warnings.push('High APY target conflicts with conservative risk tolerance');
      feasibility.recommendations.push('Consider moderate risk tolerance or lower APY target');
    }

    return feasibility;
  }

  /**
   * Analyze user-provided strategy
   * Used by /api/ai/analyze-strategy endpoint
   */
  async analyzeUserStrategy(strategy) {
    try {
      const prompt = `Analyze this DeFi strategy for risks and optimization opportunities:

**Strategy:**
${JSON.stringify(strategy, null, 2)}

**Analysis Required:**
1. Risk Assessment (0-100 score)
2. Potential vulnerabilities
3. Optimization suggestions
4. Protocol security ratings
5. Market conditions impact

Return JSON only:
\`\`\`json
{
  "riskScore": <0-100>,
  "riskLevel": "<Low|Medium|High>",
  "vulnerabilities": ["<list_of_risks>"],
  "optimizations": ["<list_of_improvements>"],
  "protocolRatings": {"<protocol>": "<rating>"},
  "marketImpact": "<assessment>",
  "recommendation": "<proceed|modify|avoid>"
}
\`\`\``;

      const analyzeFallback = {
        riskScore: 40,
        riskLevel: 'Moderate',
        vulnerabilities: ['AI service unavailable; generic analysis used'],
        optimizations: [],
        protocolRatings: {},
        marketImpact: 'Neutral',
        recommendation: 'proceed'
      };
  const { data: analysis, aiFallbackUsed } = await this.safeGenerateJSON(prompt, analyzeFallback, 'analyze_strategy');

      return {
        success: true,
  analysis: { ...analysis, aiFallbackUsed: !!aiFallbackUsed },
        originalStrategy: strategy
      };
    } catch (error) {
      console.error('❌ Error analyzing strategy:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new StrategyPlanner();
