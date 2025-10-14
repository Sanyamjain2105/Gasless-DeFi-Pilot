const express = require('express');
const router = express.Router();
const { ethers } = require('ethers');
const fujiConfig = require('../../config/avalanche-fuji');
// Setup provider for Avalanche Fuji
const provider = new ethers.JsonRpcProvider(
  process.env.AVALANCHE_FUJI_RPC || 'https://api.avax-test.network/ext/bc/C/rpc'
);

// ERC20 ABI (just balanceOf)
const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

// Single source of truth: token list from config
const TOKEN_LIST = [
  { symbol: 'AVAX', address: ethers.ZeroAddress, decimals: 18, native: true },
  { symbol: 'USDC', address: fujiConfig.TOKENS.USDC, decimals: 6 },
  { symbol: 'USDT', address: fujiConfig.TOKENS.USDT, decimals: 6 },
];
const NansenService = require('../../services/dataPipelines/nansenService');
const CoinGeckoService = require('../../services/dataPipelines/coinGeckoService');
const DexScreenerService = require('../../services/dataPipelines/dexScreenerService');
const AaveService = require('../../services/dataPipelines/aaveService');
const TraderJoeService = require('../../services/dataPipelines/traderJoeService');

// Initialize services
const nansenService = new NansenService(process.env.NANSEN_API_KEY);
const coinGeckoService = new CoinGeckoService(process.env.COINGECKO_API_KEY);
const dexScreenerService = new DexScreenerService();
const aaveService = new AaveService();
const traderJoeService = new TraderJoeService();

/**
 * GET /api/data/smart-wallets
 * Get top smart money wallets for copy trading
 */
router.get('/smart-wallets', async (req, res) => {
  try {
    // For demo: analyze a predefined list of known active wallets
    // In production, you'd have a larger database of wallets to track
    const sampleWallets = [
      '0x1234567890123456789012345678901234567890', 
      '0x2234567890123456789012345678901234567890',
      '0x3234567890123456789012345678901234567890'
    ];

    const topWallets = await nansenService.findTopWallets(sampleWallets);
    
    res.json({
      success: true,
      data: topWallets,
      count: topWallets.length
    });
  } catch (error) {
    console.error('Error fetching smart wallets:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch smart wallets',
      message: error.message
    });
  }
});

/**
 * GET /api/data/wallet-analysis/:address
 * Analyze a specific wallet
 */
router.get('/wallet-analysis/:address', async (req, res) => {
  try {
    const { address } = req.params;
    const analysis = await nansenService.analyzeSmartWallet(address);
    
    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('Error analyzing wallet:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze wallet',
      message: error.message
    });
  }
});

/**
 * GET /api/data/opportunities
 * Get DeFi opportunities (high-yield pools, trending tokens)
 */
router.get('/opportunities', async (req, res) => {
  try {
    // Fetch data from multiple sources in parallel
    const [trendingCoins, highMomentum, stableTokens, highVolumePairs] = await Promise.all([
      coinGeckoService.getTrendingCoins().catch(() => ({ coins: [] })),
      coinGeckoService.getHighMomentumTokens().catch(() => []),
      coinGeckoService.getStableTokens().catch(() => []),
      dexScreenerService.getHighVolumePairs().catch(() => [])
    ]);

    res.json({
      success: true,
      data: {
        trending: trendingCoins.coins?.slice(0, 10) || [],
        highMomentum,
        stableCoins: stableTokens,
        liquidityPools: highVolumePairs
      }
    });
  } catch (error) {
    console.error('Error fetching opportunities:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch opportunities',
      message: error.message
    });
  }
});

/**
 * GET /api/data/trending-tokens
 * Get trending tokens from CoinGecko
 */
router.get('/trending-tokens', async (req, res) => {
  try {
    const trending = await coinGeckoService.getTrendingCoins();
    const highMomentum = await coinGeckoService.getHighMomentumTokens();
    
    res.json({
      success: true,
      data: {
        trending: trending.coins || [],
        highMomentum
      }
    });
  } catch (error) {
    console.error('Error fetching trending tokens:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending tokens',
      message: error.message
    });
  }
});

/**
 * GET /api/data/dex-pairs
 * Get DEX pairs data from DexScreener
 */
router.get('/dex-pairs', async (req, res) => {
  try {
    const [highVolume, newPairs, bestLiquidity] = await Promise.all([
      dexScreenerService.getHighVolumePairs(),
      dexScreenerService.getNewPairs(),
      dexScreenerService.getBestLiquidityPools()
    ]);
    
    res.json({
      success: true,
      data: {
        highVolume,
        newPairs,
        bestLiquidity
      }
    });
  } catch (error) {
    console.error('Error fetching DEX pairs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch DEX pairs',
      message: error.message
    });
  }
});

/**
 * GET /api/data/wallet-activity/:address
 * Get recent activity of a wallet (for copy trading)
 */
router.get('/wallet-activity/:address', async (req, res) => {
  try {
    const { address } = req.params;
    const { limit = 20 } = req.query;
    
    const [transactions, defiHoldings] = await Promise.all([
      nansenService.getTransactions(address, 'avalanche', parseInt(limit)),
      nansenService.getDeFiHoldings(address).catch(() => null)
    ]);
    
    res.json({
      success: true,
      data: {
        address,
        transactions,
        defiHoldings
      }
    });
  } catch (error) {
    console.error('Error fetching wallet activity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch wallet activity',
      message: error.message
    });
  }
});

/**
 * GET /api/data/aave/pools
 * Get Aave lending pool rates and APYs
 */
router.get('/aave/pools', async (req, res) => {
  try {
    await aaveService.initialize();
    const pools = await aaveService.getAllPoolRates();
    
    res.json({
      success: true,
      data: pools,
      count: pools.length
    });
  } catch (error) {
    console.error('Error fetching Aave pools:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch Aave pools',
      message: error.message
    });
  }
});

/**
 * GET /api/data/aave/yield-opportunities
 * Get best yield farming opportunities on Aave
 */
router.get('/aave/yield-opportunities', async (req, res) => {
  try {
    const { minAPY = 1.0 } = req.query;
    await aaveService.initialize();
    const opportunities = await aaveService.getBestYieldOpportunities(parseFloat(minAPY));
    
    res.json({
      success: true,
      data: opportunities,
      count: opportunities.length
    });
  } catch (error) {
    console.error('Error fetching yield opportunities:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch yield opportunities',
      message: error.message
    });
  }
});

/**
 * GET /api/data/aave/user/:address
 * Get user's wallet portfolio (direct blockchain query)
 */
router.get('/aave/user/:address', async (req, res) => {
  try {
    const { address } = req.params;
    console.log(`📊 Fetching portfolio for ${address}`);

    const provider = new ethers.JsonRpcProvider(fujiConfig.RPC_URL);

    
    const balances = [];

    // Native AVAX
    const avaxBalanceWei = await provider.getBalance(address);
    const avaxBalance = Number(ethers.formatEther(avaxBalanceWei));
    balances.push({ symbol: 'AVAX', balance: avaxBalance, balanceUSD: null });

    // ERC-20 tokens (skip any that revert)
    for (const t of TOKEN_LIST.filter(t => !t.native)) {
      try {
        const c = new ethers.Contract(t.address, ERC20_ABI, provider);
        const [symbol, decimals, bal] = await Promise.all([
          c.symbol().catch(() => t.symbol),
          c.decimals().catch(() => t.decimals),
          c.balanceOf(address),
        ]);
        const balance = Number(ethers.formatUnits(bal, decimals));
        balances.push({ symbol, balance, balanceUSD: null });
      } catch (e) {
        const reason = e?.reason || e?.message || 'unknown error';
        console.warn(`⚠️ Token balance fetch failed for ${t.symbol} at ${t.address}: ${reason}`);
        balances.push({ symbol: t.symbol, balance: 0, balanceUSD: null, skipped: true, reason });
      }
    }

    // Aggregate
    const tokenCount = balances.filter(b => b.balance > 0).length;
    const data = {
      address,
      network: 'Avalanche Fuji',
      avaxBalance: avaxBalance.toString(),
      tokenCount,
      tokens: balances,
      totalValueUSD: null, // fill with pricing if needed
    };

    res.json({ success: true, data });
  } catch (error) {
    console.error('❌ Portfolio endpoint error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/data/traderjoe/liquidity-pools
 * Get top liquidity pools on Trader Joe
 */
router.get('/traderjoe/liquidity-pools', async (req, res) => {
  try {
    const pools = await traderJoeService.getTopLiquidityPools();
    
    res.json({
      success: true,
      data: pools,
      count: pools.length
    });
  } catch (error) {
    console.error('Error fetching Trader Joe pools:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch liquidity pools',
      message: error.message
    });
  }
});

/**
 * POST /api/data/traderjoe/quote
 * Get swap quote from Trader Joe
 * Body: { amountIn: "1.0", tokenIn: "0x...", tokenOut: "0x..." }
 */
router.post('/traderjoe/quote', async (req, res) => {
  try {
    let { amountIn, tokenIn, tokenOut } = req.body;
    
    if (!amountIn || !tokenIn || !tokenOut) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: amountIn, tokenIn, tokenOut'
      });
    }

    // Normalize AVAX symbol or zero-address to WAVAX before quoting
    const WAVAX = fujiConfig.TOKENS.WAVAX;
    const normalize = (val) => {
      const s = String(val || '').toLowerCase();
      if (s === 'avax' || s === ethers.ZeroAddress.toLowerCase()) return WAVAX;
      return val;
    };

    tokenIn = normalize(tokenIn);
    tokenOut = normalize(tokenOut);

    console.log(`🔎 Quote request: amountIn=${amountIn}, tokenIn=${tokenIn}, tokenOut=${tokenOut}`);

    const quote = await traderJoeService.getSwapQuote(amountIn, [tokenIn, tokenOut]);
    
    res.json({
      success: true,
      data: quote
    });
  } catch (error) {
    console.error('❌ Error fetching swap quote:', error?.message || error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch swap quote',
      message: error?.message || 'unknown'
    });
  }
});

/**
 * GET /api/data/traderjoe/avax-price
 * Get AVAX price in USDC
 */
router.get('/traderjoe/avax-price', async (req, res) => {
  try {
    const price = await traderJoeService.getAVAXPrice();
    
    res.json({
      success: true,
      data: {
        token: 'AVAX',
        priceInUSDC: price
      }
    });
  } catch (error) {
    console.error('Error fetching AVAX price:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch AVAX price',
      message: error.message
    });
  }
});

module.exports = router;
