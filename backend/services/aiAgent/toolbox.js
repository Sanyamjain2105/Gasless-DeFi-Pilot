/**
 * Toolbox - Registry of all tools available to the autonomous AI agent
 * The AI can call any of these tools to fetch data or execute actions
 */

class Toolbox {
  constructor() {
    // Lazy-load services to avoid circular dependencies
    this.services = {
      nansen: null,
      coinGecko: null,
      dexScreener: null,
      aave: null,
      traderJoe: null,
      intentParser: null,
      strategyPlanner: null,
      executionEngine: null,
      portfolio: null,  // 🎯 Portfolio Service
      reasoningAgent: null  // 🧠 NEW: Reasoning Agent for complex analysis
    };

    // Tool definitions
    this.tools = {
      // ============================================
      // NANSEN TOOLS (Wallet Analytics)
      // ============================================
      'fetch_wallet_balance': {
        name: 'fetch_wallet_balance',
        description: 'Get current token balances for a wallet address',
        category: 'data',
        params: { 
          address: 'string (wallet address)',
          chain: 'string (default: avalanche)'
        },
        execute: async (params) => {
          const service = this.getNansenService();
          return await service.getCurrentBalance(params.address, params.chain || 'avalanche');
        }
      },

      'fetch_wallet_transactions': {
        name: 'fetch_wallet_transactions',
        description: 'Get recent transactions for a wallet to detect new trades',
        category: 'data',
        params: { 
          address: 'string (wallet address)',
          chain: 'string (default: avalanche)',
          limit: 'number (default: 20)'
        },
        execute: async (params) => {
          const service = this.getNansenService();
          // Handle both 'address' and 'wallet_address' for flexibility
          const address = params.address || params.wallet_address;
          if (!address) {
            throw new Error('Address parameter is required');
          }
          return await service.getTransactions(
            address, 
            params.chain || 'avalanche',
            params.limit || 20
          );
        }
      },

      'analyze_smart_wallet': {
        name: 'analyze_smart_wallet',
        description: 'Analyze wallet to get smart money score (0-100) and metrics',
        category: 'data',
        params: { address: 'string (wallet address)' },
        execute: async (params) => {
          const service = this.getNansenService();
          return await service.analyzeSmartWallet(params.address);
        }
      },

      'get_defi_holdings': {
        name: 'get_defi_holdings',
        description: 'Get DeFi protocol positions for a wallet',
        category: 'data',
        params: { 
          address: 'string (wallet address)',
          chain: 'string (default: avalanche)'
        },
        execute: async (params) => {
          const service = this.getNansenService();
          return await service.getDeFiHoldings(params.address, params.chain || 'avalanche');
        }
      },

      'find_top_smart_wallets': {
        name: 'find_top_smart_wallets',
        description: 'Find and rank top performing smart money wallets on Avalanche. Returns sorted list with scores.',
        category: 'data',
        params: { 
          limit: 'number (default: 5, max: 10) - how many top wallets to return'
        },
        execute: async (params) => {
          // Sample of known high-activity Avalanche wallets
          const sampleWallets = [
            '0x9f8c163cBA728e99993ABe7495F06c0A3c8Ac8b9', // Known whale
            '0x1111111111111111111111111111111111111111',
            '0x2222222222222222222222222222222222222222',
            '0x3333333333333333333333333333333333333333',
            '0x4444444444444444444444444444444444444444',
            '0x5555555555555555555555555555555555555555',
            '0x6666666666666666666666666666666666666666',
            '0x7777777777777777777777777777777777777777',
            '0x8888888888888888888888888888888888888888',
            '0x9999999999999999999999999999999999999999'
          ];
          
          const service = this.getNansenService();
          const limit = Math.min(params.limit || 5, 10);
          const topWallets = await service.findTopWallets(sampleWallets.slice(0, limit));
          
          return {
            count: topWallets.length,
            wallets: topWallets.map(w => ({
              address: w.address,
              score: w.score,
              tier: w.tier,
              totalValue: w.metrics?.totalValue || 0,
              profitLoss: w.metrics?.profitLoss || 0,
              transactionCount: w.metrics?.transactionCount || 0
            }))
          };
        }
      },

      // ============================================
      // COINGECKO TOOLS (Market Data)
      // ============================================
      'get_trending_tokens': {
        name: 'get_trending_tokens',
        description: 'Get top trending tokens by trading volume',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getCoinGeckoService();
          return await service.getTrendingCoins();
        }
      },

      'get_token_price': {
        name: 'get_token_price',
        description: 'Get current price for specific tokens',
        category: 'data',
        params: { 
          tokenIds: 'array of string (coingecko token IDs)'
        },
        execute: async (params) => {
          const service = this.getCoinGeckoService();
          return await service.getSimplePrices(params.tokenIds);
        }
      },

      'get_high_momentum_tokens': {
        name: 'get_high_momentum_tokens',
        description: 'Get tokens with high price momentum (>5% gain)',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getCoinGeckoService();
          return await service.getHighMomentumTokens();
        }
      },

      // ============================================
      // DEXSCREENER TOOLS (DEX Analytics)
      // ============================================
      'get_high_volume_pairs': {
        name: 'get_high_volume_pairs',
        description: 'Get DEX pairs with high 24h volume (>$100k)',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getDexScreenerService();
          return await service.getHighVolumePairs();
        }
      },

      'get_new_pairs': {
        name: 'get_new_pairs',
        description: 'Get newly created DEX pairs (last 7 days)',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getDexScreenerService();
          return await service.getNewPairs();
        }
      },

      'get_best_liquidity_pools': {
        name: 'get_best_liquidity_pools',
        description: 'Get DEX pairs with highest liquidity',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getDexScreenerService();
          return await service.getBestLiquidityPools();
        }
      },

      // ============================================
      // AAVE TOOLS (Lending Protocol)
      // ============================================
      'get_aave_pools': {
        name: 'get_aave_pools',
        description: 'Get all Aave V3 lending pools with APY rates',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getAaveService();
          return await service.getAllPoolRates();
        }
      },

      'get_best_yield_opportunities': {
        name: 'get_best_yield_opportunities',
        description: 'Get Aave pools sorted by highest supply APY',
        category: 'data',
        params: {},
        execute: async () => {
          const service = this.getAaveService();
          await service.initialize(); // Initialize first
          return await service.getBestYieldOpportunities();
        }
      },

      'get_user_aave_position': {
        name: 'get_user_aave_position',
        description: 'Get user\'s current Aave position (collateral, debt, health factor)',
        category: 'data',
        params: { address: 'string (wallet address)' },
        execute: async (params) => {
          const service = this.getAaveService();
          return await service.getUserAccountData(params.address);
        }
      },

      // ============================================
      // 🎯 PORTFOLIO TOOLS (Complete Wallet View)
      // ============================================
      'get_complete_portfolio': {
        name: 'get_complete_portfolio',
        description: '🎯 GET COMPLETE PORTFOLIO - Shows ALL assets: AVAX, tokens, Aave positions, debt, health factor. USE THIS FIRST before making any strategy!',
        category: 'portfolio',
        params: { address: 'string (wallet address)' },
        execute: async (params) => {
          const service = this.getPortfolioService();
          return await service.getCompletePortfolio(params.address);
        }
      },

      'get_portfolio_for_ai': {
        name: 'get_portfolio_for_ai',
        description: 'Get portfolio in AI-friendly format (simplified view of all assets and positions)',
        category: 'portfolio',
        params: { address: 'string (wallet address)' },
        execute: async (params) => {
          const service = this.getPortfolioService();
          return await service.getPortfolioForAI(params.address);
        }
      },

      // ============================================
      // TRADER JOE TOOLS (DEX)
      // ============================================
      'get_swap_quote': {
        name: 'get_swap_quote',
        description: 'Get quote for token swap on Trader Joe',
        category: 'data',
        params: {
          tokenIn: 'string (token address)',
          tokenOut: 'string (token address)',
          amountIn: 'string (amount to swap)'
        },
        execute: async (params) => {
          const service = this.getTraderJoeService();
          const path = [params.tokenIn, params.tokenOut];
          return await service.getSwapQuote(params.amountIn, path);
        }
      },

      // ============================================
      // STRATEGY TOOLS (AI Planning)
      // ============================================
      'parse_intent': {
        name: 'parse_intent',
        description: 'Parse natural language into structured intent',
        category: 'ai',
        params: { userInput: 'string (natural language prompt)' },
        execute: async (params) => {
          const service = this.getIntentParserService();
          return await service.parseIntent(params.userInput);
        }
      },

      'generate_strategy': {
        name: 'generate_strategy',
        description: 'Generate executable strategy from intent',
        category: 'ai',
        params: { 
          intent: 'object (parsed intent)',
          userAddress: 'string (wallet address)'
        },
        execute: async (params) => {
          const service = this.getStrategyPlannerService();
          return await service.generateStrategy(params.intent, params.userAddress);
        }
      },

      // ============================================
      // EXECUTION TOOLS (Blockchain Actions)
      // ============================================
      'execute_strategy': {
        name: 'execute_strategy',
        description: 'Execute a DeFi strategy on blockchain',
        category: 'execution',
        params: {
          strategy: 'object (strategy object)',
          actions: 'array (action array)',
          userAddress: 'string (optional wallet address)'
        },
        execute: async (params) => {
          const service = this.getExecutionEngineService();
          return await service.executeStrategy(
            params.strategy,
            params.actions,
            params.userAddress
          );
        }
      },

      'simulate_strategy': {
        name: 'simulate_strategy',
        description: 'Simulate strategy execution without actual transactions',
        category: 'execution',
        params: {
          strategy: 'object (strategy object)',
          actions: 'array (action array)',
          userAddress: 'string (optional wallet address)'
        },
        execute: async (params) => {
          const service = this.getExecutionEngineService();
          return await service.simulateStrategy(
            params.strategy,
            params.actions,
            params.userAddress
          );
        }
      },

      // ============================================
      // 🧠 REASONING AGENT TOOLS (Complex Analysis)
      // ============================================
      'find_least_liquid_asset': {
        name: 'find_least_liquid_asset',
        description: '🧠 AI analyzes portfolio to identify the LEAST LIQUID asset (hardest to sell/convert)',
        category: 'reasoning',
        params: {
          portfolio: 'object (portfolio data)',
          liquidityData: 'object (optional DEX liquidity data)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.findLeastLiquidAsset(params.portfolio, params.liquidityData);
        }
      },

      'find_best_yield_opportunity': {
        name: 'find_best_yield_opportunity',
        description: '🧠 AI analyzes available yield opportunities and recommends the BEST one',
        category: 'reasoning',
        params: {
          portfolio: 'object (user portfolio)',
          aavePools: 'array (Aave pool data)',
          dexPools: 'array (optional DEX pools)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.findBestYieldOpportunity(params.portfolio, params.aavePools, params.dexPools);
        }
      },

      'analyze_optimal_swap_path': {
        name: 'analyze_optimal_swap_path',
        description: '🧠 AI finds the BEST swap route considering slippage, gas, and liquidity',
        category: 'reasoning',
        params: {
          fromToken: 'string (source token)',
          toToken: 'string (destination token)',
          amount: 'string (amount to swap)',
          marketData: 'object (market and liquidity data)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.analyzeOptimalSwapPath(
            params.fromToken,
            params.toToken,
            params.amount,
            params.marketData
          );
        }
      },

      'analyze_rebalancing_needs': {
        name: 'analyze_rebalancing_needs',
        description: '🧠 AI analyzes if portfolio needs rebalancing and recommends specific trades',
        category: 'reasoning',
        params: {
          portfolio: 'object (current portfolio)',
          targetAllocation: 'object (optional target allocation)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.analyzeRebalancingNeeds(params.portfolio, params.targetAllocation);
        }
      },

      'analyze_copy_trading_opportunity': {
        name: 'analyze_copy_trading_opportunity',
        description: '🧠 AI evaluates whether to copy trades from smart wallets',
        category: 'reasoning',
        params: {
          smartWallets: 'array (top performing wallets)',
          recentTrades: 'array (recent trades)',
          userPortfolio: 'object (user portfolio)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.analyzeCopyTradingOpportunity(
            params.smartWallets,
            params.recentTrades,
            params.userPortfolio
          );
        }
      },

      'perform_health_check': {
        name: 'perform_health_check',
        description: '🧠 AI performs comprehensive portfolio health analysis with risk assessment',
        category: 'reasoning',
        params: {
          portfolio: 'object (complete portfolio)',
          marketData: 'object (market conditions)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.performHealthCheck(params.portfolio, params.marketData);
        }
      },

      'perform_reasoning_task': {
        name: 'perform_reasoning_task',
        description: '🧠 AI performs ANY custom analytical task - use this for complex questions that need deep analysis',
        category: 'reasoning',
        params: {
          task: 'string (description of what to analyze)',
          context: 'object (all relevant data)'
        },
        execute: async (params) => {
          const service = this.getReasoningAgent();
          return await service.performReasoningTask(params.task, params.context);
        }
      }
    };
  }

  // ============================================
  // LAZY SERVICE LOADERS
  // ============================================

  getNansenService() {
    if (!this.services.nansen) {
      const NansenService = require('../dataPipelines/nansenService');
      this.services.nansen = new NansenService(process.env.NANSEN_API_KEY);
    }
    return this.services.nansen;
  }

  getCoinGeckoService() {
    if (!this.services.coinGecko) {
      const CoinGeckoService = require('../dataPipelines/coinGeckoService');
      this.services.coinGecko = new CoinGeckoService(process.env.COINGECKO_API_KEY);
    }
    return this.services.coinGecko;
  }

  getDexScreenerService() {
    if (!this.services.dexScreener) {
      const DexScreenerService = require('../dataPipelines/dexScreenerService');
      this.services.dexScreener = new DexScreenerService();
    }
    return this.services.dexScreener;
  }

  getAaveService() {
    if (!this.services.aave) {
      const AaveService = require('../dataPipelines/aaveService');
      this.services.aave = new AaveService();
    }
    return this.services.aave;
  }

  getPortfolioService() {
    if (!this.services.portfolio) {
      const PortfolioService = require('../dataPipelines/portfolioService');
      this.services.portfolio = new PortfolioService();
    }
    return this.services.portfolio;
  }

  getReasoningAgent() {
    if (!this.services.reasoningAgent) {
      const ReasoningAgent = require('./reasoningAgent');
      this.services.reasoningAgent = new ReasoningAgent();
    }
    return this.services.reasoningAgent;
  }

  getTraderJoeService() {
    if (!this.services.traderJoe) {
      const TraderJoeService = require('../dataPipelines/traderJoeService');
      this.services.traderJoe = new TraderJoeService();
    }
    return this.services.traderJoe;
  }

  getIntentParserService() {
    if (!this.services.intentParser) {
      this.services.intentParser = require('../ai/intentParser');
    }
    return this.services.intentParser;
  }

  getStrategyPlannerService() {
    if (!this.services.strategyPlanner) {
      this.services.strategyPlanner = require('../ai/strategyPlanner');
    }
    return this.services.strategyPlanner;
  }

  getExecutionEngineService() {
    if (!this.services.executionEngine) {
      this.services.executionEngine = require('../execution/executionEngine');
    }
    return this.services.executionEngine;
  }

  // ============================================
  // PUBLIC METHODS
  // ============================================

  /**
   * Execute a tool by name
   */
  async executeTool(toolName, params) {
    const tool = this.tools[toolName];
    if (!tool) {
      throw new Error(`Tool "${toolName}" not found`);
    }

    console.log(`🔧 Executing tool: ${toolName}`);
    console.log(`   Params:`, JSON.stringify(params, null, 2));

    try {
      const result = await tool.execute(params);
      console.log(`✅ Tool "${toolName}" executed successfully`);
      return result;
    } catch (error) {
      console.error(`❌ Tool "${toolName}" failed:`, error.message);
      throw error;
    }
  }

  /**
   * Get tool descriptions for AI prompt
   */
  getToolDescriptions() {
    return Object.values(this.tools).map(tool => ({
      name: tool.name,
      description: tool.description,
      category: tool.category,
      params: tool.params
    }));
  }

  /**
   * Get tools by category
   */
  getToolsByCategory(category) {
    return Object.values(this.tools)
      .filter(t => t.category === category)
      .map(t => ({
        name: t.name,
        description: t.description,
        params: t.params
      }));
  }

  /**
   * Get total number of available tools
   */
  getToolCount() {
    return Object.keys(this.tools).length;
  }
}

module.exports = new Toolbox();
