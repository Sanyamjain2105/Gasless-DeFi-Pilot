/**
 * Test Reasoning Agent with real-world scenario:
 * "I want to maximize my yield by swapping 10% of least liquid asset to best asset"
 */

require('dotenv').config();
const toolbox = require('./services/aiAgent/toolbox');
const PortfolioService = require('./services/dataPipelines/portfolioService');
const AaveService = require('./services/dataPipelines/aaveService');
const DexScreenerService = require('./services/dataPipelines/dexScreenerService');

const USER_WALLET = '0x08A7B24A72A89df3F72bDD04E914820A034E33F5';

async function testComplexScenario() {
  console.log('\n' + '='.repeat(80));
  console.log('🧪 TESTING REASONING AGENT WITH COMPLEX SCENARIO');
  console.log('='.repeat(80));
  console.log('\n📝 User Request:');
  console.log('"I want to maximize my yield by swapping 10% of least liquid asset');
  console.log('to best yielding asset"');
  console.log('\n' + '='.repeat(80));

  try {
    // STEP 1: Get user's portfolio
    console.log('\n\n📊 STEP 1: Fetching user portfolio...');
    console.log('-'.repeat(80));
    
    const portfolioResult = await toolbox.executeTool('get_portfolio_for_ai', {
      address: USER_WALLET
    });

    console.log('\n✅ Portfolio loaded:');
    console.log(`   Total Assets: ${portfolioResult.ownedAssets.length}`);
    portfolioResult.ownedAssets.forEach(asset => {
      console.log(`   - ${asset.symbol}: ${asset.balance} (≈$${asset.valueUSD})`);
    });

    // STEP 2: Get liquidity data from DEX
    console.log('\n\n🔄 STEP 2: Fetching DEX liquidity data...');
    console.log('-'.repeat(80));
    
    const liquidityPools = await toolbox.executeTool('get_best_liquidity_pools', {});
    
    console.log(`\n✅ Found ${liquidityPools.length} high-liquidity pools`);
    if (liquidityPools.length > 0) {
      console.log('   Top 3 pools:');
      liquidityPools.slice(0, 3).forEach(pool => {
        console.log(`   - ${pool.baseToken}/${pool.quoteToken}: $${pool.liquidity?.toLocaleString()} liquidity`);
      });
    }

    // STEP 3: Use Reasoning Agent to find least liquid asset
    console.log('\n\n🧠 STEP 3: Reasoning Agent analyzing least liquid asset...');
    console.log('-'.repeat(80));
    
    const leastLiquidAnalysis = await toolbox.executeTool('find_least_liquid_asset', {
      portfolio: portfolioResult,
      liquidityData: liquidityPools
    });

    console.log('\n✅ LEAST LIQUID ASSET IDENTIFIED:');
    console.log(`   Asset: ${leastLiquidAnalysis.leastLiquidAsset.symbol}`);
    console.log(`   Balance: ${leastLiquidAnalysis.leastLiquidAsset.balance}`);
    console.log(`   Reason: ${leastLiquidAnalysis.leastLiquidAsset.reason}`);
    
    console.log('\n📊 Full Liquidity Ranking:');
    leastLiquidAnalysis.liquidityRanking.forEach((asset, index) => {
      console.log(`   ${index + 1}. ${asset.symbol} - Score: ${asset.liquidityScore}/10`);
      console.log(`      ${asset.reason}`);
    });

    // STEP 4: Get Aave yield opportunities
    console.log('\n\n💰 STEP 4: Fetching best yield opportunities...');
    console.log('-'.repeat(80));
    
    const aavePools = await toolbox.executeTool('get_best_yield_opportunities', {});
    
    console.log(`\n✅ Found ${aavePools.length} yield opportunities`);
    if (aavePools.length > 0) {
      console.log('   Top 3 yields:');
      aavePools.slice(0, 3).forEach(pool => {
        console.log(`   - ${pool.asset}: ${pool.supplyAPY}% APY`);
      });
    }

    // STEP 5: Use Reasoning Agent to find best yield opportunity
    console.log('\n\n🧠 STEP 5: Reasoning Agent finding best yield opportunity...');
    console.log('-'.repeat(80));
    
    const bestYieldAnalysis = await toolbox.executeTool('find_best_yield_opportunity', {
      portfolio: portfolioResult,
      aavePools: aavePools,
      dexPools: liquidityPools
    });

    console.log('\n✅ BEST YIELD OPPORTUNITY IDENTIFIED:');
    console.log(`   Protocol: ${bestYieldAnalysis.bestOpportunity.protocol}`);
    console.log(`   Asset: ${bestYieldAnalysis.bestOpportunity.asset}`);
    console.log(`   Action: ${bestYieldAnalysis.bestOpportunity.action}`);
    console.log(`   Expected APY: ${bestYieldAnalysis.bestOpportunity.expectedAPY}`);
    console.log(`   Risk Level: ${bestYieldAnalysis.bestOpportunity.riskLevel}`);
    console.log(`   Reason: ${bestYieldAnalysis.bestOpportunity.reason}`);

    // STEP 6: Calculate 10% of least liquid asset
    console.log('\n\n📐 STEP 6: Calculating swap amount (10% of least liquid)...');
    console.log('-'.repeat(80));
    
    const leastLiquidBalance = parseFloat(leastLiquidAnalysis.leastLiquidAsset.balance);
    const swapAmount = (leastLiquidBalance * 0.10).toFixed(6);
    
    console.log(`\n✅ Swap calculation:`);
    console.log(`   From: ${leastLiquidAnalysis.leastLiquidAsset.symbol}`);
    console.log(`   Total Balance: ${leastLiquidBalance}`);
    console.log(`   10% Amount: ${swapAmount} ${leastLiquidAnalysis.leastLiquidAsset.symbol}`);
    console.log(`   To: ${bestYieldAnalysis.bestOpportunity.asset}`);

    // STEP 7: Final recommendation using generic reasoning task
    console.log('\n\n🎯 STEP 7: Getting final execution recommendation...');
    console.log('-'.repeat(80));
    
    const finalRecommendation = await toolbox.executeTool('perform_reasoning_task', {
      task: `User wants to swap 10% of their ${leastLiquidAnalysis.leastLiquidAsset.symbol} (${swapAmount} tokens) to ${bestYieldAnalysis.bestOpportunity.asset} and supply it to ${bestYieldAnalysis.bestOpportunity.protocol} for yield. Provide a complete execution plan with steps, risks, and expected outcome.`,
      context: {
        portfolio: portfolioResult,
        leastLiquidAsset: leastLiquidAnalysis.leastLiquidAsset,
        bestYieldOpportunity: bestYieldAnalysis.bestOpportunity,
        swapAmount: swapAmount,
        liquidityPools: liquidityPools,
        aavePools: aavePools
      }
    });

    console.log('\n✅ FINAL EXECUTION PLAN:');
    console.log('\n📋 Analysis:');
    console.log(finalRecommendation.analysis);
    
    console.log('\n💡 Recommendation:');
    console.log(finalRecommendation.recommendation);
    
    if (finalRecommendation.supportingData) {
      console.log('\n📊 Supporting Data:');
      console.log(JSON.stringify(finalRecommendation.supportingData, null, 2));
    }
    
    if (finalRecommendation.risks && finalRecommendation.risks.length > 0) {
      console.log('\n⚠️  Risks:');
      finalRecommendation.risks.forEach((risk, i) => {
        console.log(`   ${i + 1}. ${risk}`);
      });
    }
    
    if (finalRecommendation.nextSteps && finalRecommendation.nextSteps.length > 0) {
      console.log('\n🔄 Next Steps:');
      finalRecommendation.nextSteps.forEach((step, i) => {
        console.log(`   ${i + 1}. ${step}`);
      });
    }

    // SUMMARY
    console.log('\n\n' + '='.repeat(80));
    console.log('✅ REASONING AGENT TEST COMPLETE');
    console.log('='.repeat(80));
    console.log('\n📊 Summary:');
    console.log(`   ✓ Portfolio analyzed: ${portfolioResult.ownedAssets.length} assets`);
    console.log(`   ✓ Least liquid identified: ${leastLiquidAnalysis.leastLiquidAsset.symbol}`);
    console.log(`   ✓ Best yield found: ${bestYieldAnalysis.bestOpportunity.asset} @ ${bestYieldAnalysis.bestOpportunity.expectedAPY}`);
    console.log(`   ✓ Swap plan: ${swapAmount} ${leastLiquidAnalysis.leastLiquidAsset.symbol} → ${bestYieldAnalysis.bestOpportunity.asset}`);
    console.log(`   ✓ Action: ${bestYieldAnalysis.bestOpportunity.action} on ${bestYieldAnalysis.bestOpportunity.protocol}`);
    
    console.log('\n🎯 The AI successfully:');
    console.log('   1. Checked portfolio first ✅');
    console.log('   2. Used reasoning to identify least liquid asset ✅');
    console.log('   3. Found best yield opportunity ✅');
    console.log('   4. Calculated optimal swap amount ✅');
    console.log('   5. Generated complete execution plan ✅');
    
    console.log('\n💡 The Reasoning Agent can handle ANY complex scenario!');
    console.log('   No need to create specific tools - it adapts to any task.\n');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error(error.stack);
  }
}

// Run the test
testComplexScenario();
