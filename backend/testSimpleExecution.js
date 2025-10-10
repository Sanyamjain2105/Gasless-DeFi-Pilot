/**
 * SUPER SIMPLE EXECUTION TEST
 * Just one trade - watch it happen!
 */

require('dotenv').config();
const axios = require('axios');
const { ethers } = require('ethers');

const API_BASE = 'http://localhost:5000/api';
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY);
const USER_WALLET = wallet.address;

async function simpleSwapTest() {
  console.log('\n' + '='.repeat(70));
  console.log('💫 SIMPLE EXECUTION TEST - ONE SWAP');
  console.log('='.repeat(70));
  
  try {
    // Check balance
    console.log('\n💰 Your Wallet:', USER_WALLET);
    const provider = new ethers.JsonRpcProvider(process.env.AVALANCHE_FUJI_RPC);
    const balance = await provider.getBalance(USER_WALLET);
    console.log('   AVAX Balance:', ethers.formatEther(balance), 'AVAX\n');

    // Simple swap
    const userInput = "Swap 1 USDC to AVAX";
    console.log(`📝 Request: "${userInput}"\n`);

    // Step 1: Generate Strategy
    console.log('⏳ Step 1/2: AI generating strategy...');
    const strategyRes = await axios.post(`${API_BASE}/ai/full-strategy`, {
      userInput,
      userAddress: USER_WALLET
    });

    if (!strategyRes.data.success) {
      console.error('❌ Failed:', strategyRes.data.error);
      return;
    }

    const { strategy, actions } = strategyRes.data;
    console.log(`✅ Strategy: ${strategy.title}`);
    console.log(`   Actions: ${actions.length}`);
    console.log(`   Risk: ${strategy.riskLevel}\n`);

    // Step 2: Execute
    console.log('⏳ Step 2/2: Executing on blockchain...');
    console.log('   (This takes 10-30 seconds...)\n');

    const execRes = await axios.post(`${API_BASE}/execute/strategy`, {
      strategy,
      actions,
      userAddress: USER_WALLET
    });

    console.log('='.repeat(70));
    if (execRes.data.success) {
      console.log('✅ TRADE EXECUTED!');
      console.log('='.repeat(70) + '\n');
      
      execRes.data.results.forEach((result, i) => {
        console.log(`Transaction ${i + 1}:`);
        console.log(`  Status: ${result.status}`);
        console.log(`  Action: ${result.action}`);
        if (result.txHash) {
          console.log(`  Tx: ${result.txHash}`);
          console.log(`  View: https://testnet.snowtrace.io/tx/${result.txHash}`);
        }
        console.log('');
      });

      console.log('🎉 SUCCESS! Check your wallet:');
      console.log(`   https://testnet.snowtrace.io/address/${USER_WALLET}\n`);
    } else {
      console.log('❌ EXECUTION FAILED');
      console.log('='.repeat(70));
      console.log('Error:', execRes.data.error);
      if (execRes.data.details) {
        console.log('Details:', JSON.stringify(execRes.data.details, null, 2));
      }
    }

  } catch (error) {
    console.error('\n❌ Test failed:', error.response?.data || error.message);
  }
}

console.log('\n🚀 Starting simple execution test...');
console.log('⚠️  Make sure server is running: node server.js\n');

setTimeout(() => {
  simpleSwapTest().then(() => {
    console.log('✅ Test complete\n');
    process.exit(0);
  });
}, 1000);
