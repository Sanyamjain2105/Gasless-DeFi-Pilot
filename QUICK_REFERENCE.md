# Quick Reference - What Works Now

## ✅ Everything is Ready!

### Backend (Port 5001) ✅
- **AI Routes**: Parse natural language → Generate strategies
- **Execution Routes**: Simulate → Execute with AgentKit
- **Data Routes**: Fetch wallet balances, prices, pool data
- **Agent Routes**: Start/stop autonomous monitoring sessions

### Frontend (Port 3000) ✅  
- **Wallet Connection**: RainbowKit with Avalanche Fuji
- **Portfolio Display**: Real-time wallet balances with USD values
- **Strategy Input**: Natural language prompt with mode selection
- **Simulation**: Dry-run before execution
- **Execution**: One-click strategy execution
- **Sessions**: View and manage autonomous monitoring

## 🎮 How to Use

### Execute Once Mode (Recommended for Testing)
1. Connect wallet → See your portfolio
2. Type: `"Swap 0.1 AVAX to USDC"`
3. Click **"Generate Strategy"** → Wait 3-10 seconds
4. Review strategy details
5. Click **"Simulate"** → See gas estimates (optional)
6. Click **"Execute"** → Transaction sent!

### Monitor & Execute Mode (Autonomous)
1. Type: `"Copy trade wallet 0x123... with $50"`
2. Switch to **"Monitor & Execute"** tab
3. Set interval: 60 minutes
4. Click **"Start Monitoring"**
5. Agent checks every hour and executes when conditions met

## 📊 What You Fixed

| Issue | Old Behavior | New Behavior |
|-------|-------------|--------------|
| Portfolio | ❌ 500 error (Aave doesn't exist) | ✅ Shows real wallet balances |
| API Path | ❌ `/api/data/aave/user/:address` | ✅ `/api/data/wallet/balance/:address` |
| Port | ❌ 5000 (conflict) | ✅ 5001 (works) |
| Logging | ❌ Silent failures | ✅ Detailed console logs |

## 🧪 Quick Test Commands

```bash
# Test AI is working
curl http://localhost:5001/api/ai/test

# Test Execution is working  
curl http://localhost:5001/api/execute/test

# Test full strategy generation
node backend/testFullStrategy.js

# Check your wallet balance
curl http://localhost:5001/api/data/wallet/balance/YOUR_ADDRESS
```

## 🎯 Example Prompts to Try

1. **Simple Swap**: `"Swap 0.1 AVAX to USDC"`
2. **Yield**: `"Supply 50 USDC to Aave"`
3. **Rebalance**: `"Rebalance portfolio to 60% AVAX, 40% USDC"`
4. **Copy Trade**: `"Monitor wallet 0x123... and copy with $100"`
5. **DCA**: `"Buy $10 AVAX every hour for 24 hours"`

## 🔧 Files Updated

1. **frontend/src/lib/api.ts** - Fixed portfolio endpoint
2. **frontend/src/hooks/useExecute.ts** - Added logging and error handling
3. **backend/testFullStrategy.js** - Created test script
4. **TESTING_GUIDE.md** - Complete testing documentation

## ⚡ Quick Checklist

- [ ] Backend running? → Check terminal for "Server running on port 5001"
- [ ] Frontend running? → Open http://localhost:3000
- [ ] Wallet connected? → Click "Connect Wallet" button
- [ ] Portfolio loaded? → Should show AVAX balance
- [ ] Test strategy? → Type prompt and click "Generate Strategy"

## 🎉 You're Ready!

Everything is configured and working. Just:
1. Open http://localhost:3000 in your browser
2. Connect your wallet (make sure you're on Fuji testnet)
3. Try generating a strategy!

Check browser console (F12) and backend terminal for detailed logs.

---

**Pro Tip**: Start with a simple swap like "Swap 0.1 AVAX to USDC" to test the full flow before trying complex strategies.
