/**
 * Test Execution Service
 * Tests the complete execution pipeline: Intent → Strategy → Execution
 */

require('dotenv').config();
const executionEngine = require('./services/execution/executionEngine');
const aaveAdapter = require('./services/execution/aaveAdapter');
const traderJoeAdapter = require('./services/execution/traderJoeAdapter');

async function testExecutionService() {
  console.log('🧪 Testing Execution Service\n');
  console.log('='.repeat(60));

  try {
    // Test 1: Initialize execution engine
    console.log('\n📋 Test 1: Initialize Execution Engine');
    await executionEngine.initialize();
    const walletAddress = executionEngine.getWalletAddress();
    const balance = await executionEngine.getWalletBalance();
    console.log('✅ Initialized');
    console.log('  Wallet:', walletAddress);
    console.log('  Balance:', balance, 'AVAX');

    // Test 2: Encode Aave approval
    console.log('\n📋 Test 2: Encode Aave Token Approval');
    const usdcAddress = aaveAdapter.getTokenAddress('USDC');
    const approvalTx = await aaveAdapter.encodeApprove(usdcAddress, '100');
    console.log('✅ Encoded approval transaction');
    console.log('  To:', approvalTx.to);
    console.log('  Data:', approvalTx.data.substring(0, 66) + '...');
    console.log('  Description:', approvalTx.description);

    // Test 3: Encode Aave supply
    console.log('\n📋 Test 3: Encode Aave Supply Transaction');
    const supplyTx = await aaveAdapter.encodeSupply(usdcAddress, '100', walletAddress);
    console.log('✅ Encoded supply transaction');
    console.log('  To:', supplyTx.to);
    console.log('  Data:', supplyTx.data.substring(0, 66) + '...');
    console.log('  Description:', supplyTx.description);

    // Test 4: Encode Trader Joe swap
    console.log('\n📋 Test 4: Encode Trader Joe Swap Transaction');
    const wavaxAddress = traderJoeAdapter.getTokenAddress('WAVAX');
    const usdcAddress2 = traderJoeAdapter.getTokenAddress('USDC');
    const swapTx = await traderJoeAdapter.encodeSwap(
      wavaxAddress,
      usdcAddress2,
      '1',
      walletAddress,
      1.0 // 1% slippage
    );
    console.log('✅ Encoded swap transaction');
    console.log('  To:', swapTx.to);
    console.log('  Data:', swapTx.data.substring(0, 66) + '...');
    console.log('  Description:', swapTx.description);
    console.log('  Expected output:', swapTx.expectedOutput);
    console.log('  Min output:', swapTx.minOutput);

    // Test 5: Get swap quote
    console.log('\n📋 Test 5: Get Trader Joe Swap Quote');
    const quote = await traderJoeAdapter.getQuote(wavaxAddress, usdcAddress2, '1');
    console.log('✅ Got swap quote');
    console.log('  Route:', quote.route);
    console.log('  Amount in:', quote.amountIn, quote.tokenIn);
    console.log('  Expected out:', quote.expectedOutput, quote.tokenOut);
    console.log('  Price impact:', quote.priceImpact);

    // Test 6: Simulate a yield farming strategy
    console.log('\n📋 Test 6: Simulate Yield Farming Strategy');
    const mockStrategy = {
      type: 'yield_farming',
      title: 'Test USDC Yield Farming',
      description: 'Supply USDC to Aave V3'
    };

    const mockActions = [
      {
        step: 1,
        action: 'approve',
        protocol: 'Aave V3',
        description: 'Approve USDC spending',
        params: {
          token: 'USDC',
          amount: 100
        }
      },
      {
        step: 2,
        action: 'supply',
        protocol: 'Aave V3',
        description: 'Supply USDC to Aave Pool',
        params: {
          asset: 'USDC',
          amount: 100
        }
      }
    ];

    const simulation = await executionEngine.simulateStrategy(
      mockStrategy,
      mockActions,
      walletAddress
    );

    console.log('✅ Simulation complete');
    console.log('  Would succeed:', simulation.wouldSucceed);
    console.log('  Total gas estimate:', simulation.totalGasEstimate);
    console.log('  Simulations:');
    simulation.simulations.forEach(sim => {
      console.log(`    [${sim.step}] ${sim.action}: ${sim.wouldSucceed ? '✅' : '❌'}`);
      if (sim.estimatedGas) {
        console.log(`        Gas: ${sim.estimatedGas}`);
      }
      if (sim.error) {
        console.log(`        Error: ${sim.error}`);
      }
    });

    // Test 7: Actual execution (ONLY IF YOU HAVE TESTNET TOKENS!)
    console.log('\n📋 Test 7: Execute Strategy (DRY RUN)');
    console.log('⚠️  To run actual execution, you need:');
    console.log('   1. Testnet AVAX in your wallet');
    console.log('   2. Testnet USDC tokens');
    console.log('   3. Uncomment the execution code below');
    console.log('');
    console.log('💡 Skipping actual execution for safety');

    // UNCOMMENT BELOW TO TEST ACTUAL EXECUTION
    // WARNING: This will spend testnet AVAX for gas!
    /*
    console.log('\n⚠️  EXECUTING REAL TRANSACTIONS...');
    const executionResult = await executionEngine.executeStrategy(
      mockStrategy,
      mockActions,
      walletAddress
    );
    console.log('✅ Execution complete');
    console.log('  Success:', executionResult.success);
    console.log('  Executed actions:', executionResult.executedActions);
    console.log('  Results:');
    executionResult.results.forEach(result => {
      console.log(`    [${result.step}] ${result.action}:`, result.status);
      if (result.txHash) {
        console.log(`      Tx: ${result.explorerUrl}`);
      }
    });
    */

    console.log('\n' + '='.repeat(60));
    console.log('✅ All tests passed!');
    console.log('\n💡 Next steps:');
    console.log('  1. Get testnet USDC from Aave faucet');
    console.log('  2. Uncomment Test 7 to try actual execution');
    console.log('  3. Monitor transactions on Snowtrace');
    console.log('  4. Build the frontend to connect everything!');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error(error);
  }
}

// Run tests
testExecutionService();
