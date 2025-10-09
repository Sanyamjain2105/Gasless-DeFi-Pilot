const { ethers } = require('ethers');
const NodeCache = require('node-cache');
const fujiConfig = require('../../config/avalanche-fuji');

// Cache with 5 minute TTL
const cache = new NodeCache({ stdTTL: 300 });

// Minimal ABI for Aave V3 Pool
const POOL_ABI = [
  'function getReserveData(address asset) external view returns (tuple(uint256 configuration, uint128 liquidityIndex, uint128 currentLiquidityRate, uint128 variableBorrowIndex, uint128 currentVariableBorrowRate, uint128 currentStableBorrowRate, uint40 lastUpdateTimestamp, uint16 id, address aTokenAddress, address stableDebtTokenAddress, address variableDebtTokenAddress, address interestRateStrategyAddress, uint128 accruedToTreasury, uint128 unbacked, uint128 isolationModeTotalDebt))',
  'function getUserAccountData(address user) external view returns (uint256 totalCollateralBase, uint256 totalDebtBase, uint256 availableBorrowsBase, uint256 currentLiquidationThreshold, uint256 ltv, uint256 healthFactor)'
];

// Minimal ABI for Aave Pool Addresses Provider
const PROVIDER_ABI = [
  'function getPool() external view returns (address)',
  'function getPoolDataProvider() external view returns (address)',
  'function getPriceOracle() external view returns (address)'
];

// Minimal ABI for Aave Protocol Data Provider
const DATA_PROVIDER_ABI = [
  'function getAllReservesTokens() external view returns (tuple(string symbol, address tokenAddress)[])',
  'function getReserveConfigurationData(address asset) external view returns (uint256 decimals, uint256 ltv, uint256 liquidationThreshold, uint256 liquidationBonus, uint256 reserveFactor, bool usageAsCollateralEnabled, bool borrowingEnabled, bool stableBorrowRateEnabled, bool isActive, bool isFrozen)',
  'function getReserveData(address asset) external view returns (uint256 unbacked, uint256 accruedToTreasuryScaled, uint256 totalAToken, uint256 totalStableDebt, uint256 totalVariableDebt, uint256 liquidityRate, uint256 variableBorrowRate, uint256 stableBorrowRate, uint256 averageStableBorrowRate, uint256 liquidityIndex, uint256 variableBorrowIndex, uint40 lastUpdateTimestamp)'
];

class AaveService {
  constructor(rpcUrl = fujiConfig.RPC_URL) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.addressesProvider = new ethers.Contract(
      fujiConfig.AAVE.POOL_ADDRESSES_PROVIDER,
      PROVIDER_ABI,
      this.provider
    );
    this.poolContract = null;
    this.dataProviderContract = null;
  }

  /**
   * Initialize pool and data provider contracts
   */
  async initialize() {
    if (this.poolContract && this.dataProviderContract) return;

    try {
      const poolAddress = await this.addressesProvider.getPool();
      const dataProviderAddress = await this.addressesProvider.getPoolDataProvider();

      this.poolContract = new ethers.Contract(poolAddress, POOL_ABI, this.provider);
      this.dataProviderContract = new ethers.Contract(
        dataProviderAddress,
        DATA_PROVIDER_ABI,
        this.provider
      );

      console.log('✅ Aave contracts initialized');
      console.log('  Pool:', poolAddress);
      console.log('  Data Provider:', dataProviderAddress);
    } catch (error) {
      console.error('Failed to initialize Aave contracts:', error.message);
      throw error;
    }
  }

  /**
   * Get all available reserves (tokens) in Aave
   * @returns {Promise<Array>} List of reserves with symbols and addresses
   */
  async getAvailableReserves() {
    const cacheKey = 'aave_reserves';
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    await this.initialize();

    try {
      const reserves = await this.dataProviderContract.getAllReservesTokens();
      const formattedReserves = reserves.map(r => ({
        symbol: r.symbol,
        address: r.tokenAddress
      }));

      cache.set(cacheKey, formattedReserves);
      return formattedReserves;
    } catch (error) {
      console.error('Error fetching Aave reserves:', error.message);
      return [];
    }
  }

  /**
   * Get reserve data including APYs
   * @param {string} assetAddress - Token address
   * @returns {Promise<Object>} Reserve data with APYs
   */
  async getReserveData(assetAddress) {
    const cacheKey = `aave_reserve_${assetAddress}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    await this.initialize();

    try {
      const [reserveData, configData] = await Promise.all([
        this.dataProviderContract.getReserveData(assetAddress),
        this.dataProviderContract.getReserveConfigurationData(assetAddress)
      ]);

      // Convert rates from Ray (27 decimals) to percentage
      const RAY = 10n ** 27n;
      const SECONDS_PER_YEAR = 31536000n;

      const liquidityRate = reserveData.liquidityRate;
      const variableBorrowRate = reserveData.variableBorrowRate;
      const stableBorrowRate = reserveData.stableBorrowRate;

      // Calculate APY: (1 + rate/secondsPerYear)^secondsPerYear - 1
      const supplyAPY = this.calculateAPY(liquidityRate);
      const variableBorrowAPY = this.calculateAPY(variableBorrowRate);
      const stableBorrowAPY = this.calculateAPY(stableBorrowRate);

      const result = {
        address: assetAddress,
        supplyAPY: supplyAPY.toFixed(2),
        variableBorrowAPY: variableBorrowAPY.toFixed(2),
        stableBorrowAPY: stableBorrowAPY.toFixed(2),
        totalSupplied: ethers.formatUnits(reserveData.totalAToken, configData.decimals),
        totalBorrowed: (
          Number(ethers.formatUnits(reserveData.totalVariableDebt, configData.decimals)) +
          Number(ethers.formatUnits(reserveData.totalStableDebt, configData.decimals))
        ).toFixed(2),
        utilizationRate: this.calculateUtilizationRate(
          reserveData.totalAToken,
          reserveData.totalVariableDebt + reserveData.totalStableDebt
        ),
        ltv: Number(configData.ltv) / 100, // Convert from basis points
        liquidationThreshold: Number(configData.liquidationThreshold) / 100,
        canBeCollateral: configData.usageAsCollateralEnabled,
        canBeBorrowed: configData.borrowingEnabled,
        isActive: configData.isActive,
        isFrozen: configData.isFrozen
      };

      cache.set(cacheKey, result);
      return result;
    } catch (error) {
      console.error(`Error fetching reserve data for ${assetAddress}:`, error.message);
      throw error;
    }
  }

  /**
   * Calculate APY from rate (simplified)
   * @param {BigInt} rate - Rate in Ray units
   * @returns {number} APY as percentage
   */
  calculateAPY(rate) {
    const RAY = 10 ** 27;
    const SECONDS_PER_YEAR = 31536000;
    
    const ratePerSecond = Number(rate) / RAY;
    const apy = ((1 + ratePerSecond) ** SECONDS_PER_YEAR - 1) * 100;
    
    return apy;
  }

  /**
   * Calculate utilization rate
   * @param {BigInt} totalSupply 
   * @param {BigInt} totalBorrow 
   * @returns {string} Utilization rate as percentage
   */
  calculateUtilizationRate(totalSupply, totalBorrow) {
    if (totalSupply === 0n) return '0.00';
    const rate = (Number(totalBorrow) / Number(totalSupply)) * 100;
    return rate.toFixed(2);
  }

  /**
   * Get all pool rates (best opportunities)
   * @returns {Promise<Array>} Sorted list of pools by supply APY
   */
  async getAllPoolRates() {
    try {
      const reserves = await this.getAvailableReserves();
      
      const ratesPromises = reserves.map(async (reserve) => {
        try {
          const data = await this.getReserveData(reserve.address);
          return {
            symbol: reserve.symbol,
            address: reserve.address,
            ...data
          };
        } catch (error) {
          console.error(`Failed to get data for ${reserve.symbol}:`, error.message);
          return null;
        }
      });

      const rates = (await Promise.all(ratesPromises)).filter(r => r !== null && r.isActive);
      
      // Sort by supply APY (highest first)
      return rates.sort((a, b) => parseFloat(b.supplyAPY) - parseFloat(a.supplyAPY));
    } catch (error) {
      console.error('Error getting all pool rates:', error.message);
      return [];
    }
  }

  /**
   * Get user account data
   * @param {string} userAddress - User wallet address
   * @returns {Promise<Object>} User account data
   */
  async getUserAccountData(userAddress) {
    await this.initialize();

    try {
      const accountData = await this.poolContract.getUserAccountData(userAddress);
      
      return {
        totalCollateralUSD: ethers.formatUnits(accountData.totalCollateralBase, 8), // Base currency has 8 decimals
        totalDebtUSD: ethers.formatUnits(accountData.totalDebtBase, 8),
        availableBorrowsUSD: ethers.formatUnits(accountData.availableBorrowsBase, 8),
        currentLiquidationThreshold: Number(accountData.currentLiquidationThreshold) / 100,
        ltv: Number(accountData.ltv) / 100,
        healthFactor: ethers.formatUnits(accountData.healthFactor, 18),
        isHealthy: accountData.healthFactor > ethers.parseUnits('1', 18)
      };
    } catch (error) {
      console.error('Error fetching user account data:', error.message);
      throw error;
    }
  }

  /**
   * Find best yield opportunities
   * @param {number} minAPY - Minimum APY threshold
   * @returns {Promise<Array>} High-yield opportunities
   */
  async getBestYieldOpportunities(minAPY = 1.0) {
    const allRates = await this.getAllPoolRates();
    
    return allRates
      .filter(pool => 
        parseFloat(pool.supplyAPY) >= minAPY &&
        pool.canBeCollateral &&
        !pool.isFrozen
      )
      .slice(0, 5); // Top 5 opportunities
  }
}

module.exports = AaveService;
