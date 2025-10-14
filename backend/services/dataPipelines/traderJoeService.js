const { ethers } = require('ethers');
const NodeCache = require('node-cache');
const fujiConfig = require('../../config/avalanche-fuji');

// Cache with 5 minute TTL
const cache = new NodeCache({ stdTTL: 300 });

// Legacy Trader Joe V2 (Uniswap-like) ABIs
const V2_ROUTER_ABI = [
  'function getAmountsOut(uint256 amountIn, address[] calldata path) view returns (uint256[] memory amounts)'
];

const V2_FACTORY_ABI = [
  'function getPair(address tokenA, address tokenB) external view returns (address pair)'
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

    // Use legacy v2 router/factory for quoting (compatible with getAmountsOut / getPair)
    this.v2Router = new ethers.Contract(
      fujiConfig.TRADER_JOE.ROUTER_V2_OLD,
      V2_ROUTER_ABI,
      this.provider
    );
    this.v2Factory = new ethers.Contract(
      fujiConfig.TRADER_JOE.FACTORY_V2_OLD,
      V2_FACTORY_ABI,
      this.provider
    );

    // Keep LB addresses for future extensions (do not call getPair on LB factory)
    this.lbRouterAddress = fujiConfig.TRADER_JOE.ROUTER_V2;
    this.lbFactoryAddress = fujiConfig.TRADER_JOE.FACTORY_V2;

    console.log('✅ Trader Joe contracts initialized');
    console.log('  Router (legacy v2):', fujiConfig.TRADER_JOE.ROUTER_V2_OLD);
    console.log('  Factory (legacy v2):', fujiConfig.TRADER_JOE.FACTORY_V2_OLD);
    console.log('  LBRouter (v2.1):', this.lbRouterAddress);
    console.log('  LBFactory (v2.1):', this.lbFactoryAddress);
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
      return await this.v2Factory.getPair(tokenA, tokenB);
    } catch (error) {
      console.warn(`⚠️ getPair (legacy v2) failed for ${tokenA} / ${tokenB}: ${error?.reason || error?.message}`);
      return ethers.ZeroAddress;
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
  // async getSwapQuote(amountIn, path) {
  //   try {
  //     console.log(`hi there`);
  //     if (path.length < 2) {
  //       throw new Error('Path must contain at least 2 tokens');
  //     }
  //     console.log(`Getting swap quote for ${amountIn} from ${path[0]} to ${path[1]}`);
  //     // Get token info
  //     const [tokenInInfo, tokenOutInfo] = await Promise.all([
  //       this.getTokenInfo(path[0]),
  //       this.getTokenInfo(path[1])
  //     ]);
  //     console.log(`Token In: ${tokenInInfo.symbol}, Token Out: ${tokenOutInfo.symbol}`);
  //     // Convert amount to wei
  //     const amountInWei = ethers.parseUnits(amountIn, tokenInInfo.decimals);

  //     // Get amounts out
  //     const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
  //     const amountOut = amounts[amounts.length - 1];

  //     // Calculate price impact (simplified)
  //     const amountOutFormatted = ethers.formatUnits(amountOut, tokenOutInfo.decimals);
      
  //     return {
  //       tokenIn: tokenInInfo.symbol,
  //       tokenOut: tokenOutInfo.symbol,
  //       amountIn,
  //       amountOut: amountOutFormatted,
  //       path,
  //       rate: Number(amountOutFormatted) / Number(amountIn),
  //       minimumAmountOut: (Number(amountOutFormatted) * 0.99).toFixed(tokenOutInfo.decimals) // 1% slippage
  //     };
  //   } catch (error) {
  //     console.error('Error getting swap quote:', error.message);
  //     throw error;
  //   }
  // }


  async getSwapQuote(amountIn, path) {
    try {
      if (!Array.isArray(path) || path.length < 2) {
        throw new Error('Invalid path');
      }

      const net = await this.provider.getNetwork();
      if (Number(net.chainId) !== 43113) {
        throw new Error(`Wrong chainId ${net.chainId}. Use Avalanche Fuji (43113).`);
      }

      // Normalize AVAX/native to WAVAX address
      const normalizeToken = (t) => {
        if (!t) return t;
        const key = String(t).toLowerCase();
        if (key === 'avax' || key === 'native' || key === ethers.ZeroAddress.toLowerCase()) return fujiConfig.TOKENS.WAVAX;
        return t;
      };
      const normalizedPath = path.map(normalizeToken);

      const tokenIn = normalizedPath[0];
      const tokenOut = normalizedPath[normalizedPath.length - 1];

      // Get token info for decimals/symbols
      const [tokenInInfo, tokenOutInfo] = await Promise.all([
        this.getTokenInfo(tokenIn),
        this.getTokenInfo(tokenOut)
      ]);

      // Candidate paths: direct and via WAVAX if neither end is WAVAX
      const candidatePaths = [normalizedPath];
      if (
        tokenIn.toLowerCase() !== fujiConfig.TOKENS.WAVAX.toLowerCase() &&
        tokenOut.toLowerCase() !== fujiConfig.TOKENS.WAVAX.toLowerCase()
      ) {
        candidatePaths.push([tokenIn, fujiConfig.TOKENS.WAVAX, tokenOut]);
      }

      const amountInWei = ethers.parseUnits(amountIn.toString(), tokenInInfo.decimals);
      let bestQuote = null;

      for (const p of candidatePaths) {
        try {
          // Validate pair exists for each hop on legacy v2 factory
          let valid = true;
          for (let i = 0; i < p.length - 1; i++) {
            const pair = await this.getPairAddress(p[i], p[i + 1]);
            if (!pair || pair === ethers.ZeroAddress) {
              console.warn(`No legacy v2 pair for ${p[i]} -> ${p[i + 1]} (path ${p.join(' -> ')})`);
              valid = false;
              break;
            }
          }
          if (!valid) continue;

          // Use legacy v2 router for getAmountsOut
          const amounts = await this.v2Router.getAmountsOut(amountInWei, p);
          const out = amounts[amounts.length - 1];
          const outFormatted = ethers.formatUnits(out, tokenOutInfo.decimals);
          console.log(`🔎 Quote (legacy v2) for path ${p.join(' -> ')}: in=${amountInWei.toString()} out=${out.toString()} (${outFormatted} ${tokenOutInfo.symbol})`);

          if (!bestQuote || BigInt(out) > BigInt(bestQuote._rawOut)) {
            bestQuote = {
              tokenIn: tokenInInfo.symbol,
              tokenOut: tokenOutInfo.symbol,
              amountIn: amountIn.toString(),
              amountOut: outFormatted,
              expectedOutput: outFormatted,
              path: p,
              rate: Number(outFormatted) / Number(amountIn),
              minimumAmountOut: (Number(outFormatted) * 0.99).toFixed(Math.min(tokenOutInfo.decimals, 8)),
              minOutput: (Number(outFormatted) * 0.99).toFixed(Math.min(tokenOutInfo.decimals, 8)),
              _rawOut: out.toString() // internal comparator
            };
          }
        } catch (inner) {
          console.warn(`Path attempt failed on legacy v2 for ${p.join(' -> ')}: ${inner?.reason || inner?.message}`);
        }
      }

      if (!bestQuote) {
        throw new Error('No valid quote found across candidate paths (legacy v2)');
      }
      // Remove internal field
      delete bestQuote._rawOut;
      return bestQuote;
    } catch (error) {
      console.error('❌ Error getting swap quote (legacy v2):', error.message);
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
      const tokensMap = fujiConfig.TOKENS || {};
      const tokenList = Object.values(tokensMap).filter(Boolean);

      const pairs = [];
      for (let i = 0; i < tokenList.length; i++) {
        for (let j = i + 1; j < tokenList.length; j++) {
          try {
            const pairAddress = await this.getPairAddress(tokenList[i], tokenList[j]);
            if (pairAddress && pairAddress !== ethers.ZeroAddress) {
              const info = await this.getPairInfo(pairAddress);
              pairs.push(info);
              if (pairs.length >= limit) return pairs;
            }
          } catch (e) {
            // skip
          }
        }
      }
      return pairs;
    } catch (error) {
      console.error('Error getting pairs:', error.message);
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
