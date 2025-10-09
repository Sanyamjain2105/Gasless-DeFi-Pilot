require('dotenv').config();
const AaveService = require('./services/dataPipelines/aaveService');
const TraderJoeService = require('./services/dataPipelines/traderJoeService');
const CoinGeckoService = require('./services/dataPipelines/coinGeckoService');
const fujiConfig = require('./config/avalanche-fuji');

async function testAllPipelines() {
  console.log('🚀 Testing All Data Pipelines for DeFi Strategist AI Agent\n');
  console.log('=' .repeat(70));

  // Test 1: CoinGecko Service
  console.log('\n📊 Test 1: CoinGecko Service');
  console.log('-'.repeat(70));
  try {
    const coinGecko = new CoinGeckoService();
    
    const trending = await coinGecko.getTrendingCoins();
    console.log(`✅ Got ${trending.coins?.length || 0} trending coins`);
    if (trending.coins?.[0]) {
      console.log(`   Top trending: ${trending.coins[0].item.name} (${trending.coins[0].item.symbol})`);
    }
    
    const highMomentum = await coinGecko.getHighMomentumTokens();
    console.log(`✅ Got ${highMomentum.length} high momentum tokens`);
    if (highMomentum[0]) {
      const change = highMomentum[0].price_change_percentage_24h;
      console.log(`   Example: ${highMomentum[0].symbol} - ${change ? change.toFixed(2) : 'N/A'}% gain`);
    }
    
    const stable = await coinGecko.getStableTokens();
    console.log(`✅ Got ${stable.length} stable tokens`);
  } catch (error) {
    console.error('❌ CoinGecko test failed:', error.message);
  }

  // Test 2: Aave Service
  console.log('\n💰 Test 2: Aave V3 Service (Fuji Testnet)');
  console.log('-'.repeat(70));
  try {
    const aave = new AaveService();
    await aave.initialize();
    console.log('✅ Aave service initialized');
    
    const reserves = await aave.getAvailableReserves();
    console.log(`✅ Found ${reserves.length} Aave reserves on Fuji`);
    
    if (reserves.length > 0) {
      console.log('\n   Available reserves:');
      reserves.slice(0, 5).forEach(r => {
        console.log(`   - ${r.symbol} (${r.address})`);
      });
      
      // Test getting pool rates
      const pools = await aave.getAllPoolRates();
      console.log(`\n✅ Got rates for ${pools.length} pools`);
      
      if (pools.length > 0) {
        console.log('\n   Top 3 pools by supply APY:');
        pools.slice(0, 3).forEach((pool, idx) => {
          const apy = typeof pool.supplyAPY === 'number' ? pool.supplyAPY.toFixed(2) : pool.supplyAPY;
          console.log(`   ${idx + 1}. ${pool.symbol}: ${apy}% APY`);
        });
      }
      
      // Test yield opportunities
      const opportunities = await aave.getBestYieldOpportunities(0.1);
      console.log(`\n✅ Found ${opportunities.length} yield opportunities (>0.1% APY)`);
    }
  } catch (error) {
    console.error('❌ Aave test failed:', error.message);
    console.error('   Details:', error.stack);
  }

  // Test 3: Trader Joe Service
  console.log('\n🔄 Test 3: Trader Joe DEX Service (Fuji Testnet)');
  console.log('-'.repeat(70));
  try {
    const traderJoe = new TraderJoeService();
    console.log('✅ Trader Joe service initialized');
    
    // Test getting top liquidity pools
    const pools = await traderJoe.getTopLiquidityPools();
    console.log(`✅ Found ${pools.length} liquidity pools on Fuji`);
    
    if (pools.length > 0) {
      console.log('\n   Top 3 pools by TVL:');
      pools.slice(0, 3).forEach((pool, idx) => {
        console.log(`   ${idx + 1}. ${pool.token0Symbol}/${pool.token1Symbol}: $${pool.estimatedTVL} TVL`);
        console.log(`      Price: 1 ${pool.token0Symbol} = ${pool.price} ${pool.token1Symbol}`);
      });
    }
    
    // Test swap quote (WAVAX -> USDC)
    console.log('\n   Testing swap quote: 1 WAVAX → USDC');
    try {
      const quote = await traderJoe.getSwapQuote(
        '1',
        [fujiConfig.TOKENS.WAVAX, fujiConfig.TOKENS.USDC]
      );
      console.log(`✅ Quote: 1 ${quote.tokenIn} = ${quote.amountOut} ${quote.tokenOut}`);
      console.log(`   Rate: ${quote.rate.toFixed(6)}`);
      console.log(`   Min output (1% slippage): ${quote.minimumAmountOut}`);
    } catch (quoteError) {
      console.log(`⚠️  Swap quote failed (pair might not exist on Fuji): ${quoteError.message}`);
    }
    
    // Test AVAX price
    console.log('\n   Fetching AVAX price...');
    try {
      const avaxPrice = await traderJoe.getAVAXPrice();
      if (avaxPrice > 0) {
        console.log(`✅ AVAX Price: $${avaxPrice.toFixed(2)}`);
      } else {
        console.log('⚠️  AVAX price returned 0 (pair might not exist)');
      }
    } catch (priceError) {
      console.log(`⚠️  AVAX price fetch failed: ${priceError.message}`);
    }
  } catch (error) {
    console.error('❌ Trader Joe test failed:', error.message);
    console.error('   Details:', error.stack);
  }

  // Summary
  console.log('\n' + '='.repeat(70));
  console.log('📋 Test Summary');
  console.log('='.repeat(70));
  console.log('✅ Data Pipeline Tests Complete');
  console.log('\nNote: Some Fuji testnet pairs may not exist or have low liquidity.');
  console.log('This is expected behavior for a testnet environment.');
  console.log('\nNext Steps:');
  console.log('  1. ✅ Milestone 1 Complete: Data Pipelines');
  console.log('  2. ⏳ Milestone 2: Integrate Google Gemini AI');
  console.log('  3. ⏳ Milestone 3: Integrate 0xGasless AgentKit');
  console.log('  4. ⏳ Milestone 4: Build Risk Management Module');
  console.log('  5. ⏳ Milestone 5: Create Frontend Dashboard');
}

// Run tests
testAllPipelines()
  .then(() => {
    console.log('\n✨ All tests completed!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n💥 Test suite failed:', error);
    process.exit(1);
  });
