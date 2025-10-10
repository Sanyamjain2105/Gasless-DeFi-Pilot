/**
 * 0xGasless AgentKit Service
 * Handles gasless transaction execution via 0xGasless infrastructure
 * 
 * IMPORTANT: On Fuji testnet, USE_EOA=true is required
 * Smart Account mode is only available on mainnet
 */

const { ethers } = require('ethers');
const fujiConfig = require('../../config/avalanche-fuji');

class AgentKitService {
  constructor() {
    this.initialized = false;
    this.provider = null;
    this.wallet = null;
    this.useEOA = process.env.USE_EOA === 'true';
    
    console.log('🔧 AgentKit Service initializing...');
    console.log(`  Mode: ${this.useEOA ? 'EOA (Fuji)' : 'Smart Account (Mainnet)'}`);
  }

  /**
   * Initialize AgentKit with wallet and provider
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.initialized) return;

    try {
      // Setup provider
      this.provider = new ethers.JsonRpcProvider(
        process.env.AVALANCHE_FUJI_RPC || fujiConfig.RPC_URL
      );

      // Setup wallet/signer
      if (!process.env.PRIVATE_KEY) {
        throw new Error('PRIVATE_KEY not found in environment variables');
      }

      this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);

      // Get wallet balance
      const balance = await this.provider.getBalance(this.wallet.address);
      const balanceInAVAX = ethers.formatEther(balance);

      console.log('✅ AgentKit initialized');
      console.log('  Wallet:', this.wallet.address);
      console.log('  Balance:', balanceInAVAX, 'AVAX');
      console.log('  Network:', fujiConfig.CHAIN_ID);

      // TODO: If using 0xGasless SDK, initialize it here
      // Example (pseudocode):
      // if (!this.useEOA) {
      //   this.agentKit = new AgentKit({
      //     bundlerUrl: fujiConfig.GASLESS.BUNDLER_URL,
      //     paymasterUrl: fujiConfig.GASLESS.PAYMASTER_URL_TEMPLATE,
      //     chainId: fujiConfig.CHAIN_ID
      //   });
      //   await this.agentKit.initialize();
      // }

      this.initialized = true;
    } catch (error) {
      console.error('❌ Failed to initialize AgentKit:', error.message);
      throw error;
    }
  }

  /**
   * Send a transaction (gasless or standard depending on mode)
   * @param {Object} txData - Transaction data
   * @param {string} txData.to - Contract address
   * @param {string} txData.data - Encoded function call
   * @param {string} txData.value - ETH value (optional)
   * @returns {Promise<Object>} Transaction receipt
   */
  async sendTransaction(txData) {
    await this.initialize();

    try {
      console.log('\n📤 Sending transaction...');
      console.log('  To:', txData.to);
      console.log('  Data:', txData.data.substring(0, 66) + '...');

      if (this.useEOA) {
        // Standard transaction on Fuji testnet
        const tx = await this.wallet.sendTransaction({
          to: txData.to,
          data: txData.data,
          value: txData.value || 0,
          gasLimit: txData.gasLimit || 500000
        });

        console.log('  Tx Hash:', tx.hash);
        console.log('  Waiting for confirmation...');

        const receipt = await tx.wait();

        console.log('✅ Transaction confirmed!');
        console.log('  Block:', receipt.blockNumber);
        console.log('  Gas Used:', receipt.gasUsed.toString());

        return {
          success: true,
          txHash: tx.hash,
          receipt,
          explorerUrl: `https://testnet.snowtrace.io/tx/${tx.hash}`
        };
      } else {
        // TODO: Gasless transaction via 0xGasless (mainnet only)
        throw new Error('Smart Account mode not supported on Fuji testnet');
      }
    } catch (error) {
      console.error('❌ Transaction failed:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Send multiple transactions in sequence
   * @param {Array<Object>} txArray - Array of transaction data
   * @returns {Promise<Array>} Array of transaction receipts
   */
  async sendBatchTransactions(txArray) {
    const results = [];

    for (const [index, txData] of txArray.entries()) {
      console.log(`\n[${index + 1}/${txArray.length}] Processing transaction...`);
      
      const result = await this.sendTransaction(txData);
      results.push(result);

      if (!result.success) {
        console.log(`⚠️ Transaction ${index + 1} failed, stopping batch`);
        break;
      }

      // Wait a bit between transactions
      if (index < txArray.entries.length - 1) {
        await this.sleep(2000); // 2 second delay
      }
    }

    return results;
  }

  /**
   * Estimate gas for a transaction
   * @param {Object} txData - Transaction data
   * @returns {Promise<string>} Estimated gas
   */
  async estimateGas(txData) {
    await this.initialize();

    try {
      const gasEstimate = await this.provider.estimateGas({
        to: txData.to,
        data: txData.data,
        value: txData.value || 0,
        from: this.wallet.address
      });

      return gasEstimate.toString();
    } catch (error) {
      console.error('Gas estimation failed:', error.message);
      return '500000'; // Fallback
    }
  }

  /**
   * Get transaction status
   * @param {string} txHash - Transaction hash
   * @returns {Promise<Object>} Transaction status
   */
  async getTransactionStatus(txHash) {
    await this.initialize();

    try {
      const tx = await this.provider.getTransaction(txHash);
      
      if (!tx) {
        return {
          status: 'not_found',
          message: 'Transaction not found'
        };
      }

      const receipt = await this.provider.getTransactionReceipt(txHash);

      if (!receipt) {
        return {
          status: 'pending',
          message: 'Transaction pending'
        };
      }

      return {
        status: receipt.status === 1 ? 'success' : 'failed',
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        explorerUrl: `https://testnet.snowtrace.io/tx/${txHash}`
      };
    } catch (error) {
      console.error('Error fetching transaction status:', error.message);
      return {
        status: 'error',
        message: error.message
      };
    }
  }

  /**
   * Simulate transaction (dry run without execution)
   * @param {Object} txData - Transaction data
   * @returns {Promise<Object>} Simulation result
   */
  async simulateTransaction(txData) {
    await this.initialize();

    try {
      // Use eth_call to simulate
      const result = await this.provider.call({
        to: txData.to,
        data: txData.data,
        value: txData.value || 0,
        from: this.wallet.address
      });

      const gasEstimate = await this.estimateGas(txData);

      return {
        success: true,
        wouldSucceed: true,
        estimatedGas: gasEstimate,
        returnData: result
      };
    } catch (error) {
      return {
        success: false,
        wouldSucceed: false,
        error: error.message,
        reason: error.reason || 'Simulation failed'
      };
    }
  }

  /**
   * Get wallet address
   * @returns {string} Wallet address
   */
  getWalletAddress() {
    if (!this.wallet) {
      throw new Error('AgentKit not initialized');
    }
    return this.wallet.address;
  }

  /**
   * Get wallet balance
   * @returns {Promise<string>} Balance in AVAX
   */
  async getBalance() {
    await this.initialize();
    const balance = await this.provider.getBalance(this.wallet.address);
    return ethers.formatEther(balance);
  }

  /**
   * Helper: Sleep for ms
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
module.exports = new AgentKitService();
