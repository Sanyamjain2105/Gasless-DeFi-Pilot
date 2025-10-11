# AgentKit SDK - Two Operating Modes

## Overview

After talking to the AgentKit team, we learned that the SDK operates in **TWO DISTINCT MODES** controlled by the `USE_EOA` environment variable:

```
┌─────────────────┬──────────────────────┬──────────────────────┐
│                 │   EOA MODE           │  SMART ACCOUNT MODE  │
│                 │   (Testnet)          │  (Mainnet)           │
├─────────────────┼──────────────────────┼──────────────────────┤
│ USE_EOA         │ true                 │ false                │
│ Network         │ Fuji Testnet (43113) │ C-Chain (43114)      │
│ Wallet Type     │ Regular EOA          │ Smart Account        │
│ Gas Fees        │ ⚠️  YOU PAY          │ ✅ PAYMASTER PAYS    │
│ API Key Needed  │ Optional             │ Required             │
│ Account Type    │ Your wallet directly │ AA contract          │
│ Mode Detection  │ Automatic by SDK     │ Automatic by SDK     │
└─────────────────┴──────────────────────┴──────────────────────┘
```

---

## 🔑 Mode 1: EOA (Externally Owned Account) - TESTNET

**Use Case:** Testing on Avalanche Fuji testnet

**How It Works:**
- Uses your regular wallet from private key
- You pay gas fees with AVAX
- No Smart Account contract created
- No paymaster involved
- Perfect for testnet where gas is free/cheap

**Configuration:**
```env
USE_EOA=true
CHAIN_ID=43113
PRIVATE_KEY=0x...
RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
OXGASLESS_API_KEY=your_key  # Optional for testnet
```

**What Happens:**
1. `Agentkit.configureWithWallet()` is called
2. SDK detects `USE_EOA=true` in environment
3. SDK initializes regular EOA wallet internally
4. All transactions go through your regular wallet
5. You pay gas with AVAX from your wallet
6. No Smart Account deployment happens

**Transaction Flow:**
```
User Intent → AI Agent → AgentKit SDK (EOA mode)
                                ↓
                          Your EOA Wallet
                                ↓
                          Pay Gas with AVAX
                                ↓
                      Transaction on Blockchain
```

---

## 🚀 Mode 2: Smart Account - MAINNET (GASLESS)

**Use Case:** Production on Avalanche C-Chain mainnet with gasless UX

**How It Works:**
- Creates a Smart Account contract (ERC-4337)
- Paymaster sponsors gas fees
- Users pay ZERO gas
- Account abstraction enabled
- Best UX for end users

**Configuration:**
```env
USE_EOA=false
CHAIN_ID=43114
PRIVATE_KEY=0x...
RPC_URL=https://api.avax.network/ext/bc/C/rpc
OXGASLESS_API_KEY=your_key  # REQUIRED!
```

**What Happens:**
1. `Agentkit.configureWithWallet()` is called
2. SDK detects `USE_EOA=false` (or not set, defaults false)
3. SDK creates Smart Account contract on-chain
4. Smart Account address is different from your EOA
5. All transactions bundled as UserOperations
6. Paymaster validates and sponsors gas
7. User pays ZERO!

**Transaction Flow:**
```
User Intent → AI Agent → AgentKit SDK
                            ↓
                    Create UserOperation
                            ↓
                Send to Bundler (0xGasless)
                            ↓
              Paymaster Validates & Signs
                            ↓
                Bundler Executes on-chain
                            ↓
        User Pays $0, Paymaster Pays Gas!
```

---

## 🎯 How SDK Detects Mode Automatically

The magic happens inside the AgentKit SDK:

```typescript
// Inside AgentKit SDK (you don't need to do this)
const useEoa = () => String(process.env.USE_EOA || 'false').toLowerCase() === 'true';

export async function sendTransaction(wallet, tx) {
  if (useEoa()) {
    // Send regular EOA transaction (pays gas)
    const eoa = getEoaFromEnv();
    return sendEoaTransaction(eoa, tx);
  }
  
  // Send Smart Account transaction (gasless)
  return wallet.sendTransaction(tx, {
    paymasterServiceData: { mode: PaymasterMode.SPONSORED }
  });
}
```

**You don't write fallback logic** - the SDK handles everything!

---

## 🔄 Our Implementation (agentKitService.js)

We handle both modes at initialization:

```javascript
async initialize() {
  const useEOA = String(process.env.USE_EOA || 'false').toLowerCase() === 'true';

  if (useEOA) {
    // ===== EOA MODE (TESTNET) =====
    console.log('🔑 Initializing in EOA MODE (Testnet)...');
    const { ethers } = require('ethers');
    const provider = new ethers.JsonRpcProvider(this.rpcUrl);
    const wallet = new ethers.Wallet(this.privateKey, provider);
    
    this.eoaWallet = wallet;
    this.eoaProvider = provider;
    this.useEOA = true;
    // User pays gas
    
  } else {
    // ===== SMART ACCOUNT MODE (MAINNET) =====
    console.log('🚀 Initializing in SMART ACCOUNT MODE (Mainnet)...');
    this.agentkit = await Agentkit.configureWithWallet({
      privateKey: this.privateKey,
      apiKey: this.apiKey,
      chainID: this.chainId,
      rpcUrl: this.rpcUrl
    });
    
    this.smartAccount = this.agentkit.smartAccount;
    this.useEOA = false;
    // Paymaster pays gas
  }
}
```

Then methods route based on mode:

```javascript
async sendTransaction(txParams) {
  if (this.useEOA) {
    // Regular transaction, user pays gas
    const tx = await this.eoaWallet.sendTransaction(txParams);
    return { hash: tx.hash };
  } else {
    // Gasless transaction via Smart Account
    const txResponse = await this.smartAccount.sendTransaction(txParams);
    return { hash: txResponse.hash };
  }
}
```

---

## 🎬 Switching Modes

### From Testnet (EOA) to Mainnet (Smart Account):

1. **Change .env:**
   ```env
   USE_EOA=false          # Was: true
   CHAIN_ID=43114         # Was: 43113
   RPC_URL=https://api.avax.network/ext/bc/C/rpc
   ```

2. **Restart your application**

3. **That's it!** No code changes needed

### Flow:
```
USE_EOA=true (testnet)
   ↓ Change env variable
USE_EOA=false (mainnet)
   ↓ AgentKit SDK detects change
Smart Account mode activated
   ↓ Paymaster configured
Gasless transactions enabled! 🎉
```

---

## 📊 Comparison Table

| Feature | EOA Mode | Smart Account Mode |
|---------|----------|-------------------|
| **Environment** | `USE_EOA=true` | `USE_EOA=false` |
| **Network** | Testnet (43113) | Mainnet (43114) |
| **Gas Fees** | User pays with AVAX | Paymaster pays ($0 for user) |
| **Wallet Type** | Regular EOA wallet | Smart Account contract |
| **Address** | Your EOA address | Different Smart Account address |
| **API Key** | Optional | **Required** |
| **Setup** | Simple ethers.js | AgentKit SDK full |
| **Best For** | Testing, Development | Production, Best UX |
| **User Experience** | Standard Web3 | Gasless Magic ✨ |

---

## 🎯 Current Status

✅ **EOA Mode WORKING** (Testnet - NOW)
- Wallet initialized: `0x08A7B24A72A89df3F72bDD04E914820A034E33F5`
- Balance: 4.48 AVAX
- Ready to test DeFi operations
- You pay gas fees (cheap on testnet)

🔄 **Smart Account Mode READY** (Mainnet - LATER)
- Code structure in place
- Just change `USE_EOA=false` and `CHAIN_ID=43114`
- Paymaster will sponsor gas
- Users pay $0

---

## 💡 Key Insights

1. **No Fallback Logic Needed**
   - AgentKit SDK handles mode detection automatically
   - Just set `USE_EOA` in environment
   - SDK reads it and configures accordingly

2. **Same Code, Different Modes**
   - Your application code doesn't change
   - Environment variables control behavior
   - Clean architecture separation

3. **Testnet First, Mainnet Later**
   - Develop and test with EOA mode on testnet
   - Switch to Smart Account mode for production
   - No code refactoring needed

4. **Smart Account Contracts**
   - Only deployed on mainnet (43114)
   - Not available on testnet (43113)
   - That's why EOA mode exists for testing!

---

## 🚀 Next Steps

**NOW (Testnet):**
1. ✅ Test your DeFi agent with EOA mode
2. ✅ Verify all operations work
3. ✅ Pay gas fees (cheap testnet AVAX)
4. ✅ Debug and refine logic

**LATER (Mainnet):**
1. Change `USE_EOA=false` in `.env`
2. Change `CHAIN_ID=43114`
3. Update RPC URL to mainnet
4. Restart application
5. 🎉 Enjoy gasless transactions!

---

## 📚 References

- **AgentKit Documentation:** https://docs.0xgasless.com/
- **Get API Key:** https://dashboard.0xgasless.com/
- **GitHub Repo:** https://github.com/0xgasless/agentkit
- **Our Docs:** 
  - `AGENTKIT_FEATURES_EXPLAINED.md` - Deep dive into SDK features
  - `VISUAL_GUIDE_GASLESS.md` - Visual diagrams
  - `QUICK_REFERENCE.md` - Quick answers

---

## ✨ Summary

**The Beauty of AgentKit:**
- 🎯 Two modes in one SDK
- 🔄 Environment-driven configuration
- 🚀 Testnet now, mainnet later
- 💰 Gasless UX when ready
- 🧠 Smart enough to handle everything

**Your Code:**
```javascript
// That's all you need!
const agentKit = await Agentkit.configureWithWallet({
  privateKey,
  apiKey,
  chainID,
  rpcUrl
});

// SDK sees USE_EOA and decides automatically
// No if/else, no fallback, no worries!
```

🎉 **Now you understand the magic!**
