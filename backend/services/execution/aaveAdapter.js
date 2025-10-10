/**
 * Aave V3 Protocol Adapter
 * Encodes contract calls for Aave V3 lending protocol
 */

const { ethers } = require('ethers');
const fujiConfig = require('../../config/avalanche-fuji');

// Minimal ABI for ERC20 approve
const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)'
];

// Minimal ABI for Aave V3 Pool
const AAVE_POOL_ABI = [
  'function supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode) external',
  'function withdraw(address asset, uint256 amount, address to) external returns (uint256)',
  'function borrow(address asset, uint256 amount, uint256 interestRateMode, uint16 referralCode, address onBehalfOf) external',
  'function repay(address asset, uint256 amount, uint256 interestRateMode, address onBehalfOf) external returns (uint256)'
];

class AaveAdapter {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(fujiConfig.RPC_URL);
    this.poolAddress = null;
    this.initialized = false;
  }

  /**
   * Initialize Aave contracts (fetch pool address dynamically)
   */
  async initialize() {
    if (this.initialized) return;

    try {
      const PROVIDER_ABI = ['function getPool() external view returns (address)'];
      const addressesProvider = new ethers.Contract(
        fujiConfig.AAVE.POOL_ADDRESSES_PROVIDER,
        PROVIDER_ABI,
        this.provider
      );

      this.poolAddress = await addressesProvider.getPool();
      console.log('✅ Aave Adapter initialized');
      console.log('  Pool:', this.poolAddress);
      
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize Aave adapter:', error.message);
      throw error;
    }
  }

  /**
   * Encode ERC20 token approval for Aave Pool
   * @param {string} tokenAddress - Token to approve
   * @param {string} amount - Amount in token decimals (as string)
   * @returns {Promise<Object>} Transaction data
   */
  async encodeApprove(tokenAddress, amount) {
    await this.initialize();

    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
    
    // Get token decimals
    const decimalsContract = new ethers.Contract(
      tokenAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimals = await decimalsContract.decimals();
    
    const data = tokenContract.interface.encodeFunctionData('approve', [
      this.poolAddress,
      ethers.parseUnits(amount, decimals)
    ]);

    return {
      to: tokenAddress,
      data,
      value: '0',
      description: `Approve ${amount} tokens for Aave Pool`
    };
  }

  /**
   * Encode Aave supply (deposit) transaction
   * @param {string} assetAddress - Token address to supply
   * @param {string} amount - Amount in token decimals
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Transaction data
   */
  async encodeSupply(assetAddress, amount, userAddress) {
    await this.initialize();

    const poolContract = new ethers.Contract(this.poolAddress, AAVE_POOL_ABI, this.provider);
    
    // Get token decimals
    const tokenContract = new ethers.Contract(
      assetAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimals = await tokenContract.decimals();

    const data = poolContract.interface.encodeFunctionData('supply', [
      assetAddress,
      ethers.parseUnits(amount, decimals),
      userAddress,
      0 // referralCode
    ]);

    return {
      to: this.poolAddress,
      data,
      value: '0',
      description: `Supply ${amount} tokens to Aave Pool`,
      gasLimit: 500000
    };
  }

  /**
   * Encode Aave withdraw transaction
   * @param {string} assetAddress - Token address to withdraw
   * @param {string} amount - Amount to withdraw (or 'max' for all)
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<Object>} Transaction data
   */
  async encodeWithdraw(assetAddress, amount, userAddress) {
    await this.initialize();

    const poolContract = new ethers.Contract(this.poolAddress, AAVE_POOL_ABI, this.provider);
    
    // Get token decimals
    const tokenContract = new ethers.Contract(
      assetAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimals = await tokenContract.decimals();

    // If amount is 'max', use max uint256
    const withdrawAmount = amount === 'max' 
      ? ethers.MaxUint256
      : ethers.parseUnits(amount, decimals);

    const data = poolContract.interface.encodeFunctionData('withdraw', [
      assetAddress,
      withdrawAmount,
      userAddress
    ]);

    return {
      to: this.poolAddress,
      data,
      value: '0',
      description: amount === 'max' 
        ? 'Withdraw all tokens from Aave Pool'
        : `Withdraw ${amount} tokens from Aave Pool`,
      gasLimit: 500000
    };
  }

  /**
   * Encode Aave borrow transaction
   * @param {string} assetAddress - Token address to borrow
   * @param {string} amount - Amount to borrow
   * @param {string} userAddress - User's wallet address
   * @param {number} interestRateMode - 1 for stable, 2 for variable
   * @returns {Promise<Object>} Transaction data
   */
  async encodeBorrow(assetAddress, amount, userAddress, interestRateMode = 2) {
    await this.initialize();

    const poolContract = new ethers.Contract(this.poolAddress, AAVE_POOL_ABI, this.provider);
    
    // Get token decimals
    const tokenContract = new ethers.Contract(
      assetAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimals = await tokenContract.decimals();

    const data = poolContract.interface.encodeFunctionData('borrow', [
      assetAddress,
      ethers.parseUnits(amount, decimals),
      interestRateMode,
      0, // referralCode
      userAddress
    ]);

    return {
      to: this.poolAddress,
      data,
      value: '0',
      description: `Borrow ${amount} tokens from Aave Pool`,
      gasLimit: 500000
    };
  }

  /**
   * Encode Aave repay transaction
   * @param {string} assetAddress - Token address to repay
   * @param {string} amount - Amount to repay (or 'max' for all)
   * @param {string} userAddress - User's wallet address
   * @param {number} interestRateMode - 1 for stable, 2 for variable
   * @returns {Promise<Object>} Transaction data
   */
  async encodeRepay(assetAddress, amount, userAddress, interestRateMode = 2) {
    await this.initialize();

    const poolContract = new ethers.Contract(this.poolAddress, AAVE_POOL_ABI, this.provider);
    
    // Get token decimals
    const tokenContract = new ethers.Contract(
      assetAddress,
      ['function decimals() view returns (uint8)'],
      this.provider
    );
    const decimals = await tokenContract.decimals();

    // If amount is 'max', use max uint256
    const repayAmount = amount === 'max' 
      ? ethers.MaxUint256
      : ethers.parseUnits(amount, decimals);

    const data = poolContract.interface.encodeFunctionData('repay', [
      assetAddress,
      repayAmount,
      interestRateMode,
      userAddress
    ]);

    return {
      to: this.poolAddress,
      data,
      value: '0',
      description: amount === 'max'
        ? 'Repay all debt to Aave Pool'
        : `Repay ${amount} tokens to Aave Pool`,
      gasLimit: 500000
    };
  }

  /**
   * Get token address from symbol
   * @param {string} symbol - Token symbol (USDC, AVAX, etc.)
   * @returns {string} Token address
   */
  getTokenAddress(symbol) {
    const tokens = fujiConfig.TOKENS;
    const upperSymbol = symbol.toUpperCase();
    
    // Handle native AVAX (convert to WAVAX for Aave)
    if (upperSymbol === 'AVAX') {
      return tokens.WAVAX;
    }
    
    if (tokens[upperSymbol]) {
      return tokens[upperSymbol];
    }
    
    throw new Error(`Unknown token symbol: ${symbol}`);
  }
}

module.exports = new AaveAdapter();
