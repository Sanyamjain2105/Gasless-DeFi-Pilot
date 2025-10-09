const axios = require('axios');
const NodeCache = require('node-cache');

// Cache with 5 minute TTL
const cache = new NodeCache({ stdTTL: 300 });

const DEXSCREENER_BASE_URL = 'https://api.dexscreener.com/latest';

class DexScreenerService {
  constructor() {
    this.client = axios.create({
      baseURL: DEXSCREENER_BASE_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Search for pairs by token address
   * @param {string} tokenAddress - Token contract address
   * @returns {Promise} Pair data
   */
  async searchByToken(tokenAddress) {
    const cacheKey = `search_${tokenAddress}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get(`/dex/tokens/${tokenAddress}`);
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('DexScreener searchByToken error:', error.message);
      throw error;
    }
  }

  /**
   * Get trending pairs on Avalanche
   * @returns {Promise} Trending pairs
   */
  async getTrendingPairs() {
    const cacheKey = 'trending_avalanche';
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      // DexScreener doesn't have a direct trending endpoint
      // We'll search for popular Avalanche DEXes
      const response = await this.client.get('/dex/search', {
        params: { q: 'avalanche' }
      });
      
      if (response.data && response.data.pairs) {
        // Filter for Avalanche chain
        const avalanchePairs = response.data.pairs
          .filter(pair => pair.chainId === 'avalanche')
          .slice(0, 20);
        
        cache.set(cacheKey, avalanchePairs);
        return avalanchePairs;
      }
      
      return [];
    } catch (error) {
      console.error('DexScreener getTrendingPairs error:', error.message);
      return [];
    }
  }

  /**
   * Get pair information by pair address
   * @param {string} pairAddress - DEX pair address
   * @param {string} chainId - Chain ID (default: avalanche)
   * @returns {Promise} Pair details
   */
  async getPairInfo(pairAddress, chainId = 'avalanche') {
    const cacheKey = `pair_${chainId}_${pairAddress}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get(`/dex/pairs/${chainId}/${pairAddress}`);
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('DexScreener getPairInfo error:', error.message);
      throw error;
    }
  }

  /**
   * Find high-volume pairs on Avalanche
   * Good for identifying liquid trading opportunities
   * @returns {Promise} High volume pairs
   */
  async getHighVolumePairs() {
    try {
      const trending = await this.getTrendingPairs();
      
      // Sort by 24h volume
      const highVolume = trending
        .filter(pair => pair.volume && pair.volume.h24 > 100000) // >$100k volume
        .sort((a, b) => (b.volume?.h24 || 0) - (a.volume?.h24 || 0))
        .slice(0, 10)
        .map(pair => ({
          pairAddress: pair.pairAddress,
          baseToken: {
            symbol: pair.baseToken?.symbol,
            address: pair.baseToken?.address
          },
          quoteToken: {
            symbol: pair.quoteToken?.symbol,
            address: pair.quoteToken?.address
          },
          dexId: pair.dexId,
          priceUsd: pair.priceUsd,
          volume24h: pair.volume?.h24,
          priceChange24h: pair.priceChange?.h24,
          liquidity: pair.liquidity?.usd,
          url: pair.url
        }));

      return highVolume;
    } catch (error) {
      console.error('Error getting high volume pairs:', error.message);
      return [];
    }
  }

  /**
   * Find new pairs (potential early opportunities)
   * @returns {Promise} New pairs
   */
  async getNewPairs() {
    try {
      const trending = await this.getTrendingPairs();
      
      // Filter for recently created pairs (within last 7 days)
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      const newPairs = trending
        .filter(pair => {
          const createdAt = new Date(pair.pairCreatedAt).getTime();
          return createdAt > sevenDaysAgo && pair.liquidity?.usd > 10000; // Min $10k liquidity
        })
        .slice(0, 10)
        .map(pair => ({
          pairAddress: pair.pairAddress,
          baseToken: {
            symbol: pair.baseToken?.symbol,
            address: pair.baseToken?.address
          },
          quoteToken: {
            symbol: pair.quoteToken?.symbol,
            address: pair.quoteToken?.address
          },
          dexId: pair.dexId,
          createdAt: pair.pairCreatedAt,
          priceUsd: pair.priceUsd,
          liquidity: pair.liquidity?.usd,
          volume24h: pair.volume?.h24
        }));

      return newPairs;
    } catch (error) {
      console.error('Error getting new pairs:', error.message);
      return [];
    }
  }

  /**
   * Get best liquidity pools for stable swaps
   * @returns {Promise} High liquidity pairs
   */
  async getBestLiquidityPools() {
    try {
      const trending = await this.getTrendingPairs();
      
      // Sort by liquidity
      const bestLiquidity = trending
        .filter(pair => pair.liquidity?.usd > 50000) // Min $50k liquidity
        .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))
        .slice(0, 10)
        .map(pair => ({
          pairAddress: pair.pairAddress,
          baseToken: pair.baseToken?.symbol,
          quoteToken: pair.quoteToken?.symbol,
          dexId: pair.dexId,
          liquidity: pair.liquidity?.usd,
          volume24h: pair.volume?.h24,
          priceUsd: pair.priceUsd
        }));

      return bestLiquidity;
    } catch (error) {
      console.error('Error getting best liquidity pools:', error.message);
      return [];
    }
  }
}

module.exports = DexScreenerService;
