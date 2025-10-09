/**
 * Test Intent Parser Service
 */

require('dotenv').config();
const intentParser = require('./services/ai/intentParser');

async function testIntentParser() {
  console.log('\n🧪 Testing Intent Parser Service');
  console.log('======================================================================\n');

  // Test 1: Yield Farming Intent
  console.log('📝 Test 1: Yield Farming Intent');
  const test1 = await intentParser.parseIntent(
    "I want to invest $1000 in yield farming with low risk"
  );
  console.log('Input: "I want to invest $1000 in yield farming with low risk"');
  console.log('Result:', JSON.stringify(test1, null, 2));
  console.log('');

  // Test 2: Copy Trading Intent
  console.log('📝 Test 2: Copy Trading Intent');
  const test2 = await intentParser.parseIntent(
    "Copy the best performing wallet on Avalanche"
  );
  console.log('Input: "Copy the best performing wallet on Avalanche"');
  console.log('Result:', JSON.stringify(test2, null, 2));
  console.log('');

  // Test 3: Swap Intent
  console.log('📝 Test 3: Swap Intent');
  const test3 = await intentParser.parseIntent(
    "Swap 5 AVAX to USDC with minimal slippage"
  );
  console.log('Input: "Swap 5 AVAX to USDC with minimal slippage"');
  console.log('Result:', JSON.stringify(test3, null, 2));
  console.log('');

  // Test 4: Portfolio Rebalancing Intent
  console.log('📝 Test 4: Portfolio Rebalancing Intent');
  const test4 = await intentParser.parseIntent(
    "Rebalance my portfolio to 50% AVAX and 50% USDC"
  );
  console.log('Input: "Rebalance my portfolio to 50% AVAX and 50% USDC"');
  console.log('Result:', JSON.stringify(test4, null, 2));
  console.log('');

  // Test 5: Aggressive Yield Farming
  console.log('📝 Test 5: Aggressive Yield Farming');
  const test5 = await intentParser.parseIntent(
    "I want high yield opportunities, willing to take risk. Invest $2000 in the best APY pools on Aave"
  );
  console.log('Input: "I want high yield opportunities, willing to take risk. Invest $2000 in the best APY pools on Aave"');
  console.log('Result:', JSON.stringify(test5, null, 2));
  console.log('');

  // Test 6: Complex Multi-Intent (if time permits)
  console.log('📝 Test 6: Complex Multi-Intent');
  const test6 = await intentParser.parseMultipleIntents(
    "Invest $1000 in yield farming and also copy the top wallet"
  );
  console.log('Input: "Invest $1000 in yield farming and also copy the top wallet"');
  console.log('Result:', JSON.stringify(test6, null, 2));
  console.log('');

  console.log('======================================================================');
  console.log('✅ Intent Parser Tests Complete!');
  console.log('\n📊 Summary:');
  console.log(`  ✅ Test 1: ${test1.success ? 'PASSED' : 'FAILED'}`);
  console.log(`  ✅ Test 2: ${test2.success ? 'PASSED' : 'FAILED'}`);
  console.log(`  ✅ Test 3: ${test3.success ? 'PASSED' : 'FAILED'}`);
  console.log(`  ✅ Test 4: ${test4.success ? 'PASSED' : 'FAILED'}`);
  console.log(`  ✅ Test 5: ${test5.success ? 'PASSED' : 'FAILED'}`);
  console.log(`  ✅ Test 6: ${test6.success ? 'PASSED' : 'FAILED'}`);
}

// Run tests
testIntentParser().catch(console.error);
