/**
 * Trader Joe DEX Adapter
 * Encodes contract calls for Trader Joe V2 Router
 */

const { ethers } = require('ethers');
const fujiConfig = require('../../config/avalanche-fuji');

// Minimal ABI for ERC20
const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)'
];

// Minimal ABI for Trader Joe Router V2
const ROUTER_ABI = [
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  'function swapExactAVAXForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)',
  'function swapExactTokensForAVAX(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  'function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)'
];

class TraderJoeAdapter {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(fujiConfig.RPC_URL);
    this.routerAddress = fujiConfig.TRADER_JOE.ROUTER_V2;
    this.routerContract = new ethers.Contract(
      this.routerAddress,
      ROUTER_ABI,
      this.provider
    );
    
    console.log('✅ Trader Joe Adapter initialized');
    console.log('  Router:', this.routerAddress);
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
   * Encode token swap transaction
   * @param {string} tokenInAddress - Input token address
   * @param {string} tokenOutAddress - Output token address
   * @param {string} amountIn - Input amount
   * @param {string} userAddress - User's wallet address
   * @param {number} slippageTolerance - Slippage tolerance (default 1%)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSwap(tokenInAddress, tokenOutAddress, amountIn, userAddress, slippageTolerance = 1.0) {
    // Get token decimals
    const tokenInContract = new ethers.Contract(
      tokenInAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimalsIn = await tokenInContract.decimals();

    // Parse amount in
    const amountInWei = ethers.parseUnits(amountIn, decimalsIn);

    // Get expected output amount
    const path = [tokenInAddress, tokenOutAddress];
    const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
    const expectedOut = amounts[amounts.length - 1];

    // Calculate minimum output with slippage
    const slippageMultiplier = BigInt(Math.floor((100 - slippageTolerance) * 100));
    const minAmountOut = (expectedOut * slippageMultiplier) / 10000n;

    // Deadline: 20 minutes from now
    const deadline = Math.floor(Date.now() / 1000) + 1200;

    // Encode swap function
    const data = this.routerContract.interface.encodeFunctionData('swapExactTokensForTokens', [
      amountInWei,
      minAmountOut,
      path,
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
    const expectedOutFormatted = ethers.formatUnits(expectedOut, decimalsOut);
    const minOutFormatted = ethers.formatUnits(minAmountOut, decimalsOut);

    return {
      to: this.routerAddress,
      data,
      value: '0',
      description: `Swap ${amountIn} tokens (expected output: ${expectedOutFormatted}, min: ${minOutFormatted})`,
      gasLimit: 500000,
      expectedOutput: expectedOutFormatted,
      minOutput: minOutFormatted
    };
  }

  /**
   * Encode AVAX to token swap
   * @param {string} tokenOutAddress - Output token address
   * @param {string} avaxAmount - AVAX amount to swap
   * @param {string} userAddress - User's wallet address
   * @param {number} slippageTolerance - Slippage tolerance (default 1%)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSwapAVAXForTokens(tokenOutAddress, avaxAmount, userAddress, slippageTolerance = 1.0) {
    const amountInWei = ethers.parseEther(avaxAmount);
    
    // Path: WAVAX -> Token
    const wavax = fujiConfig.TOKENS.WAVAX;
    const path = [wavax, tokenOutAddress];

    // Get expected output
    const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
    const expectedOut = amounts[amounts.length - 1];

    // Calculate minimum output with slippage
    const slippageMultiplier = BigInt(Math.floor((100 - slippageTolerance) * 100));
    const minAmountOut = (expectedOut * slippageMultiplier) / 10000n;

    // Deadline: 20 minutes from now
    const deadline = Math.floor(Date.now() / 1000) + 1200;

    // Encode swap function
    const data = this.routerContract.interface.encodeFunctionData('swapExactAVAXForTokens', [
      minAmountOut,
      path,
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
   * Encode token to AVAX swap
   * @param {string} tokenInAddress - Input token address
   * @param {string} amountIn - Input amount
   * @param {string} userAddress - User's wallet address
   * @param {number} slippageTolerance - Slippage tolerance (default 1%)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSwapTokensForAVAX(tokenInAddress, amountIn, userAddress, slippageTolerance = 1.0) {
    // Get token decimals
    const tokenInContract = new ethers.Contract(
      tokenInAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimalsIn = await tokenInContract.decimals();
    const amountInWei = ethers.parseUnits(amountIn, decimalsIn);

    // Path: Token -> WAVAX
    const wavax = fujiConfig.TOKENS.WAVAX;
    const path = [tokenInAddress, wavax];

    // Get expected output
    const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
    const expectedOut = amounts[amounts.length - 1];

    // Calculate minimum output with slippage
    const slippageMultiplier = BigInt(Math.floor((100 - slippageTolerance) * 100));
    const minAmountOut = (expectedOut * slippageMultiplier) / 10000n;

    // Deadline: 20 minutes from now
    const deadline = Math.floor(Date.now() / 1000) + 1200;

    // Encode swap function
    const data = this.routerContract.interface.encodeFunctionData('swapExactTokensForAVAX', [
      amountInWei,
      minAmountOut,
      path,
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
   * Get swap quote (simulation)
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
}

module.exports = new TraderJoeAdapter();
