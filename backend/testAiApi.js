/**
 * Test AI API Endpoints
 * Tests the complete AI flow via REST API
 */

const axios = require('axios');

const API_BASE = 'http://localhost:5000/api/ai';

async function testAIEndpoints() {
  console.log('\n🧪 Testing AI API Endpoints');
  console.log('======================================================================\n');

  try {
    // Test 1: Parse Intent
    console.log('📝 Test 1: Parse Intent Endpoint');
    const parseResponse = await axios.post(`${API_BASE}/parse-intent`, {
      userInput: 'I want to invest $1000 in yield farming with low risk'
    });
    console.log('✅ Intent parsed:', JSON.stringify(parseResponse.data.intent, null, 2));
    console.log('');

    // Test 2: Generate Strategy
    console.log('📝 Test 2: Generate Strategy Endpoint');
    const strategyResponse = await axios.post(`${API_BASE}/generate-strategy`, {
      intent: parseResponse.data.intent
    });
    console.log('✅ Strategy generated:', strategyResponse.data.strategy.title);
    console.log('   Actions:', strategyResponse.data.actions.length);
    console.log('   Risk Level:', strategyResponse.data.riskLevel);
    console.log('   Expected APY:', strategyResponse.data.strategy.expectedAPY + '%');
    console.log('');

    // Test 3: Full Strategy Flow (Parse + Generate)
    console.log('📝 Test 3: Full Strategy Endpoint (Parse + Generate)');
    const fullResponse = await axios.post(`${API_BASE}/full-strategy`, {
      userInput: 'Swap 5 AVAX to USDC with minimal slippage'
    });
    console.log('✅ Full strategy:', fullResponse.data.strategy.title);
    console.log('   User Input:', fullResponse.data.userInput);
    console.log('   Intent Type:', fullResponse.data.intent.type);
    console.log('   Confidence:', fullResponse.data.confidence);
    console.log('   Actions:', fullResponse.data.actions.length);
    console.log('');

    // Test 4: Multiple Intents
    console.log('📝 Test 4: Parse Multiple Intents');
    const multiResponse = await axios.post(`${API_BASE}/parse-multiple-intents`, {
      userInput: 'Invest $1000 in yield farming and also copy the top wallet'
    });
    console.log('✅ Multiple intents parsed:', multiResponse.data.count);
    multiResponse.data.intents.forEach((intent, i) => {
      console.log(`   Intent ${i + 1}: ${intent.type}`);
    });
    console.log('');

    // Test 5: Quick Analyze
    console.log('📝 Test 5: Quick Analyze Endpoint');
    const quickResponse = await axios.post(`${API_BASE}/quick-analyze`, {
      userInput: 'I want high APY on my stablecoins'
    });
    console.log('✅ Quick analysis:', quickResponse.data.intent.type);
    console.log('   Risk Tolerance:', quickResponse.data.intent.riskTolerance);
    console.log('   Feasibility:', quickResponse.data.feasibility.feasible ? 'Yes' : 'No');
    console.log('');

    // Test 6: Get Strategy Types
    console.log('📝 Test 6: Get Strategy Types');
    const typesResponse = await axios.get(`${API_BASE}/strategy-types`);
    console.log('✅ Available strategy types:', typesResponse.data.totalTypes);
    typesResponse.data.strategyTypes.forEach(type => {
      console.log(`   - ${type.type}: ${type.description}`);
    });
    console.log('');

    // Test 7: Aggressive Yield Farming
    console.log('📝 Test 7: Full Strategy - Aggressive Yield');
    const aggressiveResponse = await axios.post(`${API_BASE}/full-strategy`, {
      userInput: 'I want maximum yield, willing to take risks. Invest $2000 in best APY pools'
    });
    console.log('✅ Aggressive strategy:', aggressiveResponse.data.strategy.title);
    console.log('   Risk Score:', aggressiveResponse.data.riskScore);
    console.log('   Risk Level:', aggressiveResponse.data.riskLevel);
    console.log('   Expected APY:', aggressiveResponse.data.strategy.expectedAPY + '%');
    console.log('   Estimated Yearly Returns: $' + aggressiveResponse.data.estimatedReturns.yearly);
    console.log('');

    // Test 8: Copy Trading Strategy
    console.log('📝 Test 8: Full Strategy - Copy Trading');
    const copyResponse = await axios.post(`${API_BASE}/full-strategy`, {
      userInput: 'Copy the best performing wallet on Avalanche'
    });
    console.log('✅ Copy trading strategy:', copyResponse.data.strategy.title);
    console.log('   Target Wallet:', copyResponse.data.strategy.targetWallet);
    console.log('   Wallet Score:', copyResponse.data.strategy.walletScore);
    console.log('   Risk Level:', copyResponse.data.riskLevel);
    console.log('');

    // Test 9: Portfolio Rebalancing
    console.log('📝 Test 9: Full Strategy - Portfolio Rebalancing');
    const rebalanceResponse = await axios.post(`${API_BASE}/full-strategy`, {
      userInput: 'Rebalance my portfolio to 60% AVAX and 40% USDC'
    });
    console.log('✅ Rebalancing strategy:', rebalanceResponse.data.strategy.title);
    console.log('   Target Allocation:', JSON.stringify(rebalanceResponse.data.intent.preferences.targetAllocation));
    console.log('   Actions:', rebalanceResponse.data.actions.length);
    console.log('');

    console.log('======================================================================');
    console.log('✅ ALL AI API TESTS PASSED!');
    console.log('\n📊 Summary:');
    console.log('  ✅ Intent parsing working');
    console.log('  ✅ Strategy generation working');
    console.log('  ✅ Full strategy flow working');
    console.log('  ✅ Multiple intents supported');
    console.log('  ✅ Quick analyze working');
    console.log('  ✅ All strategy types available');
    console.log('\n🚀 Milestone 2 (AI Logic Core) - COMPLETE!');
    console.log('\n📝 Available Endpoints:');
    console.log('  POST /api/ai/parse-intent');
    console.log('  POST /api/ai/parse-multiple-intents');
    console.log('  POST /api/ai/generate-strategy');
    console.log('  POST /api/ai/full-strategy');
    console.log('  POST /api/ai/quick-analyze');
    console.log('  POST /api/ai/analyze-strategy');
    console.log('  GET  /api/ai/strategy-types');

  } catch (error) {
    if (error.response) {
      console.error('❌ API Error:', error.response.status, error.response.data);
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ Server not running! Start with: npm start');
    } else {
      console.error('❌ Error:', error.message);
    }
    process.exit(1);
  }
}

// Run tests
testAIEndpoints().catch(console.error);
