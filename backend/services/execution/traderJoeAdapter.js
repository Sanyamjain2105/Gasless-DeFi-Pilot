/**
 * Trader Joe DEX Adapter - V2 Liquidity Book Support
 * Encodes contract calls for Trader Joe V2.1 LBRouter
 */

const { ethers } = require('ethers');
const fujiConfig = require('../../config/avalanche-fuji');

// Minimal ABI for ERC20
const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)'
];

// Trader Joe V2 Liquidity Book Router ABI
const LB_ROUTER_ABI = [
  // V2 swap functions use Path struct with bin steps
  'function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, tuple(uint256[] pairBinSteps, address[] tokenPath) path, address to, uint256 deadline) external returns (uint256 amountOut)',
  'function swapExactTokensForAVAX(uint256 amountIn, uint256 amountOutMinAVAX, tuple(uint256[] pairBinSteps, address[] tokenPath) path, address to, uint256 deadline) external returns (uint256 amountOut)',
  'function swapExactAVAXForTokens(uint256 amountOutMin, tuple(uint256[] pairBinSteps, address[] tokenPath) path, address to, uint256 deadline) external payable returns (uint256 amountOut)',
  // Legacy V1 functions (fallback if available)
  'function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)'
];

class TraderJoeAdapter {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(fujiConfig.RPC_URL);
    this.routerAddress = fujiConfig.TRADER_JOE.ROUTER_V2;
    this.routerContract = new ethers.Contract(
      this.routerAddress,
      LB_ROUTER_ABI,
      this.provider
    );
    
    // Default bin steps (fee tiers) for Liquidity Book
    // Try these in order: 20bps (standard), 15bps (common), 1bps (stablecoins)
    this.defaultBinSteps = [20, 15, 1];
    
    console.log('✅ Trader Joe V2 Liquidity Book Adapter initialized');
    console.log('  LBRouter:', this.routerAddress);
    console.log('  Default bin steps:', this.defaultBinSteps);
  }

  /**
   * Determine best bin step (fee tier) for a token pair
   * @param {string} tokenInSymbol - Input token symbol
   * @param {string} tokenOutSymbol - Output token symbol
   * @returns {number} Bin step (fee tier in basis points)
   */
  getBinStepForPair(tokenInSymbol, tokenOutSymbol) {
    // Stablecoin pairs use 1bps (0.01%)
    const stablecoins = ['USDC', 'USDT', 'DAI', 'USDC_AAVE', 'USDT_AAVE', 'DAI_AAVE'];
    const isStablePair = stablecoins.includes(tokenInSymbol) && stablecoins.includes(tokenOutSymbol);
    
    if (isStablePair) return 1;
    
    // AVAX pairs typically use 15-20bps
    if (tokenInSymbol === 'AVAX' || tokenOutSymbol === 'AVAX') return 20;
    
    // Default to 20bps for other pairs
    return 20;
  }

  /**
   * Encode ERC20 token approval for Trader Joe Router
   * @param {string} tokenAddress - Token to approve
   * @param {string} amount - Amount in token decimals
   * @returns {Promise<Object>} Transaction data
   */
  async encodeApprove(tokenAddress, amount) {
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
    
    // Get token decimals
    const decimalsContract = new ethers.Contract(
      tokenAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimals = await decimalsContract.decimals();

    const data = tokenContract.interface.encodeFunctionData('approve', [
      this.routerAddress,
      ethers.parseUnits(amount, decimals)
    ]);

    return {
      to: tokenAddress,
      data,
      value: '0',
      description: `Approve ${amount} tokens for Trader Joe Router`
    };
  }

  /**
   * Encode token swap transaction (V2 Liquidity Book)
   * @param {string} tokenInAddress - Input token address
   * @param {string} tokenOutAddress - Output token address  
   * @param {string} amountIn - Input amount
   * @param {string} userAddress - User's wallet address
   * @param {number} slippageTolerance - Slippage tolerance (default 1%)
   * @param {string} tokenInSymbol - Input token symbol (for bin step selection)
   * @param {string} tokenOutSymbol - Output token symbol (for bin step selection)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSwap(tokenInAddress, tokenOutAddress, amountIn, userAddress, slippageTolerance = 1.0, tokenInSymbol = '', tokenOutSymbol = '') {
    // Get token decimals
    const tokenInContract = new ethers.Contract(
      tokenInAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimalsIn = await tokenInContract.decimals();

    // Parse amount in
    const amountInWei = ethers.parseUnits(amountIn, decimalsIn);

    // Determine bin step (fee tier) for this pair
    const binStep = this.getBinStepForPair(tokenInSymbol, tokenOutSymbol);
    console.log(`  📊 Using bin step: ${binStep}bps (${binStep/100}% fee)`);

    // For now, estimate output with 3% slippage assumption (since we can't query easily)
    // In production, you'd query the LBQuoter contract
    const estimatedOut = amountInWei * 97n / 100n; // Rough 3% estimate
    
    // Calculate minimum output with user's slippage tolerance
    const slippageMultiplier = BigInt(Math.floor((100 - slippageTolerance) * 100));
    const minAmountOut = (estimatedOut * slippageMultiplier) / 10000n;

    // Deadline: 20 minutes from now
    const deadline = Math.floor(Date.now() / 1000) + 1200;

    // Build Liquidity Book Path struct
    const path = {
      pairBinSteps: [binStep], // Array of bin steps (one per hop)
      tokenPath: [tokenInAddress, tokenOutAddress] // Array of tokens
    };

    console.log(`  📝 Path:`, {
      binSteps: path.pairBinSteps,
      tokens: path.tokenPath
    });

    // Encode swap function for V2 Liquidity Book
    const data = this.routerContract.interface.encodeFunctionData('swapExactTokensForTokens', [
      amountInWei,
      minAmountOut,
      path, // V2 uses Path struct instead of simple array
      userAddress,
      deadline
    ]);

    // Format expected output for display
    const tokenOutContract = new ethers.Contract(
      tokenOutAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimalsOut = await tokenOutContract.decimals();
    const estimatedOutFormatted = ethers.formatUnits(estimatedOut, decimalsOut);
    const minOutFormatted = ethers.formatUnits(minAmountOut, decimalsOut);

    return {
      to: this.routerAddress,
      data,
      value: '0',
      description: `Swap ${amountIn} tokens (estimated: ~${estimatedOutFormatted}, min: ${minOutFormatted})`,
      gasLimit: 500000,
      expectedOutput: estimatedOutFormatted,
      minOutput: minOutFormatted
    };
  }

  /**
   * Encode AVAX to token swap (V2 Liquidity Book)
   * @param {string} tokenOutAddress - Output token address
   * @param {string} avaxAmount - AVAX amount to swap
   * @param {string} userAddress - User's wallet address
   * @param {number} slippageTolerance - Slippage tolerance (default 1%)
   * @param {string} tokenOutSymbol - Output token symbol (for bin step selection)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSwapAVAXForTokens(tokenOutAddress, avaxAmount, userAddress, slippageTolerance = 1.0, tokenOutSymbol = '') {
    const amountInWei = ethers.parseEther(avaxAmount);
    
    // Determine bin step for AVAX pair
    const binStep = this.getBinStepForPair('AVAX', tokenOutSymbol);
    console.log(`  📊 Using bin step: ${binStep}bps (${binStep/100}% fee)`);
    
    // Estimate output with 3% slippage assumption
    const estimatedOut = amountInWei * 97n / 100n;

    // Calculate minimum output with slippage
    const slippageMultiplier = BigInt(Math.floor((100 - slippageTolerance) * 100));
    const minAmountOut = (estimatedOut * slippageMultiplier) / 10000n;

    // Deadline: 20 minutes from now
    const deadline = Math.floor(Date.now() / 1000) + 1200;

    // Build Liquidity Book Path struct
    const wavax = fujiConfig.TOKENS.WAVAX;
    const path = {
      pairBinSteps: [binStep],
      tokenPath: [wavax, tokenOutAddress]
    };

    // Encode swap function for V2
    const data = this.routerContract.interface.encodeFunctionData('swapExactAVAXForTokens', [
      minAmountOut,
      path, // V2 uses Path struct
      userAddress,
      deadline
    ]);

    return {
      to: this.routerAddress,
      data,
      value: amountInWei.toString(),
      description: `Swap ${avaxAmount} AVAX for tokens`,
      gasLimit: 500000
    };
  }

  /**
   * Encode token to AVAX swap (V2 Liquidity Book)
   * @param {string} tokenInAddress - Input token address
   * @param {string} amountIn - Input amount
   * @param {string} userAddress - User's wallet address
   * @param {number} slippageTolerance - Slippage tolerance (default 1%)
   * @param {string} tokenInSymbol - Input token symbol (for bin step selection)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSwapTokensForAVAX(tokenInAddress, amountIn, userAddress, slippageTolerance = 1.0, tokenInSymbol = '') {
    // Get token decimals
    const tokenInContract = new ethers.Contract(
      tokenInAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimalsIn = await tokenInContract.decimals();
    const amountInWei = ethers.parseUnits(amountIn, decimalsIn);

    // Determine bin step for AVAX pair
    const binStep = this.getBinStepForPair(tokenInSymbol, 'AVAX');
    console.log(`  📊 Using bin step: ${binStep}bps (${binStep/100}% fee)`);

    // Estimate output with 3% slippage assumption
    const estimatedOut = amountInWei * 97n / 100n;

    // Calculate minimum output with slippage
    const slippageMultiplier = BigInt(Math.floor((100 - slippageTolerance) * 100));
    const minAmountOut = (estimatedOut * slippageMultiplier) / 10000n;

    // Deadline: 20 minutes from now
    const deadline = Math.floor(Date.now() / 1000) + 1200;

    // Build Liquidity Book Path struct
    const wavax = fujiConfig.TOKENS.WAVAX;
    const path = {
      pairBinSteps: [binStep],
      tokenPath: [tokenInAddress, wavax]
    };

    // Encode swap function for V2
    const data = this.routerContract.interface.encodeFunctionData('swapExactTokensForAVAX', [
      amountInWei,
      minAmountOut,
      path, // V2 uses Path struct
      userAddress,
      deadline
    ]);

    return {
      to: this.routerAddress,
      data,
      value: '0',
      description: `Swap ${amountIn} tokens for AVAX`,
      gasLimit: 500000
    };
  }

  /**
   * Get swap quote (simulation) - Simplified for V2
   * Note: V2 quoter contract would give better quotes, but this works as fallback
   * @param {string} tokenInAddress - Input token
   * @param {string} tokenOutAddress - Output token
   * @param {string} amountIn - Input amount
   * @returns {Promise<Object>} Quote data
   */
  async getQuote(tokenInAddress, tokenOutAddress, amountIn) {
    try {
      // Get token decimals
      const tokenInContract = new ethers.Contract(
        tokenInAddress,
        ['function decimals() view returns (uint8)', 'function symbol() view returns (string)'],
        this.provider
      );
      const tokenOutContract = new ethers.Contract(
        tokenOutAddress,
        ['function decimals() view returns (uint8)', 'function symbol() view returns (string)'],
        this.provider
      );

      const [decimalsIn, symbolIn, decimalsOut, symbolOut] = await Promise.all([
        tokenInContract.decimals(),
        tokenInContract.symbol(),
        tokenOutContract.decimals(),
        tokenOutContract.symbol()
      ]);

      const amountInWei = ethers.parseUnits(amountIn, decimalsIn);
      const path = [tokenInAddress, tokenOutAddress];

      const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
      const expectedOut = amounts[amounts.length - 1];
      const expectedOutFormatted = ethers.formatUnits(expectedOut, decimalsOut);

      return {
        tokenIn: symbolIn,
        tokenOut: symbolOut,
        amountIn,
        expectedOutput: expectedOutFormatted,
        priceImpact: 'Low', // Simplified
        route: `${symbolIn} → ${symbolOut}`
      };
    } catch (error) {
      console.error('Failed to get quote:', error.message);
      throw error;
    }
  }

  /**
   * Get token address from symbol
   * @param {string} symbol - Token symbol
   * @returns {string} Token address
   */
  getTokenAddress(symbol) {
    const tokens = fujiConfig.TOKENS;
    const upperSymbol = symbol.toUpperCase();
    
    // Handle native AVAX (convert to WAVAX for swaps)
    if (upperSymbol === 'AVAX') {
      return tokens.WAVAX;
    }
    
    if (tokens[upperSymbol]) {
      return tokens[upperSymbol];
    }
    
    throw new Error(`Unknown token symbol: ${symbol}`);
  }

  // ============================================
  // HIGH-LEVEL EXECUTION METHODS (encode + execute)
  // ============================================

  /**
   * Swap tokens (full execution) - V2 Liquidity Book
   */
  async swap(tokenInSymbol, tokenOutSymbol, amountIn, userAddress, slippageTolerance = 1.0) {
    const { getAgentKitService } = require('./agentKitService');
    const agentKit = getAgentKitService();
    await agentKit.initialize();
    
    if (!userAddress) {
      userAddress = await agentKit.getAddress();
    }
    
    const tokenInAddress = this.getTokenAddress(tokenInSymbol);
    const tokenOutAddress = this.getTokenAddress(tokenOutSymbol);
    
    // Step 1: Approve
    console.log(`  1️⃣ Approving ${amountIn} ${tokenInSymbol}...`);
    const approveTx = await this.encodeApprove(tokenInAddress, amountIn.toString());
    const approveResult = await agentKit.sendTransaction(approveTx);
    console.log(`  ✅ Approved! TX: ${approveResult.hash}`);
    
    // Step 2: Swap (pass symbols for bin step selection)
    console.log(`  2️⃣ Swapping ${amountIn} ${tokenInSymbol} → ${tokenOutSymbol}...`);
    const swapTx = await this.encodeSwap(
      tokenInAddress, 
      tokenOutAddress, 
      amountIn.toString(), 
      userAddress, 
      slippageTolerance,
      tokenInSymbol,  // Pass symbol for V2 bin step selection
      tokenOutSymbol  // Pass symbol for V2 bin step selection
    );
    const result = await agentKit.sendTransaction(swapTx);
    console.log(`  ✅ Swapped! TX: ${result.hash}`);
    
    return {
      success: true,
      txHash: result.hash,
      approveTxHash: approveResult.hash
    };
  }

  /**
   * Swap AVAX for tokens (full execution) - V2 Liquidity Book
   */
  async swapAVAXForTokens(tokenOutSymbol, avaxAmount, userAddress, slippageTolerance = 1.0) {
    const { getAgentKitService } = require('./agentKitService');
    const agentKit = getAgentKitService();
    await agentKit.initialize();
    
    if (!userAddress) {
      userAddress = await agentKit.getAddress();
    }
    
    const tokenOutAddress = this.getTokenAddress(tokenOutSymbol);
    
    console.log(`  🪙 Swapping ${avaxAmount} AVAX → ${tokenOutSymbol}...`);
    const swapTx = await this.encodeSwapAVAXForTokens(
      tokenOutAddress, 
      avaxAmount.toString(), 
      userAddress, 
      slippageTolerance,
      tokenOutSymbol  // Pass symbol for V2 bin step selection
    );
    const result = await agentKit.sendTransaction(swapTx);
    console.log(`  ✅ Swapped! TX: ${result.hash}`);
    
    return {
      success: true,
      txHash: result.hash
    };
  }

  /**
   * Swap tokens for AVAX (full execution) - V2 Liquidity Book
   */
  async swapTokensForAVAX(tokenInSymbol, amountIn, userAddress, slippageTolerance = 1.0) {
    const { getAgentKitService } = require('./agentKitService');
    const agentKit = getAgentKitService();
    await agentKit.initialize();
    
    if (!userAddress) {
      userAddress = await agentKit.getAddress();
    }
    
    const tokenInAddress = this.getTokenAddress(tokenInSymbol);
    
    // Step 1: Approve
    console.log(`  1️⃣ Approving ${amountIn} ${tokenInSymbol}...`);
    const approveTx = await this.encodeApprove(tokenInAddress, amountIn.toString());
    const approveResult = await agentKit.sendTransaction(approveTx);
    console.log(`  ✅ Approved! TX: ${approveResult.hash}`);
    
    // Step 2: Swap (pass symbol for V2 bin step selection)
    console.log(`  2️⃣ Swapping ${amountIn} ${tokenInSymbol} → AVAX...`);
    const swapTx = await this.encodeSwapTokensForAVAX(
      tokenInAddress, 
      amountIn.toString(), 
      userAddress, 
      slippageTolerance,
      tokenInSymbol  // Pass symbol for V2 bin step selection
    );
    const result = await agentKit.sendTransaction(swapTx);
    console.log(`  ✅ Swapped! TX: ${result.hash}`);
    
    return {
      success: true,
      txHash: result.hash,
      approveTxHash: approveResult.hash
    };
  }
}

module.exports = new TraderJoeAdapter();

