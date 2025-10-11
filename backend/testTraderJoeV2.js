/**
 * TEST: Trader Joe V2 Liquidity Book Swap
 * Tests the updated adapter with V2.1 LBRouter
 */

require('dotenv').config();
const traderJoeAdapter = require('./services/execution/traderJoeAdapter');
const { getAgentKitService } = require('./services/execution/agentKitService');

async function testTraderJoeV2() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║ 🔥 TRADER JOE V2 LIQUIDITY BOOK TEST 🔥                        ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  try {
    // Initialize AgentKit
    const agentKit = getAgentKitService();
    await agentKit.initialize();
    
    const address = await agentKit.getAddress();
    console.log(`💼 Wallet: ${address}\n`);

    // Trader Joe adapter is already initialized as singleton
    console.log('');

    // Test 1: Check bin step selection
    console.log('📊 Testing bin step selection:');
    console.log(`   USDC → USDT (stables): ${traderJoeAdapter.getBinStepForPair('USDC', 'USDT')}bps`);
    console.log(`   AVAX → USDC: ${traderJoeAdapter.getBinStepForPair('AVAX', 'USDC')}bps`);
    console.log(`   USDC → AVAX: ${traderJoeAdapter.getBinStepForPair('USDC', 'AVAX')}bps`);
    console.log('');

    // Test 2: Swap USDC → USDT (small amount)
    console.log('🔄 Test: Swap 1 USDC → USDT');
    console.log('   Using Liquidity Book V2.1 Router');
    console.log('   Bin step: 1bps (0.01% fee for stablecoins)');
    console.log('');

    const result = await traderJoeAdapter.swap(
      'USDC',      // tokenIn
      'USDT',      // tokenOut
      '1',         // amount
      address,     // user address
      2.0          // 2% slippage
    );

    console.log('');
    console.log('✅ SUCCESS!');
    console.log(`   Approval TX: ${result.approveTxHash}`);
    console.log(`   Swap TX: ${result.txHash}`);
    console.log(`   Explorer: https://testnet.snowtrace.io/tx/${result.txHash}`);
    console.log('');
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║ 🎉 TRADER JOE V2 LIQUIDITY BOOK WORKING! 🎉                    ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error('\nFull error:', error);
    
    if (error.message.includes('insufficient funds')) {
      console.log('\n💡 Note: Make sure you have USDC in your wallet!');
      console.log('   You have 9500 USDC_FAUCET, but need USDC (Trader Joe pool token)');
      console.log('   These are different addresses!');
    }
    
    if (error.message.includes('bad address checksum') || error.message.includes('could not decode')) {
      console.log('\n💡 Note: This might be a contract address issue.');
      console.log('   The V2.1 router might need different addresses for Fuji.');
    }
  }
}

// Run the test
testTraderJoeV2();
