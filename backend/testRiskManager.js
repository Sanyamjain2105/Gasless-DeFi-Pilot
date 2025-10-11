/**
 * Test Risk Manager
 * Demonstrates comprehensive risk assessment for different scenarios
 */

const riskManager = require('./services/aiAgent/riskManager');

console.log('🛡️  RISK MANAGER TEST SUITE\n');
console.log('='.repeat(70));

async function testRiskAssessment() {
  // =====================================
  // SCENARIO 1: Low Risk - Safe Swap on Aave
  // =====================================
  console.log('\n📊 SCENARIO 1: Low Risk - Small Swap on Established Protocol');
  console.log('-'.repeat(70));
  
  const lowRiskTest = await riskManager.assessRisk({
    protocol: 'aave',
    action: 'supply',
    tokenIn: 'AVAX',
    tokenOut: 'USDC',
    amountUSD: 100,
    marketData: {
      'AVAX': {
        priceChange24h: 2.5,
        liquidity: 50000000  // $50M
      },
      'USDC': {
        priceChange24h: 0.1,
        liquidity: 100000000  // $100M (stablecoin)
      }
    },
    portfolioData: {
      totalValue: 5000,
      holdings: [
        { symbol: 'AVAX', valueUSD: 2000 },
        { symbol: 'USDC', valueUSD: 3000 }
      ]
    }
  });

  printRiskAssessment(lowRiskTest);

  // =====================================
  // SCENARIO 2: Medium Risk - Volatile Token Swap
  // =====================================
  console.log('\n\n📊 SCENARIO 2: Medium Risk - Volatile Token with Moderate Amount');
  console.log('-'.repeat(70));
  
  const mediumRiskTest = await riskManager.assessRisk({
    protocol: 'traderjoe',
    action: 'swap',
    tokenIn: 'USDC',
    tokenOut: 'JOE',
    amountUSD: 1000,
    marketData: {
      'USDC': {
        priceChange24h: 0.2,
        liquidity: 100000000
      },
      'JOE': {
        priceChange24h: 15.3,  // High volatility!
        liquidity: 5000000
      }
    },
    portfolioData: {
      totalValue: 5000,
      holdings: [
        { symbol: 'USDC', valueUSD: 3000 },
        { symbol: 'AVAX', valueUSD: 2000 }
      ]
    }
  });

  printRiskAssessment(mediumRiskTest);

  // =====================================
  // SCENARIO 3: High Risk - Large Swap on Low Liquidity
  // =====================================
  console.log('\n\n📊 SCENARIO 3: High Risk - Large Amount, Low Liquidity, High Impact');
  console.log('-'.repeat(70));
  
  const highRiskTest = await riskManager.assessRisk({
    protocol: 'pangolin',
    action: 'swap',
    tokenIn: 'AVAX',
    tokenOut: 'MEME_TOKEN',
    amountUSD: 50000,  // Large amount
    marketData: {
      'AVAX': {
        priceChange24h: 5.0,
        liquidity: 50000000
      },
      'MEME_TOKEN': {
        priceChange24h: 45.0,  // Extreme volatility!
        liquidity: 200000  // Low liquidity - only $200k
      }
    },
    portfolioData: {
      totalValue: 100000,
      holdings: [
        { symbol: 'AVAX', valueUSD: 80000 },
        { symbol: 'USDC', valueUSD: 20000 }
      ]
    }
  });

  printRiskAssessment(highRiskTest);

  // =====================================
  // SCENARIO 4: Extreme Risk - Borrowing on Volatile Asset
  // =====================================
  console.log('\n\n📊 SCENARIO 4: Extreme Risk - Borrowing + High Volatility + Concentration');
  console.log('-'.repeat(70));
  
  const extremeRiskTest = await riskManager.assessRisk({
    protocol: 'aave',
    action: 'borrow',
    tokenIn: 'USDC',
    tokenOut: 'ETH',
    amountUSD: 80000,  // 80% of portfolio!
    marketData: {
      'USDC': {
        priceChange24h: 0.1,
        liquidity: 100000000
      },
      'ETH': {
        priceChange24h: 25.0,  // Very high volatility
        liquidity: 80000000
      }
    },
    portfolioData: {
      totalValue: 100000,
      holdings: [
        { symbol: 'USDC', valueUSD: 30000 },
        { symbol: 'ETH', valueUSD: 70000 }  // Already 70% in ETH!
      ]
    }
  });

  printRiskAssessment(extremeRiskTest);

  // =====================================
  // SCENARIO 5: Unknown Protocol Risk
  // =====================================
  console.log('\n\n📊 SCENARIO 5: Unknown Protocol - Safety Unknown');
  console.log('-'.repeat(70));
  
  const unknownProtocolTest = await riskManager.assessRisk({
    protocol: 'sketchy_new_dex',  // Not in database
    action: 'swap',
    tokenIn: 'AVAX',
    tokenOut: 'USDC',
    amountUSD: 1000,
    marketData: {
      'AVAX': { priceChange24h: 3.0, liquidity: 50000000 },
      'USDC': { priceChange24h: 0.1, liquidity: 100000000 }
    },
    portfolioData: {
      totalValue: 10000,
      holdings: [{ symbol: 'AVAX', valueUSD: 10000 }]
    }
  });

  printRiskAssessment(unknownProtocolTest);

  // =====================================
  // SUMMARY
  // =====================================
  console.log('\n\n' + '='.repeat(70));
  console.log('📊 RISK ASSESSMENT SUMMARY');
  console.log('='.repeat(70));
  
  const scenarios = [
    { name: 'Safe Supply on Aave', risk: lowRiskTest },
    { name: 'Volatile Token Swap', risk: mediumRiskTest },
    { name: 'Large Low-Liquidity Swap', risk: highRiskTest },
    { name: 'High-Risk Borrow', risk: extremeRiskTest },
    { name: 'Unknown Protocol', risk: unknownProtocolTest }
  ];

  scenarios.forEach((scenario, i) => {
    const emoji = scenario.risk.riskLevel === 'LOW' ? '✅' :
                  scenario.risk.riskLevel === 'MEDIUM' ? '⚠️' :
                  scenario.risk.riskLevel === 'HIGH' ? '🔶' : '🛑';
    
    console.log(`\n${i + 1}. ${scenario.name}`);
    console.log(`   Risk Score: ${scenario.risk.overallRiskScore}/100`);
    console.log(`   Risk Level: ${emoji} ${scenario.risk.riskLevel}`);
    console.log(`   Proceed? ${scenario.risk.shouldProceed ? '✅ YES' : '❌ NO'}`);
    console.log(`   Max Safe: $${scenario.risk.maxRecommendedAmount.toFixed(2)}`);
  });

  console.log('\n\n✅ RISK MANAGER TEST COMPLETE!\n');
  console.log('Key Insights:');
  console.log('• Protocol safety is weighted 35% in overall risk');
  console.log('• Volatility and action risk each contribute 25%');
  console.log('• Portfolio concentration contributes 15%');
  console.log('• Risk scores above 70 trigger "DO NOT PROCEED" warnings');
  console.log('• Maximum safe amounts are automatically calculated\n');
}

function printRiskAssessment(assessment) {
  console.log('\n🎯 OVERALL RISK ASSESSMENT:');
  console.log(`   Score: ${assessment.overallRiskScore}/100`);
  console.log(`   Level: ${getRiskEmoji(assessment.riskLevel)} ${assessment.riskLevel}`);
  console.log(`   Proceed? ${assessment.shouldProceed ? '✅ YES' : '❌ NO'}`);
  console.log(`   Max Safe Amount: $${assessment.maxRecommendedAmount.toFixed(2)}`);

  console.log('\n📋 BREAKDOWN:');
  console.log(`   • Protocol Safety: ${assessment.breakdown.protocolSafety.score}/100 (${assessment.breakdown.protocolSafety.level})`);
  console.log(`     - Safety Score: ${assessment.breakdown.protocolSafety.details.safetyScore || 'Unknown'}`);
  console.log(`     - Audit Status: ${assessment.breakdown.protocolSafety.details.auditStatus || 'Unknown'}`);
  
  console.log(`   • Market Volatility: ${assessment.breakdown.marketVolatility.score}/100 (${assessment.breakdown.marketVolatility.level})`);
  console.log(`     - ${assessment.breakdown.marketVolatility.details.tokenIn?.symbol || 'N/A'}: ${(assessment.breakdown.marketVolatility.details.tokenIn?.volatility * 100 || 0).toFixed(1)}%`);
  console.log(`     - ${assessment.breakdown.marketVolatility.details.tokenOut?.symbol || 'N/A'}: ${(assessment.breakdown.marketVolatility.details.tokenOut?.volatility * 100 || 0).toFixed(1)}%`);
  
  console.log(`   • Action Risk: ${assessment.breakdown.actionSpecific.score}/100 (${assessment.breakdown.actionSpecific.level})`);
  if (assessment.breakdown.actionSpecific.details.estimatedSlippage) {
    console.log(`     - Estimated Slippage: ${assessment.breakdown.actionSpecific.details.estimatedSlippage}%`);
  }
  if (assessment.breakdown.actionSpecific.details.liquidityImpact) {
    console.log(`     - Liquidity Impact: ${assessment.breakdown.actionSpecific.details.liquidityImpact.toFixed(2)}%`);
  }
  
  console.log(`   • Portfolio Impact: ${assessment.breakdown.portfolioImpact.score}/100 (${assessment.breakdown.portfolioImpact.level})`);
  if (assessment.breakdown.portfolioImpact.details.newExposure) {
    console.log(`     - New Exposure: ${assessment.breakdown.portfolioImpact.details.newExposure.toFixed(1)}%`);
  }

  if (assessment.warnings.length > 0) {
    console.log('\n⚠️  WARNINGS:');
    assessment.warnings.forEach(w => console.log(`   ${w}`));
  }

  if (assessment.recommendations.length > 0) {
    console.log('\n💡 RECOMMENDATIONS:');
    assessment.recommendations.forEach(r => console.log(`   ${r}`));
  }
}

function getRiskEmoji(level) {
  switch (level) {
    case 'LOW': return '✅';
    case 'MEDIUM': return '⚠️';
    case 'HIGH': return '🔶';
    case 'EXTREME': return '🛑';
    default: return '❓';
  }
}

// Run tests
testRiskAssessment().catch(console.error);
