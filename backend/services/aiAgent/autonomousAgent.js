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
        
        // Generate strategy first
        const strategy = await toolbox.executeTool('generate_strategy', {
          intent: decision.intent,
          userAddress: session.userId
        });

        // Execute the strategy
        const executionResult = await toolbox.executeTool('execute_strategy', {
          strategy: strategy.strategy,
          actions: strategy.actions,
          userAddress: session.userId
        });

        // Update metrics
        sessionManager.updateMetrics(sessionId, {
          actionsExecuted: (session.metrics.actionsExecuted || 0) + 1,
          tradesExecuted: (session.metrics.tradesExecuted || 0) + 1,
          totalProfit: (session.metrics.totalProfit || 0) + (executionResult.profit || 0)
        });

        sessionManager.addHistory(sessionId, {
          type: 'trade_execution',
          strategy: strategy.strategy.title,
          result: executionResult.success ? 'success' : 'failed',
          txHash: executionResult.results?.[0]?.txHash,
          profit: executionResult.profit || 0
        });

        console.log(`\n${executionResult.success ? '✅ Trade executed successfully!' : '❌ Trade execution failed'}`);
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

    return `You are an autonomous DeFi AI agent. Analyze the session and decide what action to take.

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

**AVAILABLE TOOLS:**
${tools.map(t => `- ${t.name} (${t.category}): ${t.description}`).join('\n')}

**YOUR TASK:**
Based on the session type, decide what to do:

For COPY_TRADING:
- If targetWallet is NOT set or is "best_performing":
  * First check: Use 'find_top_smart_wallets' with {"limit": 5} to discover top wallets
  * Store the best wallet address in context
  * Next checks: Use 'fetch_wallet_transactions' with that address
- If targetWallet is already set to a specific address:
  * Use 'fetch_wallet_transactions' with {"address": "<target_wallet>"} to check for new trades
- If new trades found, generate and execute mirroring strategy
- If no new trades, wait

For YIELD_FARMING:
- Use 'get_aave_pools' to check current APY rates
- Use 'get_user_aave_position' with {"userAddress": "<user_wallet>"} to check user's position
- If better opportunity exists (>2% APY difference), move funds
- Otherwise, wait

For PORTFOLIO_REBALANCING:
- Use 'fetch_wallet_balance' with {"address": "<user_wallet>"} to check current allocation
- If allocation drifted significantly, rebalance
- Otherwise, wait

For SWAP:
- Check if the swap has been executed
- If not executed, generate and execute the swap strategy
- If executed, mark session as complete

**IMPORTANT - Tool Parameter Names:**
- fetch_wallet_transactions: Use "address" (not "wallet_address")
- fetch_wallet_balance: Use "address" (not "wallet_address")
- analyze_smart_wallet: Use "address" (not "wallet_address")
- find_top_smart_wallets: Use "limit" (number of wallets to find)
- get_user_aave_position: Use "userAddress"

**OUTPUT FORMAT (JSON only, no markdown):**
{
  "action": "wait | fetch_data | execute_trade",
  "reasoning": "Brief explanation of your decision",
  "tool": "tool_name (if action is fetch_data)",
  "params": { "param": "value" } (if using a tool),
  "intent": { "type": "...", ... } (if action is execute_trade)
}

**EXAMPLE for copy_trading session (finding best wallet):**
{
  "action": "fetch_data",
  "reasoning": "Target wallet not set. Finding top performing wallets first",
  "tool": "find_top_smart_wallets",
  "params": { "limit": 5 }
}

**EXAMPLE for copy_trading session (specific wallet):**
{
  "action": "fetch_data",
  "reasoning": "Checking target wallet for new transactions",
  "tool": "fetch_wallet_transactions",
  "params": { "address": "0x9f8c...", "limit": 20 }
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
