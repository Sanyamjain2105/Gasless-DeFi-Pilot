// ================================================
// 0xGasless AgentKit Service - PROPER SDK IMPLEMENTATION
// ================================================
// This service uses the ACTUAL @0xgasless/agentkit SDK
// for gasless transactions via account abstraction

const { Agentkit } = require('@0xgasless/agentkit');
const dotenv = require('dotenv');

dotenv.config();

/**
 * AgentKitService - Handles gasless blockchain transactions using 0xGasless SDK
 * 
 * KEY FEATURES:
 * - ✨ Gasless transactions (paymaster sponsors gas fees)
 * - 🔐 Smart Account (account abstraction)
 * - 🚀 Native SDK integration (not plain ethers.js)
 * - 🎯 ERC-4337 compliant
 */
class AgentKitService {
  constructor() {
    this.agentkit = null;
    this.smartAccount = null;
    this.initialized = false;
    this.chainId = parseInt(process.env.CHAIN_ID) || 43113; // Avalanche Fuji
    this.rpcUrl = process.env.AVALANCHE_FUJI_RPC;
    this.apiKey = process.env.OXGASLESS_API_KEY;
    this.privateKey = process.env.PRIVATE_KEY;
  }

  /**
   * Initialize the AgentKit SDK with Smart Account
   * This creates a gasless-enabled wallet using account abstraction
   * 
   * TWO MODES:
   * - USE_EOA=true  → Regular EOA wallet (testnet, pays gas)
   * - USE_EOA=false → Smart Account (mainnet, gasless via paymaster)
   */
  async initialize() {
    if (this.initialized) {
      return this.agentkit;
    }

    try {
      // Validate required environment variables
      if (!this.privateKey) {
        throw new Error('PRIVATE_KEY is required in .env file');
      }

      // Ensure private key has 0x prefix
      const formattedPrivateKey = this.privateKey.startsWith('0x') 
        ? this.privateKey 
        : `0x${this.privateKey}`;

      // Check if we're in EOA mode (testnet) or Smart Account mode (mainnet)
      const useEOA = String(process.env.USE_EOA || 'false').toLowerCase() === 'true';

      if (useEOA) {
        // ===== EOA MODE (TESTNET) =====
        // Use regular wallet, user pays gas with AVAX
        console.log('🔑 Initializing in EOA MODE (Testnet)...');
        console.log(`   Chain ID: ${this.chainId} (Avalanche Fuji Testnet)`);
        console.log(`   RPC URL: ${this.rpcUrl}`);
        console.log(`   Mode: EOA (you pay gas fees)`);

        // Import ethers for EOA mode
        const { ethers } = require('ethers');
        
        // Create provider and wallet
        const provider = new ethers.JsonRpcProvider(this.rpcUrl);
        const wallet = new ethers.Wallet(formattedPrivateKey, provider);
        
        // Store for use in transactions
        this.eoaWallet = wallet;
        this.eoaProvider = provider;
        this.useEOA = true;
        this.initialized = true;

        const address = await wallet.getAddress();
        const balance = await provider.getBalance(address);
        
        console.log('✅ EOA Wallet initialized successfully!');
        console.log(`   Wallet Address: ${address}`);
        console.log(`   Balance: ${ethers.formatEther(balance)} AVAX`);
        console.log('   ⚠️ YOU WILL PAY GAS FEES (testnet mode)');

        return { address, wallet, useEOA: true };
        
      } else {
        // ===== SMART ACCOUNT MODE (MAINNET) =====
        // Use AgentKit SDK for gasless transactions
        if (!this.apiKey) {
          throw new Error(
            'OXGASLESS_API_KEY is required for Smart Account mode! Get it from https://dashboard.0xgasless.com/'
          );
        }

        console.log('🚀 Initializing in SMART ACCOUNT MODE (Mainnet)...');
        console.log(`   Chain ID: ${this.chainId}`);
        console.log(`   RPC URL: ${this.rpcUrl}`);
        console.log(`   Mode: Smart Account (gasless via paymaster)`);

        // CRITICAL: This is the ACTUAL SDK initialization
        // Creates Smart Account with gasless capabilities
        this.agentkit = await Agentkit.configureWithWallet({
          privateKey: formattedPrivateKey,
          apiKey: this.apiKey,
          chainID: this.chainId,
          rpcUrl: this.rpcUrl
        });

        // Get Smart Account address (different from EOA address)
        this.smartAccount = this.agentkit.smartAccount;
        const smartAccountAddress = await this.agentkit.getAddress();
        const chainId = await this.agentkit.getChainId();
        
        this.useEOA = false;
        this.initialized = true;

        console.log('✅ AgentKit SDK initialized successfully!');
        console.log(`   Smart Account: ${smartAccountAddress}`);
        console.log(`   Chain ID: ${chainId}`);
        console.log('   🎉 GASLESS TRANSACTIONS ENABLED!');

        return this.agentkit;
      }
    } catch (error) {
      console.error('❌ Failed to initialize:', error.message);
      
      if (error.message.includes('OXGASLESS_API_KEY')) {
        console.error('\n📖 How to fix:');
        console.error('   1. Go to: https://dashboard.0xgasless.com/');
        console.error('   2. Sign up and generate an API key');
        console.error('   3. Add to .env: OXGASLESS_API_KEY=your_key_here');
        console.error('   4. See GET_API_KEY.md for detailed instructions');
      }

      throw error;
    }
  }

  /**
   * Get wallet address (works for both EOA and Smart Account modes)
   */
  async getAddress() {
    if (!this.initialized) {
      await this.initialize();
    }

    if (this.useEOA) {
      // EOA mode - return regular wallet address
      return await this.eoaWallet.getAddress();
    } else {
      // Smart Account mode - return Smart Account address
      return await this.agentkit.getAddress();
    }
  }

  /**
   * Get EOA (Externally Owned Account) address directly from private key
   */
  getEOAAddress() {
    const { Wallet } = require('ethers');
    const wallet = new Wallet(this.privateKey);
    return wallet.address;
  }

  /**
   * Send transaction (handles both EOA and Smart Account modes)
   * 
   * @param {Object} txParams - Transaction parameters
   * @param {string} txParams.to - Recipient address
   * @param {string} txParams.data - Transaction data (optional)
   * @param {string} txParams.value - Value in wei (optional)
   * @returns {Promise<Object>} Transaction result with hash
   */
  async sendTransaction(txParams) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      if (this.useEOA) {
        // ===== EOA MODE (TESTNET) - User pays gas =====
        console.log('📤 Sending transaction via EOA (you pay gas)...');
        console.log('   To:', txParams.to);
        console.log('   Value:', txParams.value || '0');
        console.log('   Data:', txParams.data ? `${txParams.data.slice(0, 10)}...` : 'none');

        const tx = await this.eoaWallet.sendTransaction({
          to: txParams.to,
          data: txParams.data || '0x',
          value: BigInt(txParams.value || 0)
        });

        console.log('✅ Transaction sent!');
        console.log('   Transaction Hash:', tx.hash);

        // Wait for confirmation
        const receipt = await tx.wait();
        console.log('✅ Transaction confirmed!');
        console.log('   Block Number:', receipt.blockNumber);
        console.log('   ⚠️ You paid gas fees');

        return { hash: tx.hash, receipt };

      } else {
        // ===== SMART ACCOUNT MODE (MAINNET) - Gasless =====
        console.log('📤 Sending GASLESS transaction via Smart Account...');
        console.log('   To:', txParams.to);
        console.log('   Value:', txParams.value || '0');
        console.log('   Data:', txParams.data ? `${txParams.data.slice(0, 10)}...` : 'none');

        // CRITICAL: This uses Smart Account, NOT standard ethers.js wallet
        // Paymaster sponsors the gas fees - user pays NOTHING!
        const txResponse = await this.smartAccount.sendTransaction({
          to: txParams.to,
          data: txParams.data || '0x',
          value: BigInt(txParams.value || 0)
        });

        console.log('✅ Gasless transaction sent!');
        console.log('   User Operation Hash:', txResponse.hash);

        // Wait for confirmation
        const receipt = await txResponse.wait();
        console.log('✅ Transaction confirmed!');
        console.log('   Block Number:', receipt.blockNumber);
        console.log('   🎉 User paid ZERO gas fees!');

        return { hash: txResponse.hash, receipt };
      }
    } catch (error) {
      console.error('❌ Transaction failed:', error.message);
      throw error;
    }
  }

  /**
   * Execute a contract function call (handles both EOA and Smart Account modes)
   * 
   * @param {string} contractAddress - Contract address
   * @param {Array} abi - Contract ABI
   * @param {string} functionName - Function to call
   * @param {Array} args - Function arguments
   * @param {string} value - ETH value in wei (optional)
   * @returns {Promise<string>} Transaction hash
   */
  async executeContractFunction(contractAddress, abi, functionName, args = [], value = '0') {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const { Contract } = require('ethers');
      
      console.log(`📜 Executing contract function: ${functionName}`);
      console.log('   Contract:', contractAddress);
      console.log('   Args:', args);

      // Create contract interface to encode function data
      const iface = new Contract(contractAddress, abi).interface;
      const data = iface.encodeFunctionData(functionName, args);

      // Send gasless transaction via Smart Account
      return await this.sendTransaction({
        to: contractAddress,
        data: data,
        value: value
      });
    } catch (error) {
      console.error(`❌ Contract execution failed:`, error.message);
      throw error;
    }
  }

  /**
   * Read data from a contract (free, no transaction)
   * Works in both EOA and Smart Account modes
   * 
   * @param {string} contractAddress - Contract address
   * @param {Array} abi - Contract ABI
   * @param {string} functionName - Function to call
   * @param {Array} args - Function arguments
   * @returns {Promise<any>} Function return value
   */
  async readContract(contractAddress, abi, functionName, args = []) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      console.log(`📖 Reading contract: ${functionName}`);
      
      if (this.useEOA) {
        // Use EOA provider for read operations
        const { Contract } = require('ethers');
        const contract = new Contract(contractAddress, abi, this.eoaProvider);
        const result = await contract[functionName](...args);
        console.log('✅ Contract read successful (EOA mode)');
        return result;
      } else {
        // Use Smart Account's RPC provider for read operations
        const rpcProvider = this.smartAccount.rpcProvider;
        const result = await rpcProvider.readContract({
          address: contractAddress,
          abi: abi,
          functionName: functionName,
          args: args
        });
        console.log('✅ Contract read successful (Smart Account mode)');
        return result;
      }
    } catch (error) {
      console.error(`❌ Contract read failed:`, error.message);
      throw error;
    }
  }

  /**
   * Get balance of native token (AVAX)
   * 
   * @param {string} address - Address to check (optional, defaults to active wallet)
   * @returns {Promise<string>} Balance in wei
   */
  async getNativeBalance(address = null) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const targetAddress = address || await this.getAddress();
      
      if (this.useEOA) {
        const balance = await this.eoaProvider.getBalance(targetAddress);
        return balance.toString();
      } else {
        const rpcProvider = this.smartAccount.rpcProvider;
        const balance = await rpcProvider.getBalance({ address: targetAddress });
        return balance.toString();
      }
    } catch (error) {
      console.error('❌ Failed to get balance:', error.message);
      throw error;
    }
  }

  /**
   * Check if service is properly initialized
   * 
   * @returns {boolean}
   */
  isInitialized() {
    return this.initialized;
  }

  /**
   * Get service status and configuration
   * 
   * @returns {Object} Service status
   */
  async getStatus() {
    const status = {
      initialized: this.initialized,
      mode: this.useEOA ? 'EOA' : 'Smart Account',
      chainId: this.chainId,
      chainName: this.chainId === 43113 ? 'Avalanche Fuji Testnet' : 'Avalanche C-Chain Mainnet',
      rpcUrl: this.rpcUrl,
      hasApiKey: !!this.apiKey,
      hasPrivateKey: !!this.privateKey,
      usingSDK: this.useEOA ? false : true,
      gasless: this.useEOA ? false : true,
      walletAddress: null,
      eoaAddress: this.getEOAAddress()
    };

    if (this.initialized) {
      try {
        status.walletAddress = await this.getAddress();
      } catch (error) {
        console.error('Error getting wallet address:', error);
      }
    }

    return status;
  }

  /**
   * Send tokens to another address
   * 
   * @param {string} tokenSymbol - Token symbol (DAI, USDC, etc) or "AVAX" for native
   * @param {number} amount - Amount to send
   * @param {string} toAddress - Recipient address
   * @returns {Promise<Object>} Transaction result
   */
  async sendTokens(tokenSymbol, amount, toAddress) {
    if (!this.initialized) {
      await this.initialize();
    }

    const fujiConfig = require('../../config/avalanche-fuji');
    const { ethers } = require('ethers');

    try {
      const upperSymbol = tokenSymbol.toUpperCase();

      if (upperSymbol === 'AVAX') {
        // Send native AVAX
        console.log(`📤 Sending ${amount} AVAX to ${toAddress}...`);
        
        const tx = await this.sendTransaction({
          to: toAddress,
          value: ethers.parseEther(amount.toString()).toString(),
          data: '0x'
        });

        console.log(`✅ Sent ${amount} AVAX! TX: ${tx.hash}`);
        return { success: true, txHash: tx.hash };

      } else {
        // Send ERC20 token
        const tokenAddress = fujiConfig.TOKENS[upperSymbol];
        if (!tokenAddress) {
          throw new Error(`Unknown token: ${tokenSymbol}`);
        }

        console.log(`📤 Sending ${amount} ${tokenSymbol} to ${toAddress}...`);

        // ERC20 transfer
        const ERC20_ABI = ['function transfer(address to, uint256 amount) returns (bool)'];
        const tokenContract = new ethers.Contract(
          tokenAddress,
          ['function decimals() view returns (uint8)', ...ERC20_ABI],
          new ethers.JsonRpcProvider(fujiConfig.RPC_URL)
        );

        const decimals = await tokenContract.decimals();
        const amountWei = ethers.parseUnits(amount.toString(), decimals);

        const data = tokenContract.interface.encodeFunctionData('transfer', [
          toAddress,
          amountWei
        ]);

        const tx = await this.sendTransaction({
          to: tokenAddress,
          data,
          value: '0'
        });

        console.log(`✅ Sent ${amount} ${tokenSymbol}! TX: ${tx.hash}`);
        return { success: true, txHash: tx.hash };
      }
    } catch (error) {
      console.error(`❌ Failed to send tokens:`, error.message);
      return { success: false, error: error.message };
    }
  }
}

// Singleton instance
let instance = null;

/**
 * Get AgentKitService singleton instance
 * 
 * @returns {AgentKitService}
 */
function getAgentKitService() {
  if (!instance) {
    instance = new AgentKitService();
  }
  return instance;
}

module.exports = {
  AgentKitService,
  getAgentKitService
};


