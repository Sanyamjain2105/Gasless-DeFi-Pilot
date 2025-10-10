# 🎯 Quick Reference: Where to Code What

## 📁 File Locations

```
backend/
├── services/
│   ├── execution/                    # ← NEW! Execution layer
│   │   ├── agentKitService.js       # Transaction sender (EOA/Smart Account)
│   │   ├── aaveAdapter.js           # Encode Aave calls (supply, withdraw, etc.)
│   │   ├── traderJoeAdapter.js      # Encode Trader Joe swaps
│   │   └── executionEngine.js       # Orchestrator (glues everything together)
│   │
│   ├── ai/                           # Existing AI layer
│   │   ├── intentParser.js          # Natural language → JSON
│   │   └── strategyPlanner.js       # JSON → Action plan
│   │
│   └── dataPipelines/                # Existing data layer
│       ├── aaveService.js           # Read Aave data
│       ├── traderJoeService.js      # Read Trader Joe data
│       └── ...
│
├── api/routes/
│   ├── executionRoutes.js           # ← NEW! Execution API endpoints
│   ├── aiRoutes.js                  # Existing AI endpoints
│   └── dataRoutes.js                # Existing data endpoints
│
├── server.js                         # ← UPDATED! Added execution routes
├── testExecution.js                  # ← NEW! Test script
└── AGENTKIT_INTEGRATION.md          # ← NEW! Complete guide
```

---

## 🔄 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INPUT                               │
│  "I want to invest $1000 in yield farming with low risk"        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              INTENT PARSER (AI)                                  │
│  services/ai/intentParser.js                                     │
│                                                                   │
│  Output: {                                                       │
│    type: "yield_farming",                                        │
│    amount: 1000,                                                 │
│    riskTolerance: "conservative"                                 │
│  }                                                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│           STRATEGY PLANNER (AI + Data)                           │
│  services/ai/strategyPlanner.js                                  │
│  ├─ Queries Aave pools (dataPipelines/aaveService.js)          │
│  ├─ Queries market data (dataPipelines/coinGeckoService.js)    │
│  └─ Generates action plan                                       │
│                                                                   │
│  Output: {                                                       │
│    strategy: { title: "...", expectedAPY: 5.2 },               │
│    actions: [                                                    │
│      { step: 1, action: "approve", params: {...} },            │
│      { step: 2, action: "supply", params: {...} }              │
│    ]                                                             │
│  }                                                               │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│             EXECUTION ENGINE                                     │
│  services/execution/executionEngine.js                           │
│  ├─ Takes action array                                          │
│  ├─ Routes to appropriate adapter                               │
│  └─ Executes in sequence                                        │
└────────────┬─────────────────────┬──────────────────────────────┘
             │                     │
             ▼                     ▼
┌────────────────────┐  ┌────────────────────────┐
│  AAVE ADAPTER      │  │  TRADER JOE ADAPTER    │
│  aaveAdapter.js    │  │  traderJoeAdapter.js   │
│                    │  │                        │
│  • encodeApprove() │  │  • encodeApprove()     │
│  • encodeSupply()  │  │  • encodeSwap()        │
│  • encodeWithdraw()│  │  • getQuote()          │
└─────────┬──────────┘  └──────────┬─────────────┘
          │                        │
          └────────────┬───────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│              AGENTKIT SERVICE                                    │
│  services/execution/agentKitService.js                           │
│  ├─ sendTransaction(txData)                                     │
│  ├─ Fuji: EOA mode (standard tx)                               │
│  └─ Mainnet: Smart Account mode (gasless)                      │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                   BLOCKCHAIN                                     │
│  • Avalanche Fuji Testnet                                       │
│  • Aave V3 Pool Contract                                        │
│  • Trader Joe Router Contract                                   │
│                                                                   │
│  Transactions appear on: testnet.snowtrace.io                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎬 Code Example: Full Flow

### **Backend:**

```javascript
// 1. User input comes in via API
POST /api/execute/full-flow
{
  "userInput": "Invest $1000 in yield farming",
  "executeImmediately": false  // Simulate first
}

// 2. Server processes (api/routes/executionRoutes.js):
const intentResult = await intentParser.parseIntent(userInput);
// → { type: "yield_farming", amount: 1000, ... }

const strategyResult = await strategyPlanner.generateStrategy(intentResult.intent);
// → { strategy: {...}, actions: [{...}, {...}] }

const executionResult = await executionEngine.simulateStrategy(
  strategyResult.strategy,
  strategyResult.actions
);
// → { wouldSucceed: true, totalGasEstimate: "450000" }

// 3. Return to frontend
return {
  intent: intentResult.intent,
  strategy: strategyResult.strategy,
  actions: strategyResult.actions,
  simulation: executionResult
};
```

### **Frontend (future):**

```javascript
// 1. Call API
const response = await fetch('/api/execute/full-flow', {
  method: 'POST',
  body: JSON.stringify({
    userInput: "Invest $1000 in yield farming",
    executeImmediately: false
  })
});

const result = await response.json();

// 2. Show to user
console.log('Strategy:', result.strategy.title);
console.log('Risk:', result.riskLevel);
console.log('Expected APY:', result.strategy.expectedAPY);
console.log('Will succeed:', result.simulation.wouldSucceed);

// 3. If user approves, execute for real
if (userClicksApprove) {
  const executeResponse = await fetch('/api/execute/strategy', {
    method: 'POST',
    body: JSON.stringify({
      strategy: result.strategy,
      actions: result.actions
    })
  });
  
  const executed = await executeResponse.json();
  console.log('Tx hashes:', executed.results.map(r => r.txHash));
}
```

---

## 🧪 How to Test RIGHT NOW

### **1. Start the server:**
```bash
cd backend
npm run dev
```

### **2. Run test script in another terminal:**
```bash
cd backend
node testExecution.js
```

Expected output:
```
🧪 Testing Execution Service

============================================================

📋 Test 1: Initialize Execution Engine
✅ Initialized
  Wallet: 0x1234...
  Balance: 2.5 AVAX

📋 Test 2: Encode Aave Token Approval
✅ Encoded approval transaction
  To: 0x5425...
  Data: 0x095ea7b3...
  Description: Approve 100 tokens for Aave Pool

...

✅ All tests passed!
```

### **3. Test via API:**
```bash
# Get wallet info
curl http://localhost:5000/api/execute/wallet

# Simulate a strategy
curl -X POST http://localhost:5000/api/execute/full-flow \
  -H "Content-Type: application/json" \
  -d '{"userInput": "I want to supply 10 USDC to Aave", "executeImmediately": false}'
```

---

## 🔑 Key Concepts

### **1. Adapters (Protocol-Specific)**
**Location:** `services/execution/aaveAdapter.js`, `traderJoeAdapter.js`

**Job:** Convert high-level actions → raw contract calls

**Example:**
```javascript
// Input: "Supply 100 USDC to Aave"
// Output: Encoded transaction data
{
  to: '0xPoolAddress',
  data: '0x617ba037000000...',  // Encoded supply() call
  value: '0'
}
```

### **2. Execution Engine (Orchestrator)**
**Location:** `services/execution/executionEngine.js`

**Job:** Take AI action plan → route to adapters → send transactions

**Example:**
```javascript
actions = [
  { action: 'approve', protocol: 'Aave V3', params: {...} },
  { action: 'supply', protocol: 'Aave V3', params: {...} }
];

// Engine routes:
// action 1 → aaveAdapter.encodeApprove() → agentKitService.sendTransaction()
// action 2 → aaveAdapter.encodeSupply() → agentKitService.sendTransaction()
```

### **3. AgentKit Service (Transaction Sender)**
**Location:** `services/execution/agentKitService.js`

**Job:** Actually send transactions to blockchain

**Modes:**
- **Fuji (USE_EOA=true):** Standard wallet transactions (costs gas)
- **Mainnet (USE_EOA=false):** Smart Account via 0xGasless (gasless!)

---

## 📝 Where to Add Your Code

### **If you need to add a NEW protocol (e.g., Uniswap):**

1. **Create adapter:** `services/execution/uniswapAdapter.js`
   ```javascript
   class UniswapAdapter {
     async encodeSwap(...) { /* encode Uniswap calls */ }
   }
   ```

2. **Update execution engine:** `services/execution/executionEngine.js`
   ```javascript
   if (protocol === 'Uniswap') {
     return await this.encodeUniswapAction(...);
   }
   ```

3. **Done!** AI can now use Uniswap

### **If you need to add 0xGasless SDK:**

1. **Install package:**
   ```bash
   npm install @0xgasless/agentkit
   ```

2. **Update:** `services/execution/agentKitService.js`
   - Import SDK at top
   - Initialize in `initialize()` method
   - Use in `sendTransaction()` when `USE_EOA=false`

3. **See:** `AGENTKIT_INTEGRATION.md` for detailed steps

---

## 🎯 Summary

| What | Where | Purpose |
|------|-------|---------|
| **Encode Aave calls** | `aaveAdapter.js` | Convert actions → contract data |
| **Encode Trader Joe calls** | `traderJoeAdapter.js` | Convert swaps → contract data |
| **Orchestrate execution** | `executionEngine.js` | Route actions → adapters → blockchain |
| **Send transactions** | `agentKitService.js` | Wallet + RPC interaction |
| **API endpoints** | `executionRoutes.js` | REST API for frontend |
| **Test everything** | `testExecution.js` | Verify all components work |

---

**You're all set! 🚀 Run `node testExecution.js` to see it work!**
