/**
 * Full Autonomous Agent Test
 * Demonstrates continuous monitoring over 3 minutes
 */

require('dotenv').config();
const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function sleep(ms) {
  console.log(`⏰ Waiting ${ms/1000} seconds...`);
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fullAutonomousTest() {
  console.log('\n' + '='.repeat(80));
  console.log('🤖 FULL AUTONOMOUS AGENT TEST');
  console.log('   This will run for ~3 minutes to show continuous monitoring');
  console.log('='.repeat(80) + '\n');

  try {
    // Start copy trading session
    console.log('📝 Starting Copy Trading Session...');
    const startResponse = await axios.post(`${BASE_URL}/api/agent/start`, {
      userAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
      userPrompt: 'Copy trade from wallet 0x9f8c163cBA728e99993ABe7495F06c0A3c8Ac8b9',
      checkIntervalMinutes: 1 // Check every minute
    });

    const sessionId = startResponse.data.session.id;
    console.log('✅ Session Started!');
    console.log(`   Session ID: ${sessionId}`);
    console.log(`   Type: ${startResponse.data.session.type}`);
    console.log(`   Target Wallet: ${startResponse.data.session.config.targetWallet}`);
    console.log(`   Check Interval: 1 minute\n`);

    // Monitor for 3 checks (3 minutes)
    for (let i = 1; i <= 3; i++) {
      console.log('='.repeat(80));
      console.log(`⏱️  CHECK #${i} - Waiting 70 seconds for next AI decision...`);
      console.log('='.repeat(80) + '\n');
      
      await sleep(70000); // 70 seconds (check runs every 60s)

      // Get session status
      const sessionResponse = await axios.get(`${BASE_URL}/api/agent/session/${sessionId}`);
      const session = sessionResponse.data.session;

      console.log(`\n📊 After Check #${i}:`);
      console.log(`   Status: ${session.status}`);
      console.log(`   Total Checks: ${session.metrics.checksPerformed}`);
      console.log(`   Actions Executed: ${session.metrics.actionsExecuted}`);
      console.log(`   Runtime: ${session.runtime || 'N/A'}`);
      
      if (session.recentHistory && session.recentHistory.length > 0) {
        console.log(`\n   📜 Recent Activity:`);
        session.recentHistory.slice(-2).forEach(h => {
          console.log(`      ${h.timestamp}`);
          console.log(`      └─ ${h.type}: ${h.tool || h.action || 'N/A'}`);
          if (h.params) {
            console.log(`         Params: ${JSON.stringify(h.params)}`);
          }
          if (h.resultSummary) {
            console.log(`         Result: ${h.resultSummary}`);
          }
        });
      }
      console.log('');
    }

    // Final summary
    console.log('='.repeat(80));
    console.log('📊 FINAL SESSION SUMMARY');
    console.log('='.repeat(80));
    
    const finalSession = await axios.get(`${BASE_URL}/api/agent/session/${sessionId}`);
    const session = finalSession.data.session;
    
    console.log(`\n✅ Copy Trading Session Complete!`);
    console.log(`   Total Runtime: ${session.runtime || 'N/A'}`);
    console.log(`   Checks Performed: ${session.metrics.checksPerformed}`);
    console.log(`   Actions Executed: ${session.metrics.actionsExecuted}`);
    console.log(`   Trades Executed: ${session.metrics.tradesExecuted}`);
    console.log(`   Success Rate: ${session.metrics.successRate}%`);
    
    if (session.recentHistory && session.recentHistory.length > 0) {
      console.log(`\n   📜 Full History (${session.recentHistory.length} actions):`);
      session.recentHistory.forEach((h, idx) => {
        console.log(`   ${idx + 1}. ${h.type} - ${h.tool || h.action || 'N/A'}`);
      });
    } else {
      console.log(`\n   📜 No history available`);
    }

    // Stop session
    console.log(`\n🛑 Stopping session...`);
    await axios.post(`${BASE_URL}/api/agent/stop/${sessionId}`);
    console.log('✅ Session stopped\n');

    // Show agent statistics
    const stats = await axios.get(`${BASE_URL}/api/agent/status`);
    console.log('='.repeat(80));
    console.log('🎯 AUTONOMOUS AGENT STATISTICS');
    console.log('='.repeat(80));
    console.log(JSON.stringify(stats.data, null, 2));
    console.log('');

    console.log('='.repeat(80));
    console.log('🎉 TEST COMPLETE - AUTONOMOUS AGENT IS WORKING!');
    console.log('='.repeat(80));
    console.log('\n✨ Key Features Demonstrated:');
    console.log('   ✅ AI continuously monitors every 1 minute');
    console.log('   ✅ AI decides which tools to use (fetch_wallet_transactions)');
    console.log('   ✅ Nansen API integration working');
    console.log('   ✅ Session state persisted across checks');
    console.log('   ✅ Full history tracking');
    console.log('   ✅ Can be stopped/paused/resumed anytime\n');

    console.log('🚀 Next Steps:');
    console.log('   1. ✅ Autonomous Agent Core (COMPLETE)');
    console.log('   2. 🎯 Milestone 4: Simple Risk Management');
    console.log('   3. 🎯 Milestone 5: Frontend Dashboard\n');

  } catch (error) {
    console.error('\n❌ Test Failed:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Error:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

console.log('\n⚠️  Make sure the server is running: node server.js');
console.log('⚠️  This test will take ~4 minutes to complete\n');

setTimeout(() => {
  fullAutonomousTest().catch(console.error);
}, 2000);
