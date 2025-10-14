/**
 * Quick test script for AI full-strategy endpoint
 * Run: node testFullStrategy.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:5001';

async function testFullStrategy() {
  console.log('\n🧪 Testing Full Strategy Endpoint...\n');

  try {
    // Test 1: Simple swap
    console.log('📝 Test 1: Simple Swap');
    const response1 = await axios.post(`${API_URL}/api/ai/full-strategy`, {
      userInput: 'Swap 0.1 AVAX to USDC',
    });
    console.log('✅ Response:', JSON.stringify(response1.data, null, 2));
    console.log('\n---\n');

    // Test 2: Yield farming
    console.log('📝 Test 2: Yield Farming');
    const response2 = await axios.post(`${API_URL}/api/ai/full-strategy`, {
      userInput: 'Supply 100 USDC to Aave for yield',
    });
    console.log('✅ Response:', JSON.stringify(response2.data, null, 2));
    console.log('\n---\n');

    console.log('✅ All tests passed!');
  } catch (error) {
    console.error('❌ Test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Run tests
testFullStrategy();
