// Test script for data pipelines
// Run with: node testDataPipelines.js

require('dotenv').config();
const CoinGeckoService = require('./services/dataPipelines/coinGeckoService');
const DexScreenerService = require('./services/dataPipelines/dexScreenerService');

async function testDataPipelines() {
  console.log('🧪 Testing Data Pipelines...\n');

  // Test CoinGecko
  console.log('📊 Testing CoinGecko Service:');
  const coinGecko = new CoinGeckoService(process.env.COINGECKO_API_KEY);
  
  try {
    console.log('  - Fetching trending coins...');
    const trending = await coinGecko.getTrendingCoins();
    console.log(`  ✅ Got ${trending.coins?.length || 0} trending coins`);
    
    console.log('  - Fetching high momentum tokens...');
    const momentum = await coinGecko.getHighMomentumTokens();
    console.log(`  ✅ Got ${momentum.length} high momentum tokens`);
    if (momentum.length > 0) {
      console.log(`     Example: ${momentum[0].symbol} - ${momentum[0].priceChange24h.toFixed(2)}% gain`);
    }
    
    console.log('  - Fetching stable tokens...');
    const stable = await coinGecko.getStableTokens();
    console.log(`  ✅ Got ${stable.length} stable tokens`);
  } catch (error) {
    console.error('  ❌ CoinGecko Error:', error.message);
  }

  console.log('\n🔄 Testing DexScreener Service:');
  const dexScreener = new DexScreenerService();
  
  try {
    console.log('  - Fetching high volume pairs...');
    const pairs = await dexScreener.getHighVolumePairs();
    console.log(`  ✅ Got ${pairs.length} high volume pairs`);
    if (pairs.length > 0) {
      console.log(`     Example: ${pairs[0].baseToken.symbol}/${pairs[0].quoteToken.symbol} - $${(pairs[0].volume24h/1000000).toFixed(2)}M volume`);
    }
    
    console.log('  - Fetching best liquidity pools...');
    const liquidity = await dexScreener.getBestLiquidityPools();
    console.log(`  ✅ Got ${liquidity.length} liquidity pools`);
  } catch (error) {
    console.error('  ❌ DexScreener Error:', error.message);
  }

  console.log('\n✅ Data Pipeline Tests Complete!\n');
  console.log('💡 Note: Nansen tests require valid API key with credits.');
  console.log('   You can test Nansen endpoints via the API routes once server is running.');
}

testDataPipelines().catch(console.error);
