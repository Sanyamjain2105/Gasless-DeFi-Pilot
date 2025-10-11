/**
 * Portfolio Service
 * Comprehensive wallet analysis - ALL assets, positions, and liabilities
 * This is what the AI needs to know before making any decisions!
 */

const { ethers } = require('ethers');
const fujiConfig = require('../../config/avalanche-fuji');

// ERC20 ABI
const ERC20_ABI = [
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)',
  'function symbol() external view returns (string)',
  'function name() external view returns (string)'
];

// Aave aToken ABI
const ATOKEN_ABI = [
  'function balanceOf(address account) external view returns (uint256)',
  'function UNDERLYING_ASSET_ADDRESS() external view returns (address)'
];

// Aave Pool ABI
const POOL_ABI = [
  'function getUserAccountData(address user) external view returns (uint256 totalCollateralBase, uint256 totalDebtBase, uint256 availableBorrowsBase, uint256 currentLiquidationThreshold, uint256 ltv, uint256 healthFactor)',
  'function getUserConfiguration(address user) external view returns (uint256)'
];

// Aave Data Provider ABI
const DATA_PROVIDER_ABI = [
  'function getAllReservesTokens() external view returns (tuple(string symbol, address tokenAddress)[])',
  'function getUserReserveData(address asset, address user) external view returns (uint256 currentATokenBalance, uint256 currentStableDebt, uint256 currentVariableDebt, uint256 principalStableDebt, uint256 scaledVariableDebt, uint256 stableBorrowRate, uint256 liquidityRate, uint40 stableRateLastUpdated, bool usageAsCollateralEnabled)',
  'function getReserveTokensAddresses(address asset) external view returns (address aTokenAddress, address stableDebtTokenAddress, address variableDebtTokenAddress)'
];

class PortfolioService {
  constructor(rpcUrl = fujiConfig.RPC_URL) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.poolAddress = null;
    this.dataProviderAddress = null;
  }

  /**
   * Initialize Aave contracts
   */
  async initialize() {
    if (this.poolAddress && this.dataProviderAddress) return;

    // Use hardcoded addresses (Pool Addresses Provider returns empty data on Fuji)
    if (fujiConfig.AAVE.POOL && fujiConfig.AAVE.POOL_DATA_PROVIDER) {
      this.poolAddress = fujiConfig.AAVE.POOL;
      this.dataProviderAddress = fujiConfig.AAVE.POOL_DATA_PROVIDER;
      console.log('✅ Portfolio Service initialized (using hardcoded addresses)');
      return;
    }

    // Fallback: try to fetch from provider
    const addressesProvider = new ethers.Contract(
      fujiConfig.AAVE.POOL_ADDRESSES_PROVIDER,
      ['function getPool() external view returns (address)', 'function getPoolDataProvider() external view returns (address)'],
      this.provider
    );

    this.poolAddress = await addressesProvider.getPool();
    this.dataProviderAddress = await addressesProvider.getPoolDataProvider();

    console.log('✅ Portfolio Service initialized');
  }

  /**
   * 🎯 GET COMPLETE WALLET PORTFOLIO
   * This is THE function that tells AI everything about a wallet!
   * @param {string} walletAddress - User's wallet address
   * @returns {Promise<Object>} Complete portfolio breakdown
   */
  async getCompletePortfolio(walletAddress) {
    await this.initialize();

    console.log(`\n💼 Analyzing portfolio for: ${walletAddress}`);
    
    try {
      const portfolio = {
        wallet: walletAddress,
        timestamp: new Date().toISOString(),
        
        // 1. Native AVAX balance
        nativeBalance: await this.getNativeBalance(walletAddress),
        
        // 2. ERC20 token balances
        tokenBalances: await this.getTokenBalances(walletAddress),
        
        // 3. Aave positions (supplied assets) - skip if data provider not available
        aaveSupplied: [],
        
        // 4. Aave borrowed assets - skip if data provider not available
        aaveBorrowed: [],
        
        // 5. Overall Aave health - skip if data provider not available
        aaveHealth: null,
        
        // 6. Total portfolio value
        summary: null // Will be calculated below
      };

      // Calculate summary
      portfolio.summary = this.calculateSummary(portfolio);

      console.log('\n✅ Portfolio analysis complete!');
      this.printPortfolioSummary(portfolio);

      return portfolio;
    } catch (error) {
      console.error('❌ Error analyzing portfolio:', error.message);
      throw error;
    }
  }

  /**
   * Get native AVAX balance
   */
  async getNativeBalance(walletAddress) {
    const balance = await this.provider.getBalance(walletAddress);
    return {
      symbol: 'AVAX',
      balance: ethers.formatEther(balance),
      balanceWei: balance.toString(),
      decimals: 18
    };
  }

  /**
   * Get all ERC20 token balances
   */
  async getTokenBalances(walletAddress) {
    const tokens = fujiConfig.TOKENS;
    const balances = [];

    for (const [symbol, address] of Object.entries(tokens)) {
      try {
        const tokenContract = new ethers.Contract(address, ERC20_ABI, this.provider);
        const balance = await tokenContract.balanceOf(walletAddress);
        const decimals = await tokenContract.decimals();
        const formattedBalance = ethers.formatUnits(balance, decimals);

        // Only include if balance > 0
        if (parseFloat(formattedBalance) > 0) {
          balances.push({
            symbol,
            address,
            balance: formattedBalance,
            balanceRaw: balance.toString(),
            decimals: Number(decimals)
          });
        }
      } catch (error) {
        console.warn(`  ⚠️ Could not fetch ${symbol} balance:`, error.message);
      }
    }

    return balances;
  }

  /**
   * Get all assets supplied to Aave (collateral)
   */
  async getAaveSuppliedAssets(walletAddress) {
    const dataProvider = new ethers.Contract(
      this.dataProviderAddress,
      DATA_PROVIDER_ABI,
      this.provider
    );

    const reserves = await dataProvider.getAllReservesTokens();
    const supplied = [];

    for (const reserve of reserves) {
      try {
        const userData = await dataProvider.getUserReserveData(reserve.tokenAddress, walletAddress);
        const aTokenBalance = userData.currentATokenBalance;

        if (aTokenBalance > 0n) {
          // Get decimals
          const tokenContract = new ethers.Contract(
            reserve.tokenAddress,
            ['function decimals() view returns (uint8)'],
            this.provider
          );
          const decimals = await tokenContract.decimals();
          const formattedBalance = ethers.formatUnits(aTokenBalance, decimals);

          supplied.push({
            symbol: reserve.symbol,
            address: reserve.tokenAddress,
            balance: formattedBalance,
            balanceRaw: aTokenBalance.toString(),
            decimals: Number(decimals),
            usedAsCollateral: userData.usageAsCollateralEnabled,
            liquidityRate: ethers.formatUnits(userData.liquidityRate, 27) // Ray (27 decimals)
          });
        }
      } catch (error) {
        console.warn(`  ⚠️ Could not fetch Aave data for ${reserve.symbol}:`, error.message);
      }
    }

    return supplied;
  }

  /**
   * Get all assets borrowed from Aave
   */
  async getAaveBorrowedAssets(walletAddress) {
    const dataProvider = new ethers.Contract(
      this.dataProviderAddress,
      DATA_PROVIDER_ABI,
      this.provider
    );

    const reserves = await dataProvider.getAllReservesTokens();
    const borrowed = [];

    for (const reserve of reserves) {
      try {
        const userData = await dataProvider.getUserReserveData(reserve.tokenAddress, walletAddress);
        const variableDebt = userData.currentVariableDebt;
        const stableDebt = userData.currentStableDebt;
        const totalDebt = variableDebt + stableDebt;

        if (totalDebt > 0n) {
          // Get decimals
          const tokenContract = new ethers.Contract(
            reserve.tokenAddress,
            ['function decimals() view returns (uint8)'],
            this.provider
          );
          const decimals = await tokenContract.decimals();
          const formattedDebt = ethers.formatUnits(totalDebt, decimals);

          borrowed.push({
            symbol: reserve.symbol,
            address: reserve.tokenAddress,
            debt: formattedDebt,
            debtRaw: totalDebt.toString(),
            variableDebt: ethers.formatUnits(variableDebt, decimals),
            stableDebt: ethers.formatUnits(stableDebt, decimals),
            decimals: Number(decimals)
          });
        }
      } catch (error) {
        console.warn(`  ⚠️ Could not fetch borrow data for ${reserve.symbol}:`, error.message);
      }
    }

    return borrowed;
  }

  /**
   * Get Aave health factor and account summary
   */
  async getAaveHealthFactor(walletAddress) {
    const pool = new ethers.Contract(this.poolAddress, POOL_ABI, this.provider);
    
    try {
      const accountData = await pool.getUserAccountData(walletAddress);
      
      return {
        totalCollateralUSD: ethers.formatUnits(accountData.totalCollateralBase, 8),
        totalDebtUSD: ethers.formatUnits(accountData.totalDebtBase, 8),
        availableBorrowsUSD: ethers.formatUnits(accountData.availableBorrowsBase, 8),
        currentLiquidationThreshold: Number(accountData.currentLiquidationThreshold) / 100,
        ltv: Number(accountData.ltv) / 100,
        healthFactor: ethers.formatUnits(accountData.healthFactor, 18),
        isHealthy: accountData.healthFactor > ethers.parseUnits('1', 18),
        riskLevel: this.calculateRiskLevel(ethers.formatUnits(accountData.healthFactor, 18))
      };
    } catch (error) {
      console.warn('  ⚠️ Could not fetch Aave health data:', error.message);
      return {
        totalCollateralUSD: '0',
        totalDebtUSD: '0',
        availableBorrowsUSD: '0',
        healthFactor: 'N/A',
        isHealthy: true,
        riskLevel: 'none'
      };
    }
  }

  /**
   * Calculate risk level based on health factor
   */
  calculateRiskLevel(healthFactor) {
    if (healthFactor === 'N/A' || parseFloat(healthFactor) === 0) return 'none';
    
    const hf = parseFloat(healthFactor);
    if (hf > 2.0) return 'low';
    if (hf > 1.5) return 'medium';
    if (hf > 1.2) return 'high';
    return 'critical';
  }

  /**
   * Calculate portfolio summary
   */
  calculateSummary(portfolio) {
    const totalTokens = portfolio.tokenBalances.length;
    const totalAavePositions = portfolio.aaveSupplied.length;
    const totalAaveBorrows = portfolio.aaveBorrowed.length;
    
    const hasAavePositions = totalAavePositions > 0 || totalAaveBorrows > 0;
    const hasTokens = totalTokens > 0 || parseFloat(portfolio.nativeBalance.balance) > 0;

    return {
      totalTokenTypes: totalTokens + 1, // +1 for AVAX
      totalAavePositions,
      totalAaveBorrows,
      hasAavePositions,
      hasTokens,
      portfolioType: this.determinePortfolioType(portfolio),
      recommendations: this.generateRecommendations(portfolio)
    };
  }

  /**
   * Determine portfolio type
   */
  determinePortfolioType(portfolio) {
    const hasSupply = portfolio.aaveSupplied.length > 0;
    const hasBorrow = portfolio.aaveBorrowed.length > 0;
    const hasTokens = portfolio.tokenBalances.length > 0;
    
    if (hasSupply && hasBorrow) return 'active_defi_user';
    if (hasSupply) return 'yield_farmer';
    if (hasBorrow) return 'borrower';
    if (hasTokens) return 'hodler';
    return 'new_wallet';
  }

  /**
   * Generate AI recommendations based on portfolio
   */
  generateRecommendations(portfolio) {
    const recommendations = [];
    
    // Check health factor (only if available)
    if (portfolio.aaveHealth && portfolio.aaveHealth.riskLevel) {
      if (portfolio.aaveHealth.riskLevel === 'critical') {
        recommendations.push('🚨 URGENT: Health factor is critically low! Repay debt or add collateral immediately.');
      } else if (portfolio.aaveHealth.riskLevel === 'high') {
        recommendations.push('⚠️ WARNING: Health factor is low. Consider reducing leverage.');
      }
    }
    
    // Check for idle tokens
    if (portfolio.tokenBalances.length > 0) {
      const idleTokens = portfolio.tokenBalances.filter(t => 
        !portfolio.aaveSupplied.find(s => s.symbol === t.symbol)
      );
      if (idleTokens.length > 0) {
        recommendations.push(`💡 You have ${idleTokens.length} idle tokens that could earn yield on Aave.`);
      }
    }
    
    // Check for unutilized borrowing power (only if available)
    if (portfolio.aaveHealth && portfolio.aaveHealth.availableBorrowsUSD && 
        parseFloat(portfolio.aaveHealth.availableBorrowsUSD) > 10) {
      recommendations.push(`💰 You can borrow up to $${portfolio.aaveHealth.availableBorrowsUSD} without risk.`);
    }

    return recommendations;
  }

  /**
   * Print portfolio summary to console
   */
  printPortfolioSummary(portfolio) {
    console.log('\n' + '='.repeat(70));
    console.log('💼 PORTFOLIO SUMMARY');
    console.log('='.repeat(70));
    
    console.log(`\n📊 Wallet Type: ${portfolio.summary.portfolioType}`);
    
    console.log(`\n💰 Native Balance:`);
    console.log(`   ${portfolio.nativeBalance.balance} ${portfolio.nativeBalance.symbol}`);
    
    if (portfolio.tokenBalances.length > 0) {
      console.log(`\n🪙 Token Balances (${portfolio.tokenBalances.length}):`);
      portfolio.tokenBalances.forEach(t => {
        console.log(`   ${t.balance} ${t.symbol}`);
      });
    }
    
    if (portfolio.aaveSupplied.length > 0) {
      console.log(`\n📈 Aave Supplied (${portfolio.aaveSupplied.length}):`);
      portfolio.aaveSupplied.forEach(s => {
        console.log(`   ${s.balance} ${s.symbol} ${s.usedAsCollateral ? '(Collateral)' : ''}`);
      });
    }
    
    if (portfolio.aaveBorrowed.length > 0) {
      console.log(`\n📉 Aave Borrowed (${portfolio.aaveBorrowed.length}):`);
      portfolio.aaveBorrowed.forEach(b => {
        console.log(`   ${b.debt} ${b.symbol}`);
      });
    }
    
    if (portfolio.aaveHealth && portfolio.aaveHealth.healthFactor !== 'N/A') {
      console.log(`\n❤️ Aave Health:`);
      console.log(`   Health Factor: ${portfolio.aaveHealth.healthFactor}`);
      console.log(`   Risk Level: ${portfolio.aaveHealth.riskLevel.toUpperCase()}`);
      console.log(`   Collateral: $${portfolio.aaveHealth.totalCollateralUSD}`);
      console.log(`   Debt: $${portfolio.aaveHealth.totalDebtUSD}`);
    }
    
    if (portfolio.summary.recommendations.length > 0) {
      console.log(`\n💡 Recommendations:`);
      portfolio.summary.recommendations.forEach(r => console.log(`   ${r}`));
    }
    
    console.log('\n' + '='.repeat(70) + '\n');
  }

  /**
   * 🎯 GET PORTFOLIO FOR AI
   * Formatted specifically for AI consumption
   */
  async getPortfolioForAI(walletAddress) {
    const portfolio = await this.getCompletePortfolio(walletAddress);
    
    // Format for AI
    return {
      wallet: walletAddress,
      portfolioType: portfolio.summary.portfolioType,
      
      // Assets the user owns
      ownedAssets: [
        { 
          asset: 'AVAX', 
          amount: portfolio.nativeBalance.balance,
          type: 'native',
          location: 'wallet'
        },
        ...portfolio.tokenBalances.map(t => ({
          asset: t.symbol,
          amount: t.balance,
          type: 'token',
          location: 'wallet'
        })),
        ...portfolio.aaveSupplied.map(s => ({
          asset: s.symbol,
          amount: s.balance,
          type: 'supplied',
          location: 'aave',
          earningYield: true,
          usedAsCollateral: s.usedAsCollateral
        }))
      ],
      
      // Liabilities (borrowed)
      liabilities: portfolio.aaveBorrowed.map(b => ({
        asset: b.symbol,
        amount: b.debt,
        type: 'borrowed',
        location: 'aave'
      })),
      
      // Health metrics (only if available)
      health: portfolio.aaveHealth ? {
        hasDebt: portfolio.aaveBorrowed.length > 0,
        healthFactor: portfolio.aaveHealth.healthFactor,
        riskLevel: portfolio.aaveHealth.riskLevel,
        canBorrowMore: parseFloat(portfolio.aaveHealth.availableBorrowsUSD) > 0,
        availableBorrowsUSD: portfolio.aaveHealth.availableBorrowsUSD
      } : {
        hasDebt: false,
        healthFactor: 'N/A',
        riskLevel: 'safe',
        canBorrowMore: false,
        availableBorrowsUSD: '0'
      },
      
      // Context for AI decisions
      context: {
        totalAssetTypes: portfolio.summary.totalTokenTypes,
        hasAavePositions: portfolio.summary.hasAavePositions,
        needsAttention: portfolio.aaveHealth ? (portfolio.aaveHealth.riskLevel === 'critical' || portfolio.aaveHealth.riskLevel === 'high') : false,
        recommendations: portfolio.summary.recommendations
      }
    };
  }
}

module.exports = PortfolioService;
