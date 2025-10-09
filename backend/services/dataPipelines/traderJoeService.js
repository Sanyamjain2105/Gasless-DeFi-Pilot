const { ethers } = require('ethers');
const NodeCache = require('node-cache');
const fujiConfig = require('../../config/avalanche-fuji');

// Cache with 5 minute TTL
const cache = new NodeCache({ stdTTL: 300 });

// Trader Joe Router V2 ABI (minimal)
const ROUTER_ABI = [
  'function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)',
  'function factory() external pure returns (address)',
  'function WAVAX() external pure returns (address)'
];

// Trader Joe Factory ABI (minimal)
const FACTORY_ABI = [
  'function getPair(address tokenA, address tokenB) external view returns (address pair)',
  'function allPairs(uint) external view returns (address pair)',
  'function allPairsLength() external view returns (uint)'
];

// Trader Joe Pair ABI (minimal)
const PAIR_ABI = [
  'function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function totalSupply() external view returns (uint)',
  'function kLast() external view returns (uint)'
];

// ERC20 ABI (minimal)
const ERC20_ABI = [
  'function symbol() external view returns (string)',
  'function decimals() external view returns (uint8)',
  'function balanceOf(address account) external view returns (uint256)'
];

class TraderJoeService {
  constructor(rpcUrl = fujiConfig.RPC_URL) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.routerContract = new ethers.Contract(
      fujiConfig.TRADER_JOE.ROUTER_V2,
      ROUTER_ABI,
      this.provider
    );
    this.factoryContract = new ethers.Contract(
      fujiConfig.TRADER_JOE.FACTORY_V2,
      FACTORY_ABI,
      this.provider
    );
    
    console.log('✅ Trader Joe contracts initialized');
    console.log('  Router:', fujiConfig.TRADER_JOE.ROUTER_V2);
    console.log('  Factory:', fujiConfig.TRADER_JOE.FACTORY_V2);
  }

  /**
   * Get token info (symbol, decimals)
   * @param {string} tokenAddress 
   * @returns {Promise<Object>} Token information
   */
  async getTokenInfo(tokenAddress) {
    const cacheKey = `token_info_${tokenAddress}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
      const [symbol, decimals] = await Promise.all([
        tokenContract.symbol(),
        tokenContract.decimals()
      ]);

      const info = { symbol, decimals: Number(decimals), address: tokenAddress };
      cache.set(cacheKey, info);
      return info;
    } catch (error) {
      console.error(`Error fetching token info for ${tokenAddress}:`, error.message);
      return { symbol: 'UNKNOWN', decimals: 18, address: tokenAddress };
    }
  }

  /**
   * Get pair address for two tokens
   * @param {string} tokenA 
   * @param {string} tokenB 
   * @returns {Promise<string>} Pair address
   */
  async getPairAddress(tokenA, tokenB) {
    try {
      return await this.factoryContract.getPair(tokenA, tokenB);
    } catch (error) {
      console.error('Error fetching pair address:', error.message);
      throw error;
    }
  }

  /**
   * Get pair reserves and info
   * @param {string} pairAddress 
   * @returns {Promise<Object>} Pair data
   */
  async getPairInfo(pairAddress) {
    const cacheKey = `pair_info_${pairAddress}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const pairContract = new ethers.Contract(pairAddress, PAIR_ABI, this.provider);
      
      const [reserves, token0Address, token1Address, totalSupply] = await Promise.all([
        pairContract.getReserves(),
        pairContract.token0(),
        pairContract.token1(),
        pairContract.totalSupply()
      ]);

      const [token0Info, token1Info] = await Promise.all([
        this.getTokenInfo(token0Address),
        this.getTokenInfo(token1Address)
      ]);

      const result = {
        pairAddress,
        token0: {
          ...token0Info,
          reserve: ethers.formatUnits(reserves.reserve0, token0Info.decimals)
        },
        token1: {
          ...token1Info,
          reserve: ethers.formatUnits(reserves.reserve1, token1Info.decimals)
        },
        totalSupply: ethers.formatUnits(totalSupply, 18),
        price: Number(reserves.reserve1) / Number(reserves.reserve0),
        lastUpdate: new Date(Number(reserves.blockTimestampLast) * 1000).toISOString()
      };

      cache.set(cacheKey, result);
      return result;
    } catch (error) {
      console.error(`Error fetching pair info for ${pairAddress}:`, error.message);
      throw error;
    }
  }

  /**
   * Get quote for swap
   * @param {string} amountIn - Amount in (as string)
   * @param {Array<string>} path - Token path [tokenIn, tokenOut]
   * @returns {Promise<Object>} Quote data
   */
  async getSwapQuote(amountIn, path) {
    try {
      if (path.length < 2) {
        throw new Error('Path must contain at least 2 tokens');
      }

      // Get token info
      const [tokenInInfo, tokenOutInfo] = await Promise.all([
        this.getTokenInfo(path[0]),
        this.getTokenInfo(path[path.length - 1])
      ]);

      // Convert amount to wei
      const amountInWei = ethers.parseUnits(amountIn, tokenInInfo.decimals);

      // Get amounts out
      const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
      const amountOut = amounts[amounts.length - 1];

      // Calculate price impact (simplified)
      const amountOutFormatted = ethers.formatUnits(amountOut, tokenOutInfo.decimals);
      
      return {
        tokenIn: tokenInInfo.symbol,
        tokenOut: tokenOutInfo.symbol,
        amountIn,
        amountOut: amountOutFormatted,
        path,
        rate: Number(amountOutFormatted) / Number(amountIn),
        minimumAmountOut: (Number(amountOutFormatted) * 0.99).toFixed(tokenOutInfo.decimals) // 1% slippage
      };
    } catch (error) {
      console.error('Error getting swap quote:', error.message);
      throw error;
    }
  }

  /**
   * Get all pairs (limited to avoid RPC limits)
   * @param {number} limit - Max pairs to fetch
   * @returns {Promise<Array>} List of pairs
   */
  async getAllPairs(limit = 10) {
    try {
      const pairsLength = await this.factoryContract.allPairsLength();
      const totalPairs = Number(pairsLength);
      const fetchLimit = Math.min(limit, totalPairs);

      const pairPromises = [];
      for (let i = 0; i < fetchLimit; i++) {
        pairPromises.push(this.factoryContract.allPairs(i));
      }

      const pairAddresses = await Promise.all(pairPromises);

      // Fetch info for each pair
      const pairInfoPromises = pairAddresses.map(async (address) => {
        try {
          return await this.getPairInfo(address);
        } catch (error) {
          return null;
        }
      });

      const pairs = (await Promise.all(pairInfoPromises)).filter(p => p !== null);
      return pairs;
    } catch (error) {
      console.error('Error fetching all pairs:', error.message);
      return [];
    }
  }

  /**
   * Find best liquidity pools
   * @returns {Promise<Array>} Top liquidity pools
   */
  async getTopLiquidityPools() {
    const cacheKey = 'top_liquidity_pools';
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const pairs = await this.getAllPairs(20);
      
      // Calculate TVL (simplified: reserve0 * 2 assuming balanced pool)
      const pairsWithTVL = pairs.map(pair => ({
        ...pair,
        estimatedTVL: Number(pair.token0.reserve) * 2 // Simplified TVL calculation
      }));

      // Sort by TVL
      const topPools = pairsWithTVL
        .sort((a, b) => b.estimatedTVL - a.estimatedTVL)
        .slice(0, 10)
        .map(pool => ({
          pairAddress: pool.pairAddress,
          token0Symbol: pool.token0.symbol,
          token1Symbol: pool.token1.symbol,
          token0Reserve: pool.token0.reserve,
          token1Reserve: pool.token1.reserve,
          price: pool.price.toFixed(6),
          estimatedTVL: pool.estimatedTVL.toFixed(2)
        }));

      cache.set(cacheKey, topPools);
      return topPools;
    } catch (error) {
      console.error('Error getting top liquidity pools:', error.message);
      return [];
    }
  }

  /**
   * Get WAVAX price in terms of another token
   * @param {string} tokenAddress - Token to get price in
   * @returns {Promise<number>} AVAX price
   */
  async getAVAXPrice(tokenAddress = fujiConfig.TOKENS.USDC) {
    try {
      const wavax = fujiConfig.TOKENS.WAVAX;
      const quote = await this.getSwapQuote('1', [wavax, tokenAddress]);
      return Number(quote.amountOut);
    } catch (error) {
      console.error('Error fetching AVAX price:', error.message);
      return 0;
    }
  }

  /**
   * Get common trading pairs for a token
   * @param {string} tokenAddress 
   * @returns {Promise<Array>} Common pairs
   */
  async getCommonPairs(tokenAddress) {
    const wavax = fujiConfig.TOKENS.WAVAX;
    const usdc = fujiConfig.TOKENS.USDC;

    const commonTokens = [wavax, usdc].filter(t => t !== tokenAddress && t);

    const pairPromises = commonTokens.map(async (baseToken) => {
      try {
        const pairAddress = await this.getPairAddress(tokenAddress, baseToken);
        if (pairAddress === ethers.ZeroAddress) return null;
        
        return await this.getPairInfo(pairAddress);
      } catch (error) {
        return null;
      }
    });

    const pairs = (await Promise.all(pairPromises)).filter(p => p !== null);
    return pairs;
  }
}

module.exports = TraderJoeService;
