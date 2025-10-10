# 🚀 AgentKit Integration Guide

## Overview

This guide explains how to integrate 0xGasless AgentKit for gasless transaction execution in your DeFi Strategist AI Agent.

---

## 📁 File Structure

```
backend/
├── services/
│   └── execution/
│       ├── agentKitService.js      # AgentKit SDK wrapper (transaction sending)
│       ├── aaveAdapter.js          # Aave V3 protocol adapter (encode calls)
│       ├── traderJoeAdapter.js     # Trader Joe DEX adapter (encode swaps)
│       └── executionEngine.js      # Orchestrator (AI → Blockchain)
├── api/
│   └── routes/
│       └── executionRoutes.js      # REST API endpoints for execution
└── testExecution.js                # Test script
```

---

## 🔄 How It Works

### **Complete Flow:**

```
1. User Input (Natural Language)
   ↓
2. Intent Parser (AI → Structured Intent)
   ↓
3. Strategy Planner (Intent → Action Plan)
   ↓
4. Execution Engine (Action Plan → Transactions)
   ↓
5. Protocol Adapters (Encode Contract Calls)
   ↓
6. AgentKit Service (Send Gasless Transactions)
   ↓
7. Blockchain (Aave, Trader Joe)
```

### **Example:**

**User says:** "I want to invest $1000 in yield farming"

**Intent Parser outputs:**
```json
{
  "type": "yield_farming",
  "amount": 1000,
  "tokenSymbol": "USDC",
  "riskTolerance": "conservative"
}
```

**Strategy Planner outputs:**
```json
{
  "strategy": {
    "title": "Conservative USDC Lending",
    "expectedAPY": 5.2
  },
  "actions": [
    {
      "step": 1,
      "action": "approve",
      "protocol": "Aave V3",
      "params": { "token": "USDC", "amount": 1000 }
    },
    {
      "step": 2,
      "action": "supply",
      "protocol": "Aave V3",
      "params": { "asset": "USDC", "amount": 1000 }
    }
  ]
}
```

**Execution Engine:**
1. Converts action 1 → `aaveAdapter.encodeApprove()`
2. Converts action 2 → `aaveAdapter.encodeSupply()`
3. Sends both via `agentKitService.sendTransaction()`
4. Returns transaction hashes + Snowtrace links

---

## 🛠️ Key Components

### **1. AgentKit Service** (`agentKitService.js`)

**Purpose:** Wrapper around 0xGasless SDK (or ethers.js for testnet)

**Key Methods:**
- `initialize()` - Setup wallet and provider
- `sendTransaction(txData)` - Send single transaction
- `sendBatchTransactions(txArray)` - Send multiple in sequence
- `simulateTransaction(txData)` - Dry run without execution
- `getTransactionStatus(txHash)` - Check tx status

**Current Implementation:**
- ✅ Uses EOA mode on Fuji testnet (USE_EOA=true)
- ⏳ TODO: Add 0xGasless SDK for mainnet Smart Account mode

### **2. Aave Adapter** (`aaveAdapter.js`)

**Purpose:** Encodes Aave V3 contract calls

**Key Methods:**
- `encodeApprove(token, amount)` - Approve ERC20 for Aave
- `encodeSupply(asset, amount, user)` - Supply to lending pool
- `encodeWithdraw(asset, amount, user)` - Withdraw from pool
- `encodeBorrow(asset, amount, user)` - Borrow from pool
- `encodeRepay(asset, amount, user)` - Repay debt

**Example Usage:**
```javascript
const aaveAdapter = require('./services/execution/aaveAdapter');

// Encode USDC approval
const txData = await aaveAdapter.encodeApprove(
  '0x5425890298aed601595a70AB815c96711a31Bc65', // USDC
  '1000' // 1000 USDC
);

// txData = {
//   to: '0x5425...',
//   data: '0x095ea7b3...',
//   value: '0',
//   description: 'Approve 1000 tokens for Aave Pool'
// }
```

### **3. Trader Joe Adapter** (`traderJoeAdapter.js`)

**Purpose:** Encodes Trader Joe V2 swap calls

**Key Methods:**
- `encodeApprove(token, amount)` - Approve ERC20 for Router
- `encodeSwap(tokenIn, tokenOut, amount, user, slippage)` - Token swap
- `encodeSwapAVAXForTokens(tokenOut, avax, user)` - AVAX → Token
- `encodeSwapTokensForAVAX(tokenIn, amount, user)` - Token → AVAX
- `getQuote(tokenIn, tokenOut, amount)` - Get swap quote

**Example Usage:**
```javascript
const traderJoeAdapter = require('./services/execution/traderJoeAdapter');

// Encode AVAX → USDC swap
const txData = await traderJoeAdapter.encodeSwap(
  '0xd00ae08403B9bbb9124bB305C09058E32C39A48c', // WAVAX
  '0x5425890298aed601595a70AB815c96711a31Bc65', // USDC
  '1', // 1 AVAX
  userAddress,
  1.0 // 1% slippage
);

// txData includes expectedOutput and minOutput
```

### **4. Execution Engine** (`executionEngine.js`)

**Purpose:** Orchestrates strategy execution

**Key Methods:**
- `executeStrategy(strategy, actions, userAddress)` - Execute full strategy
- `simulateStrategy(strategy, actions, userAddress)` - Dry run simulation
- `actionToTransaction(action, userAddress)` - Convert AI action to tx
- `getTransactionStatus(txHash)` - Check tx status

**Example Usage:**
```javascript
const executionEngine = require('./services/execution/executionEngine');

// Execute a strategy
const result = await executionEngine.executeStrategy(
  strategy,  // From Strategy Planner
  actions,   // From Strategy Planner
  userAddress
);

// result = {
//   success: true,
//   executedActions: 2,
//   results: [
//     { step: 1, action: 'approve', txHash: '0x...', explorerUrl: '...' },
//     { step: 2, action: 'supply', txHash: '0x...', explorerUrl: '...' }
//   ]
// }
```

---

## 🌐 API Endpoints

### **Base URL:** `http://localhost:5000`

### **1. Test Execution Service**
```
GET /api/execute/test
```
Returns wallet address and status.

### **2. Execute Strategy**
```
POST /api/execute/strategy
```
**Body:**
```json
{
  "strategy": { "title": "...", "type": "yield_farming" },
  "actions": [
    { "step": 1, "action": "approve", "protocol": "Aave V3", "params": {...} },
    { "step": 2, "action": "supply", "protocol": "Aave V3", "params": {...} }
  ],
  "userAddress": "0x..." (optional)
}
```

### **3. Simulate Strategy**
```
POST /api/execute/simulate
```
Same body as execute, but doesn't send transactions (dry run).

### **4. Check Transaction Status**
```
GET /api/execute/status/:txHash
```

### **5. Get Wallet Info**
```
GET /api/execute/wallet
```
Returns wallet address and balance.

### **6. Full Flow (Parse + Generate + Execute)**
```
POST /api/execute/full-flow
```
**Body:**
```json
{
  "userInput": "I want to invest $1000 in yield farming",
  "executeImmediately": false
}
```
Set `executeImmediately: true` to actually execute (default is simulate only).

---

## 🧪 Testing

### **Run Test Script:**
```bash
cd backend
node testExecution.js
```

**What it tests:**
1. ✅ Initialize execution engine
2. ✅ Encode Aave approval
3. ✅ Encode Aave supply
4. ✅ Encode Trader Joe swap
5. ✅ Get swap quote
6. ✅ Simulate yield farming strategy
7. ⏳ Actual execution (commented out by default)

### **Test with cURL:**

**Simulate a strategy:**
```bash
curl -X POST http://localhost:5000/api/execute/full-flow \
  -H "Content-Type: application/json" \
  -d '{
    "userInput": "I want to invest $1000 in yield farming with low risk",
    "executeImmediately": false
  }'
```

**Check wallet:**
```bash
curl http://localhost:5000/api/execute/wallet
```

---

## 🔐 Environment Variables

Make sure your `.env` has:

```env
# Wallet configuration
PRIVATE_KEY=0xyour_private_key_here
USE_EOA=true

# RPC
AVALANCHE_FUJI_RPC=https://api.avax-test.network/ext/bc/C/rpc

# AI keys
GEMINI_API_KEY=your_gemini_key_here

# Optional (for data services)
NANSEN_API_KEY=your_nansen_key
COINGECKO_API_KEY=your_coingecko_key
```

---

## 🎯 Integration with Frontend

### **Frontend Flow:**

```javascript
// 1. User enters natural language
const userInput = "I want to earn 10% APY on USDC";

// 2. Call full-flow API (simulation)
const response = await fetch('http://localhost:5000/api/execute/full-flow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userInput,
    executeImmediately: false // Simulate first
  })
});

const result = await response.json();

// 3. Show user the strategy
console.log('Strategy:', result.strategy.title);
console.log('Expected APY:', result.strategy.expectedAPY);
console.log('Risk Level:', result.riskLevel);
console.log('Actions:', result.actions);

// 4. Show simulation results
console.log('Would succeed:', result.execution.wouldSucceed);
console.log('Gas estimate:', result.execution.totalGasEstimate);

// 5. User approves → Execute for real
if (userApproves) {
  const executeResponse = await fetch('http://localhost:5000/api/execute/strategy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      strategy: result.strategy,
      actions: result.actions
    })
  });
  
  const executed = await executeResponse.json();
  console.log('Tx hashes:', executed.results.map(r => r.txHash));
  console.log('Explorer links:', executed.explorerUrls);
}
```

---

## 🔧 Adding 0xGasless SDK (Mainnet Only)

### **Step 1: Research SDK**
Check https://docs.0xgasless.com/ for:
- Package name (e.g., `@0xgasless/agentkit`)
- Installation instructions
- API documentation

### **Step 2: Install SDK**
```bash
npm install @0xgasless/agentkit
# or whatever the correct package name is
```

### **Step 3: Update `agentKitService.js`**
```javascript
// Add at top of file:
const { AgentKit } = require('@0xgasless/agentkit');

// In initialize() method:
if (!this.useEOA) {
  // Mainnet mode: Use 0xGasless
  this.agentKit = new AgentKit({
    bundlerUrl: fujiConfig.GASLESS.BUNDLER_URL,
    paymasterUrl: fujiConfig.GASLESS.PAYMASTER_URL_TEMPLATE,
    chainId: fujiConfig.CHAIN_ID,
    privateKey: process.env.PRIVATE_KEY
  });
  
  await this.agentKit.initialize();
}

// In sendTransaction() method:
if (this.useEOA) {
  // Current code (EOA mode)
  ...
} else {
  // New code (Smart Account mode)
  const userOp = await this.agentKit.sendUserOperation({
    to: txData.to,
    data: txData.data,
    value: txData.value || 0
  });
  
  const receipt = await userOp.wait();
  return {
    success: true,
    txHash: receipt.transactionHash,
    receipt,
    explorerUrl: `https://snowtrace.io/tx/${receipt.transactionHash}`
  };
}
```

---

## 📊 Current Status

| Component | Status | Notes |
|-----------|--------|-------|
| AgentKit Service | ✅ Complete | EOA mode working, SDK TODO |
| Aave Adapter | ✅ Complete | All methods implemented |
| Trader Joe Adapter | ✅ Complete | Swap, quote methods working |
| Execution Engine | ✅ Complete | Strategy execution + simulation |
| Execution API | ✅ Complete | 6 endpoints ready |
| Test Script | ✅ Complete | Comprehensive testing |
| 0xGasless SDK | ⏳ TODO | Research + integrate for mainnet |

---

## 🚀 Next Steps

### **1. Test on Fuji Testnet**
```bash
cd backend
node testExecution.js
```

### **2. Get Testnet Tokens**
- **AVAX**: https://faucet.avax.network/
- **USDC**: https://app.aave.com/faucet/ (Aave Fuji faucet)

### **3. Try Full Flow**
```bash
# Start server
npm run dev

# In another terminal
curl -X POST http://localhost:5000/api/execute/full-flow \
  -H "Content-Type: application/json" \
  -d '{"userInput": "Supply 10 USDC to Aave", "executeImmediately": false}'
```

### **4. Build Frontend**
Create Next.js app to:
- Accept natural language input
- Show AI-generated strategy
- Display simulation results
- Execute with user approval
- Track transaction status

---

## 🎉 Success Criteria

✅ **Milestone 3 Complete when:**
1. Test script passes all 7 tests
2. Can simulate strategies without errors
3. Can execute real transactions on Fuji
4. Transactions appear on Snowtrace
5. Wallet balance updates correctly

---

## 📚 Resources

- **Aave V3 Docs**: https://docs.aave.com/developers/
- **Trader Joe Docs**: https://docs.traderjoexyz.com/
- **0xGasless Docs**: https://docs.0xgasless.com/
- **Avalanche Fuji Explorer**: https://testnet.snowtrace.io/
- **ethers.js v6 Docs**: https://docs.ethers.org/v6/

---

**Ready to test?** Run `node testExecution.js` and see the magic happen! ✨
