/**
 * Autonomous Agent - The AI brain that continuously monitors and executes strategies
 * Uses Google Gemini AI to decide which tools to use and when to execute actions
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const toolbox = require('./toolbox');
const sessionManager = require('./sessionManager');

class AutonomousAgent {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ 
      model: 'gemini-flash-latest',
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      }
    });
    this.activeLoops = new Map(); // sessionId → intervalId
    this.initialized = false;
  }

  /**
   * Initialize the autonomous agent
   */
  async initialize() {
    if (this.initialized) return;

    console.log('\n🤖 Autonomous Agent initializing...');
    console.log(`   AI Model: gemini-flash-latest`);
    console.log(`   Available Tools: ${toolbox.getToolCount()}`);
    
    this.initialized = true;
    console.log('✅ Autonomous Agent ready\n');
  }

  /**
   * Start monitoring a session
   */
  async startSession(sessionId) {
    await this.initialize();

    const session = sessionManager.getSession(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    if (this.activeLoops.has(sessionId)) {
      console.log(`⚠️  Session ${sessionId} is already running`);
      return;
    }

    console.log(`\n🚀 Starting autonomous monitoring for session: ${sessionId}`);
    console.log(`   Type: ${session.type}`);
    console.log(`   Check Interval: ${Math.floor(session.config.checkInterval / 1000 / 60)} minutes`);

    // Perform initial check immediately
    await this.performCheck(sessionId);

    // Start the monitoring loop
    const intervalId = setInterval(async () => {
      try {
        await this.performCheck(sessionId);
      } catch (error) {
        console.error(`❌ Error in session ${sessionId}:`, error.message);
        sessionManager.updateSession(sessionId, {
          context: {
            ...session.context,
            lastError: error.message
          }
        });
      }
    }, session.config.checkInterval);

    this.activeLoops.set(sessionId, intervalId);
    console.log(`✅ Session ${sessionId} monitoring started\n`);
  }

  /**
   * Stop monitoring a session
   */
  stopSession(sessionId) {
    const intervalId = this.activeLoops.get(sessionId);
    
    if (intervalId) {
      clearInterval(intervalId);
      this.activeLoops.delete(sessionId);
      sessionManager.stopSession(sessionId);
      console.log(`\n🛑 Stopped autonomous monitoring for session: ${sessionId}\n`);
      return true;
    }

    return false;
  }

  /**
   * Pause session monitoring
   */
  pauseSession(sessionId) {
    const intervalId = this.activeLoops.get(sessionId);
    
    if (intervalId) {
      clearInterval(intervalId);
      this.activeLoops.delete(sessionId);
      sessionManager.pauseSession(sessionId);
      console.log(`\n⏸️  Paused monitoring for session: ${sessionId}\n`);
      return true;
    }

    return false;
  }

  /**
   * Resume paused session
   */
  async resumeSession(sessionId) {
    const session = sessionManager.getSession(sessionId);
    
    if (!session || session.status !== 'paused') {
      throw new Error('Session not found or not paused');
    }

    sessionManager.resumeSession(sessionId);
    await this.startSession(sessionId);
  }

  /**
   * Perform a monitoring check (AI decides what to do)
   */
  async performCheck(sessionId) {
    const session = sessionManager.getSession(sessionId);
    if (!session || session.status !== 'active') {
      return;
    }

    const checkNumber = (session.metrics.checksPerformed || 0) + 1;
    console.log(`\n${'='.repeat(70)}`);
    console.log(`🔍 CHECK #${checkNumber} - Session: ${sessionId}`);
    console.log(`   Type: ${session.type}`);
    console.log(`   Time: ${new Date().toLocaleString()}`);
    console.log(`${'='.repeat(70)}\n`);

    try {
      // Build AI decision prompt
      const prompt = this.buildDecisionPrompt(session);

      // AI decides what to do
      console.log(`🧠 AI is thinking...`);
      const result = await this.model.generateContent(prompt);
      const response = result.response;
      const decision = this.parseDecision(response.text());

      console.log(`\n💡 AI Decision:`);
      console.log(`   Action: ${decision.action}`);
      console.log(`   Reasoning: ${decision.reasoning || 'N/A'}`);

      // Execute based on decision
      if (decision.action === 'wait') {
        console.log(`\n⏳ No action needed. Waiting until next check...`);
        sessionManager.addHistory(sessionId, {
          type: 'check',
          action: 'wait',
          reasoning: decision.reasoning
        });
      } 
      else if (decision.action === 'fetch_data') {
        console.log(`\n📊 Fetching data using tool: ${decision.tool}`);
        const result = await toolbox.executeTool(decision.tool, decision.params);
        
        // Special handling for find_top_smart_wallets
        if (decision.tool === 'find_top_smart_wallets' && result.wallets && result.wallets.length > 0) {
          const bestWallet = result.wallets[0];
          console.log(`\n🎯 Found best wallet: ${bestWallet.address}`);
          console.log(`   Score: ${bestWallet.score}/100`);
          console.log(`   Tier: ${bestWallet.tier}`);
          
          // Store best wallet in session config for future checks
          sessionManager.updateSession(sessionId, {
            config: {
              ...session.config,
              targetWallet: bestWallet.address,
              targetWalletScore: bestWallet.score,
              targetWalletTier: bestWallet.tier
            }
          });
        }
        
        // Store result in session context
        sessionManager.updateSession(sessionId, {
          context: {
            ...session.context,
            lastResult: result
          }
        });

        sessionManager.addHistory(sessionId, {
          type: 'data_fetch',
          tool: decision.tool,
          params: decision.params,
          resultSummary: this.summarizeResult(result)
        });
      }
      else if (decision.action === 'execute_trade') {
        console.log(`\n💰 Executing trade...`);
        
        // Execute using DIRECT tool call (not generate_strategy + execute_strategy)
        if (!decision.tool) {
          throw new Error('execute_trade requires a tool name (e.g., "supply_to_aave")');
        }

        const executionResult = await toolbox.executeTool(decision.tool, decision.params);

        // Update metrics
        sessionManager.updateMetrics(sessionId, {
          actionsExecuted: (session.metrics.actionsExecuted || 0) + 1,
          tradesExecuted: (session.metrics.tradesExecuted || 0) + 1,
          totalProfit: (session.metrics.totalProfit || 0) + (executionResult.profit || 0),
          totalGasSpent: (session.metrics.totalGasSpent || 0) + (executionResult.gasSpent || 0)
        });

        sessionManager.addHistory(sessionId, {
          type: 'trade_execution',
          tool: decision.tool,
          result: executionResult.success ? 'success' : 'failed',
          txHash: executionResult.txHash,
          profit: executionResult.profit || 0
        });

        console.log(`\n${executionResult.success ? '✅ Trade executed successfully!' : '❌ Trade execution failed'}`);
        if (executionResult.txHash) {
          console.log(`   TX Hash: ${executionResult.txHash}`);
        }
      }

      // Update session
      sessionManager.updateMetrics(sessionId, {});
      session.nextCheck = new Date(Date.now() + session.config.checkInterval).toISOString();

    } catch (error) {
      console.error(`\n❌ Check failed:`, error.message);
      console.error(`   Stack:`, error.stack);
      sessionManager.addHistory(sessionId, {
        type: 'error',
        error: error.message
      });
      throw error; // Re-throw so the interval handler logs it
    }

    console.log(`\n${'='.repeat(70)}`);
    console.log(`✅ Check #${checkNumber} complete`);
    console.log(`   Next check in ${Math.floor(session.config.checkInterval / 1000 / 60)} minutes`);
    console.log(`${'='.repeat(70)}\n`);
  }

  /**
   * Build AI decision prompt
   */
  buildDecisionPrompt(session) {
    const tools = toolbox.getToolDescriptions();
    const context = this.buildSessionContext(session);

    const sessionType = session.type || 'unknown';
    const sessionTypeUpper = sessionType.toUpperCase();

    return `You are an autonomous DeFi AI agent with advanced reasoning capabilities. Analyze the session and decide what action to take.

**🎯 CRITICAL RULE: ALWAYS CHECK PORTFOLIO FIRST!**
Before making ANY decision, you MUST know what assets the user owns.
On your FIRST check, immediately call 'get_portfolio_for_ai' to see all assets, Aave positions, and health factor.

**⚠️ CRITICAL: TOOL USAGE RESTRICTIONS ⚠️**
You can ONLY use tools from the AVAILABLE TOOLS list below (${tools.length} tools).
DO NOT invent tool names or use tools not in this list!
DO NOT use 'generate_strategy' or 'execute_strategy' unless dealing with complex multi-step strategies!

**💰 EXECUTION TOOLS (What AI Can Actually DO on Blockchain):**

📍 AAVE LENDING (Supply/Borrow/Repay):
- 'supply_to_aave': Deposit tokens to earn yield {asset: "DAI", amount: 100, userAddress: "0x..."}
- 'withdraw_from_aave': Withdraw tokens from Aave {asset: "DAI", amount: 100, userAddress: "0x..."}
- 'borrow_from_aave': Borrow against collateral {asset: "USDC", amount: 50, userAddress: "0x..."}
- 'repay_to_aave': Pay back borrowed tokens {asset: "USDC", amount: 50, userAddress: "0x..."}

🔄 TRADER JOE DEX (Swaps/Trading):
- 'swap_tokens': Swap one token for another {tokenIn: "DAI", tokenOut: "USDC", amountIn: 100, userAddress: "0x..."}
- 'buy_token_with_avax': Buy tokens with AVAX {tokenOut: "USDC", avaxAmount: 1, userAddress: "0x..."}
- 'sell_token_for_avax': Sell tokens to receive AVAX {tokenIn: "USDC", amount: 100, userAddress: "0x..."}

📤 TRANSFERS:
- 'send_tokens': Send tokens to another wallet {token: "DAI", amount: 100, toAddress: "0x...", userAddress: "0x..."}

⚙️ COMPLEX STRATEGIES:
- 'execute_strategy': Multi-step DeFi strategies {strategy: {...}, actions: [...]}
- 'simulate_strategy': Dry-run before execution {strategy: {...}, actions: [...]}

**SESSION INFORMATION:**
Type: ${sessionType}
User: ${session.userId}
Status: ${session.status}
Checks Performed: ${session.metrics.checksPerformed}
Actions Executed: ${session.metrics.actionsExecuted}

**SESSION CONFIG:**
${JSON.stringify(session.config, null, 2)}

**RECENT CONTEXT:**
${context}

**AVAILABLE TOOLS (${tools.length} total - USE ONLY THESE!):**
${tools.map(t => `- ${t.name}: ${t.description}
  Params: ${JSON.stringify(t.params || {})}`).join('\n\n')}

**🧠 REASONING AGENT - YOUR SUPERPOWER:**
You have access to a specialized Reasoning Agent that can analyze complex scenarios!
Use these reasoning tools when you need deep analysis:

📊 PORTFOLIO ANALYSIS:
- 'find_least_liquid_asset': Analyzes which asset is hardest to sell/swap
- 'find_best_yield_opportunity': Finds the optimal yield strategy for user's assets
- 'analyze_rebalancing_needs': Determines if portfolio needs rebalancing
- 'perform_health_check': Comprehensive risk assessment of entire portfolio

🔍 TRADING ANALYSIS:
- 'analyze_copy_trading_opportunity': Evaluates if smart wallet trades should be mirrored
- 'analyze_optimal_swap_path': Finds best route for swaps (direct vs multi-hop)

🛡️ RISK MANAGEMENT (CRITICAL - USE BEFORE ALL TRADES):
- 'assess_risk': Comprehensive safety check before executing ANY trade!
  Returns: Risk score 0-100, warnings, max safe amount, recommendations
  Checks: Protocol safety, market volatility, slippage risk, portfolio concentration
  **MANDATORY: Always call this before executing swaps, supplies, borrows, stakes!**
  
  Example: {
    protocol: "aave",
    action: "swap", 
    tokenIn: "AVAX",
    tokenOut: "USDC",
    amountUSD: 1000,
    marketData: {prices, liquidity},
    portfolioData: {holdings, totalValue}
  }
  
  ⚠️ RISK LEVELS:
  - 0-24: ✅ LOW - Safe to proceed
  - 25-49: ⚠️ MEDIUM - Acceptable, monitor closely
  - 50-74: 🔶 HIGH - Reduce amount or reconsider
  - 75-100: 🛑 EXTREME - DO NOT PROCEED!

🎯 GENERAL REASONING:
- 'perform_reasoning_task': Ask the Reasoning Agent ANY complex question!
  Example: {"task": "Should I swap WBTC to USDC or keep it?", "context": {portfolio, prices}}

**DECISION FRAMEWORK:**

**STEP 1 - PORTFOLIO CHECK (MANDATORY FIRST):**
Check #1: Call 'get_portfolio_for_ai' with {"address": "<user_wallet>"}
- Shows: all tokens, AVAX, Aave positions, debt, health factor
- Store in context for all future decisions

**STEP 2 - ANALYZE WITH REASONING AGENT (SMART APPROACH):**
Instead of making simple decisions, USE THE REASONING AGENT for complex analysis:

Example Workflow for YIELD_FARMING:
1. Get portfolio → 'get_portfolio_for_ai'
2. Get Aave pools → 'get_aave_pools'
3. 🧠 ASK REASONING AGENT → 'find_best_yield_opportunity' 
   Params: {portfolio: <portfolio_data>, aavePools: <aave_data>}
4. 🛡️ ASSESS RISK → 'assess_risk' with recommended action
5. 💰 EXECUTE → 'supply_to_aave' with {asset: "DAI", amount: 100, userAddress: "0x..."}
   ONLY if risk score < 70!

Example Workflow for COPY_TRADING:
1. Get portfolio → 'get_portfolio_for_ai'
2. Get smart wallets → 'find_top_smart_wallets'
3. Get recent trades → 'fetch_wallet_transactions'
4. 🧠 ASK REASONING AGENT → 'analyze_copy_trading_opportunity'
   Params: {smartWallets: <wallets>, recentTrades: <trades>, userPortfolio: <portfolio>}
5. 🛡️ ASSESS RISK → 'assess_risk' for each recommended trade
6. Execute only if Reasoning Agent recommends AND risk score < 70

Example Workflow for PORTFOLIO_REBALANCING:
1. Get portfolio → 'get_portfolio_for_ai'
2. 🧠 ASK REASONING AGENT → 'analyze_rebalancing_needs'
   Params: {portfolio: <portfolio>, targetAllocation: <target>}
3. 🛡️ ASSESS RISK → 'assess_risk' for each rebalancing trade
4. Execute trades with acceptable risk scores

Example for COMPLEX USER REQUESTS:
1. Get portfolio → 'get_portfolio_for_ai'
2. Get market data → 'get_aave_pools', 'get_best_liquidity_pools', etc.
3. 🧠 ASK REASONING AGENT → 'perform_reasoning_task'
   Params: {
     task: "User wants to maximize yield by swapping 10% of least liquid asset to best asset",
     context: {portfolio, aavePools, liquidityData}
   }
4. 🛡️ ASSESS RISK → 'assess_risk' for proposed actions
5. Follow the Reasoning Agent's execution plan ONLY if risk acceptable

**STEP 3 - SESSION-SPECIFIC LOGIC:**

For COPY_TRADING:
- First get portfolio to check available assets
- Find top wallets OR use configured target wallet
- Fetch recent transactions from target wallet
- 🧠 USE 'analyze_copy_trading_opportunity' to evaluate if trades should be mirrored
- Only execute if Reasoning Agent recommends AND user has sufficient assets

For YIELD_FARMING:
1. 📊 Get portfolio with 'get_portfolio_for_ai'
2. 📈 Get Aave pools with 'get_aave_pools'
3. 🧠 Use 'find_best_yield_opportunity' to find optimal strategy
4. 🛡️ Use 'assess_risk' to check safety
5. 💰 EXECUTE → Use appropriate tool:
   - 'supply_to_aave' for lending {asset: "DAI", amount: 100, userAddress: "0x..."}
   - 'swap_tokens' if need different token {tokenIn: "DAI", tokenOut: "USDC", amountIn: 100, userAddress: "0x..."}
   - 'buy_token_with_avax' if buying with AVAX {tokenOut: "USDC", avaxAmount: 1, userAddress: "0x..."}

For PORTFOLIO_REBALANCING:
- First get portfolio to see current allocation
- 🧠 USE 'analyze_rebalancing_needs' to determine if rebalancing needed
- Execute recommended trades using:
  - 'swap_tokens' for token-to-token swaps
  - 'sell_token_for_avax' or 'buy_token_with_avax' for AVAX pairs
  - Consider gas costs vs benefit

For SWAP:
1. 📊 Get portfolio to verify sufficient balance
2. 🧠 USE 'analyze_optimal_swap_path' to find best route
3. 🛡️ Use 'assess_risk' to check safety
4. 🔄 EXECUTE → Use 'swap_tokens' {tokenIn: "DAI", tokenOut: "USDC", amountIn: 100, userAddress: "0x..."}

For SEND_TOKENS:
1. 📊 Get portfolio to verify balance
2. 📤 EXECUTE → Use 'send_tokens' {token: "DAI", amount: 100, toAddress: "0x...", userAddress: "0x..."}

For CUSTOM/COMPLEX REQUESTS:
- ALWAYS 🧠 USE 'perform_reasoning_task' for anything complex!
- Examples: "maximize my yield", "find least liquid asset", "optimize my portfolio"
- The Reasoning Agent will provide step-by-step execution plans

**🔄 CONTINUOUS MONITORING:**
- Every 3-5 checks: Re-fetch portfolio with 'get_portfolio_for_ai'
- Before executing: Always verify user has sufficient assets
- Before Aave operations: Always check health factor > 1.5
- Use 🧠 'perform_health_check' periodically to assess overall portfolio risk

**IMPORTANT - Tool Parameter Names:**
- get_portfolio_for_ai: {"address": "0x..."}
- supply_to_aave: {"asset": "DAI", "amount": 100, "userAddress": "0x..."}
- withdraw_from_aave: {"asset": "DAI", "amount": 100, "userAddress": "0x..."}
- borrow_from_aave: {"asset": "USDC", "amount": 50, "userAddress": "0x..."}
- repay_to_aave: {"asset": "USDC", "amount": 50, "userAddress": "0x..."}
- swap_tokens: {"tokenIn": "DAI", "tokenOut": "USDC", "amountIn": 100, "userAddress": "0x..."}
- buy_token_with_avax: {"tokenOut": "USDC", "avaxAmount": 1, "userAddress": "0x..."}
- sell_token_for_avax: {"tokenIn": "USDC", "amount": 100, "userAddress": "0x..."}
- send_tokens: {"token": "DAI", "amount": 100, "toAddress": "0x...", "userAddress": "0x..."}
- find_least_liquid_asset: {"portfolio": <data>, "liquidityData": <optional>}
- find_best_yield_opportunity: {"portfolio": <data>, "aavePools": <data>, "dexPools": <optional>}
- analyze_copy_trading_opportunity: {"smartWallets": <data>, "recentTrades": <data>, "userPortfolio": <data>}
- perform_reasoning_task: {"task": "description", "context": {all relevant data}}
- perform_health_check: {"portfolio": <data>, "marketData": <data>}

**OUTPUT FORMAT (JSON only, no markdown):**
{
  "action": "wait | fetch_data | execute_trade",
  "reasoning": "Brief explanation of your decision",
  "tool": "tool_name",
  "params": { "param": "value" }
}

**⚠️ CRITICAL: For execution, set action="execute_trade" and use the DIRECT execution tool!**

**EXAMPLE for first check (MUST check portfolio):**
{
  "action": "fetch_data",
  "reasoning": "First check - fetching user portfolio to see all assets and positions",
  "tool": "get_portfolio_for_ai",
  "params": { "address": "0x08A7B..." }
}

**EXAMPLE using Reasoning Agent for yield farming:**
{
  "action": "fetch_data",
  "reasoning": "Portfolio shows 9500 USDC idle. Asking Reasoning Agent to find best yield opportunity",
  "tool": "find_best_yield_opportunity",
  "params": {
    "portfolio": "<portfolio_data_from_previous_check>",
    "aavePools": "<aave_pools_data>",
    "dexPools": []
  }
}

**EXAMPLE using Reasoning Agent for complex analysis:**
{
  "action": "fetch_data",
  "reasoning": "User wants to maximize yield. Using Reasoning Agent to analyze portfolio and recommend strategy",
  "tool": "perform_reasoning_task",
  "params": {
    "task": "Analyze user's portfolio and recommend how to maximize yield by reallocating assets",
    "context": {
      "portfolio": "<portfolio_data>",
      "aavePools": "<aave_data>",
      "liquidityPools": "<dex_data>"
    }
  }
}

**EXAMPLE executing Aave supply (DIRECT - SIMPLE WAY):**
{
  "action": "execute_trade",
  "reasoning": "Risk score is 25 (LOW). Executing supply of 100 DAI to Aave",
  "tool": "supply_to_aave",
  "params": {
    "asset": "DAI",
    "amount": 100,
    "userAddress": "0x08A7B..."
  }
}

**EXAMPLE executing with Reasoning Agent recommendation (SMART WAY):**
{
  "action": "execute_trade",
  "reasoning": "Reasoning Agent analyzed portfolio and recommended supplying DAI to Aave for 3.5% APY. Risk is LOW. Executing now.",
  "tool": "supply_to_aave",
  "params": {
    "asset": "DAI",
    "amount": 100,
    "userAddress": "0x08A7B..."
  }
}

**EXAMPLE executing token swap (CORRECT WAY):**
{
  "action": "execute_trade",
  "reasoning": "Risk acceptable. Swapping 50 USDC for DAI",
  "tool": "swap_tokens",
  "params": {
    "tokenIn": "USDC",
    "tokenOut": "DAI",
    "amountIn": 50,
    "userAddress": "0x08A7B...",
    "slippage": 1.0
  }
}

**EXAMPLE buying token with AVAX (CORRECT WAY):**
{
  "action": "execute_trade",
  "reasoning": "Buying 100 USDC with 1 AVAX",
  "tool": "buy_token_with_avax",
  "params": {
    "tokenOut": "USDC",
    "avaxAmount": 1,
    "userAddress": "0x08A7B..."
  }
}

**EXAMPLE for insufficient assets:**
{
  "action": "wait",
  "reasoning": "User only has 2.98 AVAX but needs 5 AVAX. Cannot execute trade. Waiting."
}

**❌ WRONG - DO NOT DO THIS:**
{
  "action": "execute_trade",
  "intent": { ... }  // ❌ NEVER use 'intent' field!
}

**✅ CORRECT - ALWAYS DO THIS:**
{
  "action": "execute_trade",
  "tool": "supply_to_aave",  // ✅ Use direct tool name!
  "params": { ... }
}

Return ONLY the JSON object, no other text or markdown formatting.`;
  }

  /**
   * Build context summary for AI
   */
  buildSessionContext(session) {
    let context = `Last Check: ${session.lastCheck}\n`;
    
    if (session.context.lastResult) {
      context += `Last Result Summary: ${this.summarizeResult(session.context.lastResult)}\n`;
    }

    if (session.history.length > 0) {
      context += `\nRecent History (last 3 actions):\n`;
      session.history.slice(-3).forEach(h => {
        context += `- ${h.timestamp}: ${h.type} - ${h.action || h.tool || 'N/A'}\n`;
      });
    } else {
      context += `\nNo actions performed yet. This is the first check.\n`;
    }

    return context;
  }

  /**
   * Parse AI decision from response
   */
  parseDecision(text) {
    try {
      // Remove markdown code blocks if present
      const cleanText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleanText);
    } catch (error) {
      console.error('Failed to parse AI decision:', text);
      return {
        action: 'wait',
        reasoning: 'Failed to parse AI response'
      };
    }
  }

  /**
   * Summarize result for context
   */
  summarizeResult(result) {
    if (!result) return 'No result';
    
    if (Array.isArray(result)) {
      return `Array with ${result.length} items`;
    }
    
    if (typeof result === 'object') {
      const keys = Object.keys(result);
      return `Object with keys: ${keys.slice(0, 5).join(', ')}${keys.length > 5 ? '...' : ''}`;
    }
    
    return String(result).substring(0, 100);
  }

  /**
   * Get agent status
   */
  getStatus() {
    return {
      initialized: this.initialized,
      activeSessions: this.activeLoops.size,
      sessionIds: Array.from(this.activeLoops.keys())
    };
  }
}

module.exports = new AutonomousAgent();
