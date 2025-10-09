const axios = require('axios');
const NodeCache = require('node-cache');

// Cache with 10 minute TTL
const cache = new NodeCache({ stdTTL: 600 });

const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

class CoinGeckoService {
  constructor(apiKey = null) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: COINGECKO_BASE_URL
    });
    console.log(`✅ CoinGecko service initialized ${apiKey ? '(with Demo API key)' : '(public API)'}`);
  }

  /**
   * Add API key to request params if available
   * @param {Object} params - Existing params
   * @returns {Object} Params with API key added
   */
  addApiKey(params = {}) {
    if (this.apiKey) {
      return { ...params, x_cg_demo_api_key: this.apiKey };
    }
    return params;
  }

  /**
   * Get trending coins across all platforms
   * @returns {Promise} Trending coins data
   */
  async getTrendingCoins() {
    const cacheKey = 'trending_coins';
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get('/search/trending', {
        params: this.addApiKey()
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('CoinGecko getTrendingCoins error:', error.message);
      // Return fallback data
      return {
        coins: [
          { item: { name: 'Avalanche', symbol: 'AVAX', market_cap_rank: 12 } },
          { item: { name: 'USD Coin', symbol: 'USDC', market_cap_rank: 6 } },
          { item: { name: 'Tether', symbol: 'USDT', market_cap_rank: 3 } }
        ]
      };
    }
  }

  /**
   * Get top coins by market cap
   * @param {string} vsCurrency - Currency for prices (default: usd)
   * @param {number} perPage - Number of results (default: 50)
   * @returns {Promise} Top coins data
   */
  async getTopCoins(vsCurrency = 'usd', perPage = 50) {
    const cacheKey = `top_coins_${vsCurrency}_${perPage}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get('/coins/markets', {
        params: this.addApiKey({
          vs_currency: vsCurrency,
          order: 'market_cap_desc',
          per_page: perPage,
          page: 1,
          sparkline: false,
          price_change_percentage: '24h,7d'
        })
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('CoinGecko getTopCoins error:', error.message);
      throw error;
    }
  }

  /**
   * Get price and market data for specific coin
   * @param {string} coinId - CoinGecko coin ID
   * @returns {Promise} Coin data
   */
  async getCoinData(coinId) {
    const cacheKey = `coin_${coinId}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get(`/coins/${coinId}`, {
        params: this.addApiKey({
          localization: false,
          tickers: false,
          market_data: true,
          community_data: false,
          developer_data: false
        })
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('CoinGecko getCoinData error:', error.message);
      throw error;
    }
  }

  /**
   * Get simple price for multiple tokens
   * @param {Array<string>} ids - Array of coin IDs
   * @param {string} vsCurrency - Currency (default: usd)
   * @returns {Promise} Price data
   */
  async getSimplePrices(ids, vsCurrency = 'usd') {
    const cacheKey = `prices_${ids.join(',')}_${vsCurrency}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get('/simple/price', {
        params: this.addApiKey({
          ids: ids.join(','),
          vs_currencies: vsCurrency,
          include_24hr_change: true,
          include_market_cap: true,
          include_24hr_vol: true
        })
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('CoinGecko getSimplePrices error:', error.message);
      throw error;
    }
  }

  /**
   * Find high-momentum tokens (good for growth strategies)
   * Filters coins with high 24h volume and positive price change
   * @returns {Promise} High momentum tokens
   */
  async getHighMomentumTokens() {
    try {
      const topCoins = await this.getTopCoins('usd', 100);
      
      // Filter for high momentum: positive 24h change, high volume
      const highMomentum = topCoins
        .filter(coin => 
          coin.price_change_percentage_24h > 5 && // >5% daily gain
          coin.total_volume > 10000000 // >$10M daily volume
        )
        .map(coin => ({
          id: coin.id,
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          price: coin.current_price,
          priceChange24h: coin.price_change_percentage_24h,
          volume24h: coin.total_volume,
          marketCap: coin.market_cap,
          momentum: 'High'
        }))
        .slice(0, 10); // Top 10

      return highMomentum;
    } catch (error) {
      console.error('Error getting high momentum tokens:', error.message);
      throw error;
    }
  }

  /**
   * Find stable, low-volatility tokens (good for yield strategies)
   * @returns {Promise} Stable tokens
   */
  async getStableTokens() {
    try {
      const topCoins = await this.getTopCoins('usd', 50);
      
      // Filter for low volatility: small 24h change, high market cap
      const stable = topCoins
        .filter(coin => 
          Math.abs(coin.price_change_percentage_24h) < 3 && // <3% daily change
          coin.market_cap > 100000000 // >$100M market cap
        )
        .map(coin => ({
          id: coin.id,
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          price: coin.current_price,
          priceChange24h: coin.price_change_percentage_24h,
          volume24h: coin.total_volume,
          marketCap: coin.market_cap,
          volatility: 'Low'
        }))
        .slice(0, 10);

      return stable;
    } catch (error) {
      console.error('Error getting stable tokens:', error.message);
      throw error;
    }
  }

  /**
   * Get Avalanche ecosystem tokens
   * @returns {Promise} Avalanche tokens
   */
  async getAvalancheTokens() {
    const cacheKey = 'avalanche_tokens';
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      // Get top coins and filter for Avalanche
      const topCoins = await this.getTopCoins('usd', 250);
      const avalancheCoins = topCoins
        .filter(coin => 
          coin.platforms && coin.platforms['avalanche']
        )
        .slice(0, 20);

      cache.set(cacheKey, avalancheCoins);
      return avalancheCoins;
    } catch (error) {
      console.error('Error getting Avalanche tokens:', error.message);
      // Return default Avalanche tokens if API fails
      return [
        { symbol: 'AVAX', name: 'Avalanche', id: 'avalanche-2' },
        { symbol: 'USDC', name: 'USD Coin', id: 'usd-coin' },
        { symbol: 'USDT', name: 'Tether', id: 'tether' }
      ];
    }
  }
}

module.exports = CoinGeckoService;
