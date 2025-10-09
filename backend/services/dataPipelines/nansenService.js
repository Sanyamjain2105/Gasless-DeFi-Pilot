const axios = require('axios');
const NodeCache = require('node-cache');

// Cache with 5 minute TTL (300 seconds)
const cache = new NodeCache({ stdTTL: 300 });

const NANSEN_BASE_URL = 'https://api.nansen.ai/api/v1';

class NansenService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: NANSEN_BASE_URL,
      headers: {
        'apiKey': apiKey,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Get current balance of a wallet address
   * @param {string} address - Wallet address
   * @param {string} chain - Blockchain (default: avalanche)
   * @returns {Promise} Balance data
   */
  async getCurrentBalance(address, chain = 'avalanche') {
    const cacheKey = `balance_${address}_${chain}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.post('/profiler/address/current-balance', {
        address,
        chain,
        hide_spam_token: true,
        pagination: {
          page: 1,
          per_page: 100
        }
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Nansen getCurrentBalance error:', error.message);
      throw error;
    }
  }

  /**
   * Get transaction history of a wallet
   * @param {string} address - Wallet address
   * @param {string} chain - Blockchain (default: avalanche)
   * @param {number} limit - Number of transactions (default: 50)
   * @returns {Promise} Transaction data
   */
  async getTransactions(address, chain = 'avalanche', limit = 50) {
    const cacheKey = `txs_${address}_${chain}_${limit}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      // Get transactions from last 30 days
      const toDate = new Date();
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - 30);

      const response = await this.client.post('/profiler/address/transactions', {
        address,
        chain,
        date: {
          from: fromDate.toISOString(),
          to: toDate.toISOString()
        },
        hide_spam_token: true,
        pagination: {
          page: 1,
          per_page: Math.min(limit, 20) // API max is 20 per page
        },
        order_by: [{
          field: 'block_timestamp',
          direction: 'DESC'
        }]
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Nansen getTransactions error:', error.message);
      throw error;
    }
  }

  /**
   * Get counterparties (who the wallet interacts with)
   * @param {string} address - Wallet address
   * @param {string} chain - Blockchain (default: avalanche)
   * @returns {Promise} Counterparty data
   */
  async getCounterparties(address, chain = 'avalanche') {
    const cacheKey = `counterparties_${address}_${chain}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.get('/profiler/address/counterparties', {
        params: { address, chain }
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Nansen getCounterparties error:', error.message);
      throw error;
    }
  }

  /**
   * Get DeFi holdings for a wallet address
   * @param {string} address - Wallet address
   * @param {string} chain - Blockchain (optional, for filtering if needed)
   * @returns {Promise} DeFi holdings with protocol positions
   */
  async getDeFiHoldings(address, chain = 'avalanche') {
    const cacheKey = `defi_${address}_${chain}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.client.post('/portfolio/defi-holdings', {
        wallet_address: address  // Note: parameter name is wallet_address, not address
      });
      cache.set(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Nansen getDeFiHoldings error:', error.message);
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', error.response.data);
      }
      throw error;
    }
  }

  /**
   * Analyze wallet to determine if it's "smart money"
   * This creates a simple scoring algorithm based on available free tier data
   * @param {string} address - Wallet address
   * @returns {Promise} Smart wallet score and analysis
   */
  async analyzeSmartWallet(address) {
    try {
      // Fetch all relevant data in parallel
      const [balance, transactions, defiHoldings] = await Promise.all([
        this.getCurrentBalance(address).catch(() => null),
        this.getTransactions(address, 'avalanche', 100).catch(() => null),
        this.getDeFiHoldings(address).catch(() => null)
      ]);

      // Calculate smart wallet score (0-100)
      let score = 0;
      const metrics = {
        totalValue: 0,
        transactionCount: 0,
        profitableTradesRatio: 0,
        defiEngagement: 0,
        activityLevel: 0
      };

      // Metric 1: Total portfolio value (max 20 points)
      if (balance && balance.data) {
        // Sum up all token values
        metrics.totalValue = balance.data.reduce((sum, token) => sum + (token.value_usd || 0), 0);
        score += Math.min(20, (metrics.totalValue / 100000) * 20);
      }

      // Metric 2: Transaction activity (max 20 points)
      if (transactions && transactions.data && transactions.data.length > 0) {
        metrics.transactionCount = transactions.data.length;
        score += Math.min(20, (transactions.data.length / 100) * 20);
        
        // Calculate activity level (transactions per day in last 30 days)
        const recentTxs = transactions.data.filter(tx => {
          const txDate = new Date(tx.block_timestamp);
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          return txDate > thirtyDaysAgo;
        });
        metrics.activityLevel = recentTxs.length / 30;
      }

      // Metric 3: DeFi engagement (max 30 points)
      // Use DeFi holdings data if available, otherwise fall back to token analysis
      if (defiHoldings && defiHoldings.summary) {
        // Use actual DeFi protocol engagement data
        metrics.defiEngagement = defiHoldings.summary.protocol_count || 0;
        const defiValue = defiHoldings.summary.total_value_usd || 0;
        
        // Score based on number of protocols and value
        const protocolScore = Math.min(15, (metrics.defiEngagement / 5) * 15);
        const valueScore = Math.min(15, (defiValue / 50000) * 15);
        score += protocolScore + valueScore;
      } else if (balance && balance.data) {
        // Fallback: Count number of different DeFi tokens held
        const defiTokens = balance.data.filter(token => 
          ['GMX', 'JOE', 'QI', 'BENQI', 'STG', 'SYN', 'SPELL', 'AAVE'].includes(token.token_symbol)
        );
        metrics.defiEngagement = defiTokens.length;
        score += Math.min(30, (defiTokens.length / 5) * 30);
      }

      // Metric 4: Profitability analysis (max 30 points)
      // Simple heuristic: if wallet value is significant
      if (metrics.totalValue > 10000) { // Assumes profitable if holding significant value
        metrics.profitableTradesRatio = 0.7; // Estimate
        score += 25;
      }

      return {
        address,
        score: Math.round(score),
        rating: score > 70 ? 'High' : score > 40 ? 'Medium' : 'Low',
        metrics,
        isSmartMoney: score > 60,
        rawData: {
          balance,
          transactionCount: transactions?.data?.length || 0,
          defiProtocols: defiHoldings?.summary?.protocol_count || 0,
          defiValue: defiHoldings?.summary?.total_value_usd || 0,
          defiTokenCount: balance?.data?.filter(t => 
            ['GMX', 'JOE', 'QI', 'BENQI', 'STG', 'SYN', 'SPELL', 'AAVE'].includes(t.token_symbol)
          ).length || 0
        }
      };
    } catch (error) {
      console.error('Error analyzing smart wallet:', error.message);
      throw error;
    }
  }

  /**
   * Find top smart money wallets by analyzing multiple addresses
   * @param {Array<string>} addresses - Array of wallet addresses to analyze
   * @returns {Promise} Sorted list of wallets by smart money score
   */
  async findTopWallets(addresses) {
    try {
      const analyses = await Promise.all(
        addresses.map(addr => this.analyzeSmartWallet(addr).catch(() => null))
      );

      // Filter out failed analyses and sort by score
      return analyses
        .filter(a => a !== null)
        .sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('Error finding top wallets:', error.message);
      throw error;
    }
  }
}

module.exports = NansenService;
