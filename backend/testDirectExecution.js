/**
 * Direct Execution Test
 * Tests execution methods directly with hardcoded parameters
 * to verify if the adapters work correctly
 */

const aaveAdapter = require('./services/execution/aaveAdapter');
const traderJoeAdapter = require('./services/execution/traderJoeAdapter');
const agentKitService = require('./services/execution/agentKitService');
const executionEngine = require('./services/execution/executionEngine');
const fujiConfig = require('./config/avalanche-fuji');

async function testDirectExecution() {
  console.log('\n=== DIRECT EXECUTION TEST ===\n');
  console.log('Testing execution methods directly with hardcoded params...\n');

  // Initialize execution engine first
  await executionEngine.initialize();
  
  const wallet = await executionEngine.getWalletAddress();
  console.log(`Wallet: ${wallet}\n`);

  // Skip balance checks for now, go straight to execution tests

  // Test 1: Trader Joe - Get Swap Quote
  console.log('--- Test 1: Get Swap Quote (10 USDC -> DAI) ---');
  try {
    const quote = await traderJoeAdapter.getSwapQuote('USDC', 'DAI', '10');
    console.log('Quote:', JSON.stringify(quote, null, 2));
    console.log('✅ Quote successful\n');
  } catch (error) {
    console.error('❌ Quote failed:', error.message);
    console.error('Full error:', error);
  }

  // Test 2: Trader Joe - Direct Swap Execution
  console.log('--- Test 2: Execute Swap (10 USDC -> DAI) ---');
  try {
    console.log('Calling traderJoeAdapter.swap()...');
    console.log('Params: tokenIn=USDC, tokenOut=DAI, amount=10, slippage=1');
    
    const result = await traderJoeAdapter.swap(
      'USDC',      // tokenInSymbol
      'DAI',       // tokenOutSymbol
      '10',        // amountIn
      wallet,      // userAddress
      1            // slippage (1%)
    );
    
    console.log('✅ SWAP SUCCESSFUL!');
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Swap failed:', error.message);
    console.error('Full error:', error);
  }

  // Test 3: Try AVAX/USDC pair instead
  console.log('\n--- Test 3: Try Different Pair (0.1 AVAX -> USDC) ---');
  try {
    console.log('Calling traderJoeAdapter.swapAVAXForTokens()...');
    
    const result = await traderJoeAdapter.swapAVAXForTokens(
      'USDC',      // tokenOutSymbol
      '0.1',       // avaxAmount
      wallet,      // userAddress
      1            // slippage (1%)
    );
    
    console.log('✅ AVAX->USDC SWAP SUCCESSFUL!');
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ AVAX->USDC swap failed:', error.message);
    console.error('Full error:', error);
  }

  // Test 4: Aave - Direct Supply
  console.log('\n--- Test 4: Aave Supply (10 USDC) ---');
  try {
    console.log('Calling aaveAdapter.supply()...');
    
    const result = await aaveAdapter.supply(
      'USDC',      // tokenSymbol
      '10'         // amount
    );
    
    console.log('✅ AAVE SUPPLY SUCCESSFUL!');
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Aave supply failed:', error.message);
    console.error('Full error:', error);
  }

  // Test 5: Send Tokens
  console.log('\n--- Test 5: Send Tokens (0.1 USDC to self) ---');
  try {
    console.log('Calling executionEngine.sendTokens()...');
    
    const result = await executionEngine.sendTokens(
      'USDC',      // tokenSymbol
      '0.1',       // amount (small amount)
      wallet       // toAddress (send to self)
    );
    
    console.log('✅ SEND TOKENS SUCCESSFUL!');
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Send tokens failed:', error.message);
    console.error('Full error:', error);
  }

  console.log('\n=== TEST COMPLETE ===\n');
}

// Run the test
testDirectExecution().catch(error => {
  console.error('\n❌ TEST CRASHED:', error);
  process.exit(1);
});
