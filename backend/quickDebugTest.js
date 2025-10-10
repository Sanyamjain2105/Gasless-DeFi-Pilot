/**
 * Quick Debug Test - Check what's happening with the autonomous agent
 */

require('dotenv').config();
const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

async function quickDebugTest() {
  console.log('\n🔍 QUICK DEBUG TEST\n');

  try {
    // Test 1: Check if server is running
    console.log('1️⃣ Testing server connection...');
    try {
      const response = await axios.get(`${BASE_URL}/api/agent/test`);
      console.log('✅ Server is running');
      console.log('   Status:', JSON.stringify(response.data, null, 2));
    } catch (error) {
      console.log('❌ Server is NOT running!');
      console.log('   Please start the server: node server.js');
      return;
    }

    // Test 2: Start a simple session
    console.log('\n2️⃣ Starting a test session...');
    const startResponse = await axios.post(`${BASE_URL}/api/agent/start`, {
      userAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
      userPrompt: 'Copy trade from wallet 0x9f8c163cBA728e99993ABe7495F06c0A3c8Ac8b9',
      checkIntervalMinutes: 1
    });

    console.log('✅ Session started');
    console.log('   Session ID:', startResponse.data.session.id);
    console.log('   Type:', startResponse.data.session.type);
    console.log('   Status:', startResponse.data.session.status);
    console.log('   Full Response:', JSON.stringify(startResponse.data, null, 2));

    const sessionId = startResponse.data.session.id;

    // Wait 10 seconds and check
    console.log('\n3️⃣ Waiting 10 seconds...');
    await new Promise(resolve => setTimeout(resolve, 10000));

    // Test 3: Get session details
    console.log('\n4️⃣ Checking session details...');
    const sessionResponse = await axios.get(`${BASE_URL}/api/agent/session/${sessionId}`);
    console.log('   Checks Performed:', sessionResponse.data.session.metrics.checksPerformed);
    console.log('   Actions Executed:', sessionResponse.data.session.metrics.actionsExecuted);
    console.log('   History:', JSON.stringify(sessionResponse.data.session.history, null, 2));

    // Test 4: Stop session
    console.log('\n5️⃣ Stopping session...');
    await axios.post(`${BASE_URL}/api/agent/stop/${sessionId}`);
    console.log('✅ Session stopped');

    console.log('\n✅ Debug test complete!');
    console.log('If you see errors in the history, check the server logs for more details.\n');

  } catch (error) {
    console.error('\n❌ Debug test failed:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

setTimeout(() => {
  quickDebugTest().catch(console.error);
}, 2000);
