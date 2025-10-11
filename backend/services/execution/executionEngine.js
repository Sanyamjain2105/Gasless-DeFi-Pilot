/**
 * Execution Engine
 * Orchestrates the execution of DeFi strategies from AI-generated action plans
 * Connects Strategy Planner output → Protocol Adapters → AgentKit → Blockchain
 */

const { getAgentKitService } = require('./agentKitService');
const aaveAdapter = require('./aaveAdapter');
const traderJoeAdapter = require('./traderJoeAdapter');

class ExecutionEngine {
  constructor() {
    this.initialized = false;
    this.agentKitService = null;
  }

  /**
   * Initialize execution engine
   */
  async initialize() {
    if (this.initialized) return;
    
    this.agentKitService = getAgentKitService();
    await this.agentKitService.initialize();
    await aaveAdapter.initialize();
    
    this.initialized = true;
    console.log('✅ Execution Engine initialized');
  }

  /**
   * Execute a complete DeFi strategy
   * @param {Object} strategy - Strategy from Strategy Planner
   * @param {Array} actions - Action array from Strategy Planner
   * @param {string} userAddress - User's wallet address (optional, uses AgentKit wallet if not provided)
   * @returns {Promise<Object>} Execution result
   */
  async executeStrategy(strategy, actions, userAddress = null) {
    await this.initialize();

    console.log('\n🚀 Starting strategy execution...');
    console.log('  Strategy:', strategy.title);
    console.log('  Total actions:', actions.length);

    // Use AgentKit wallet if user address not provided
    const executorAddress = userAddress || this.agentKitService.getWalletAddress();
    console.log('  Executor:', executorAddress);

    const results = [];
    let overallSuccess = true;

    try {
      for (const [index, action] of actions.entries()) {
        console.log(`\n[Action ${index + 1}/${actions.length}] ${action.description || action.action}`);
        
        // Convert action to transaction data
        const txData = await this.actionToTransaction(action, executorAddress);
        
        if (!txData) {
          console.log('  ⚠️ Skipping action (no transaction needed)');
          results.push({
            step: action.step,
            action: action.action,
            status: 'skipped',
            message: 'No transaction needed'
          });
          continue;
        }

        // Execute transaction
        const txResult = await this.agentKitService.sendTransaction(txData);
        
        results.push({
          step: action.step,
          action: action.action,
          protocol: action.protocol,
          status: txResult.success ? 'success' : 'failed',
          txHash: txResult.txHash,
          explorerUrl: txResult.explorerUrl,
          error: txResult.error,
          gasUsed: txResult.receipt?.gasUsed?.toString()
        });

        if (!txResult.success) {
          overallSuccess = false;
          console.log(`  ❌ Action failed: ${txResult.error}`);
          break; // Stop execution on first failure
        }
      }

      return {
        success: overallSuccess,
        strategy: strategy.title,
        executedActions: results.length,
        totalActions: actions.length,
        results,
        explorerUrls: results.filter(r => r.explorerUrl).map(r => r.explorerUrl)
      };
    } catch (error) {
      console.error('❌ Strategy execution failed:', error.message);
      return {
        success: false,
        error: error.message,
        strategy: strategy.title,
        results
      };
    }
  }

  /**
   * Convert AI action to transaction data
   * @param {Object} action - Action from Strategy Planner
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object|null>} Transaction data or null if no tx needed
   */
  async actionToTransaction(action, userAddress) {
    const { action: actionType, protocol, params } = action;

    try {
      // Route to appropriate adapter based on protocol
      if (protocol === 'Aave V3') {
        return await this.encodeAaveAction(actionType, params, userAddress);
      } else if (protocol === 'Trader Joe') {
        return await this.encodeTraderJoeAction(actionType, params, userAddress);
      } else if (actionType === 'monitor') {
        // Monitoring actions don't need transactions
        return null;
      } else {
        throw new Error(`Unknown protocol: ${protocol}`);
      }
    } catch (error) {
      console.error(`Failed to encode action: ${error.message}`);
      throw error;
    }
  }

  /**
   * Encode Aave protocol actions
   * @param {string} actionType - Action type (approve, supply, withdraw, etc.)
   * @param {Object} params - Action parameters
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Transaction data
   */
  async encodeAaveAction(actionType, params, userAddress) {
    switch (actionType) {
      case 'approve':
        const tokenAddress = aaveAdapter.getTokenAddress(params.token);
        return await aaveAdapter.encodeApprove(tokenAddress, params.amount.toString());

      case 'supply':
        const supplyToken = aaveAdapter.getTokenAddress(params.asset);
        return await aaveAdapter.encodeSupply(supplyToken, params.amount.toString(), userAddress);

      case 'withdraw':
        const withdrawToken = aaveAdapter.getTokenAddress(params.asset);
        return await aaveAdapter.encodeWithdraw(withdrawToken, params.amount.toString(), userAddress);

      case 'borrow':
        const borrowToken = aaveAdapter.getTokenAddress(params.asset);
        return await aaveAdapter.encodeBorrow(borrowToken, params.amount.toString(), userAddress);

      case 'repay':
        const repayToken = aaveAdapter.getTokenAddress(params.asset);
        return await aaveAdapter.encodeRepay(repayToken, params.amount.toString(), userAddress);

      default:
        throw new Error(`Unknown Aave action: ${actionType}`);
    }
  }

  /**
   * Encode Trader Joe protocol actions
   * @param {string} actionType - Action type (approve, swap, etc.)
   * @param {Object} params - Action parameters
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Transaction data
   */
  async encodeTraderJoeAction(actionType, params, userAddress) {
    switch (actionType) {
      case 'approve':
        const tokenAddress = traderJoeAdapter.getTokenAddress(params.token);
        return await traderJoeAdapter.encodeApprove(tokenAddress, params.amount.toString());

      case 'swap':
        const tokenIn = traderJoeAdapter.getTokenAddress(params.fromToken);
        const tokenOut = traderJoeAdapter.getTokenAddress(params.toToken);
        const slippage = params.slippageTolerance || 1.0;
        return await traderJoeAdapter.encodeSwap(
          tokenIn,
          tokenOut,
          params.amountIn.toString(),
          userAddress,
          slippage
        );

      default:
        throw new Error(`Unknown Trader Joe action: ${actionType}`);
    }
  }

  /**
   * Simulate strategy execution (dry run)
   * @param {Object} strategy - Strategy from Strategy Planner
   * @param {Array} actions - Action array
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Simulation result
   */
  async simulateStrategy(strategy, actions, userAddress = null) {
    await this.initialize();

    console.log('\n🔍 Simulating strategy execution...');
    console.log('  Strategy:', strategy.title);

    const executorAddress = userAddress || this.agentKitService.getWalletAddress();
    const simulations = [];

    try {
      for (const [index, action] of actions.entries()) {
        console.log(`  [${index + 1}/${actions.length}] Simulating: ${action.action}`);
        
        const txData = await this.actionToTransaction(action, executorAddress);
        
        if (!txData) {
          simulations.push({
            step: action.step,
            action: action.action,
            status: 'skipped',
            message: 'No transaction needed'
          });
          continue;
        }

        // Simulate transaction
        const simulation = await this.agentKitService.simulateTransaction(txData);
        
        simulations.push({
          step: action.step,
          action: action.action,
          protocol: action.protocol,
          wouldSucceed: simulation.wouldSucceed,
          estimatedGas: simulation.estimatedGas,
          error: simulation.error
        });

        if (!simulation.wouldSucceed) {
          console.log(`    ⚠️ Would fail: ${simulation.reason}`);
        } else {
          console.log(`    ✅ Would succeed (gas: ${simulation.estimatedGas})`);
        }
      }

      const allWouldSucceed = simulations.every(s => s.status === 'skipped' || s.wouldSucceed);

      return {
        success: true,
        strategy: strategy.title,
        wouldSucceed: allWouldSucceed,
        simulations,
        totalGasEstimate: simulations
          .filter(s => s.estimatedGas)
          .reduce((sum, s) => sum + parseInt(s.estimatedGas), 0)
          .toString()
      };
    } catch (error) {
      console.error('❌ Simulation failed:', error.message);
      return {
        success: false,
        error: error.message,
        simulations
      };
    }
  }

  /**
   * Get transaction status
   * @param {string} txHash - Transaction hash
   * @returns {Promise<Object>} Transaction status
   */
  async getTransactionStatus(txHash) {
    return await this.agentKitService.getTransactionStatus(txHash);
  }

  /**
   * Get wallet balance
   * @returns {Promise<string>} Balance in AVAX
   */
  async getWalletBalance() {
    await this.initialize();
    return await this.agentKitService.getBalance();
  }

  /**
   * Get wallet address
   * @returns {string} Wallet address
   */
  async getWalletAddress() {
    return await this.agentKitService.getAddress();
  }
}

module.exports = new ExecutionEngine();
