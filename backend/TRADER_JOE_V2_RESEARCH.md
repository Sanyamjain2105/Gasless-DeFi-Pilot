# Trader Joe V2 Liquidity Book Research

## Overview
Trader Joe V2 uses a **Liquidity Book (LB)** model instead of traditional constant product AMM (Uniswap V2 style).

## Key Differences from V1

### V1 (Traditional AMM):
- Uses `getAmountsOut(amountIn, path)` for quotes
- Uses `swapExactTokensForTokens(amountIn, amountOutMin, path, to, deadline)`
- Simple token path: `[tokenA, tokenB]`

### V2 (Liquidity Book):
- Uses **discrete price bins** instead of continuous curve
- Requires **bin steps** (fee tiers) in routing
- Different router interface
- Supports multiple bin steps (fee tiers): 1bps, 15bps, 20bps, etc.

## Official Addresses (Fuji Testnet)

### Router V2.1:
- Address: `0x3705aBF712ccD4fc56Ee76f0BD3009FD4013ad75`
- This is the **LBRouter** contract

### Known LB Pools:
- AVAX/USDC (20bps): `0x099deb72844417148E8ee4aA6752d138BedE0c39`
- AVAX/USDT (15bps): `0x0c1289b6D5335aae075E8Db2AF43E60E1eB2897E`
- USDC/USDT (1bps): `0x5091b52d5a2f2dFd5b29B103481d6cAc1Be1eB07`

## Required ABI Changes

### LBRouter V2.1 Interface:

```solidity
// Swap functions for LB
function swapExactTokensForTokens(
    uint256 amountIn,
    uint256 amountOutMin,
    Path memory path,  // Changed: uses Path struct with pairBinSteps
    address to,
    uint256 deadline
) external returns (uint256 amountOut);

function swapExactTokensForAVAX(
    uint256 amountIn,
    uint256 amountOutMinAVAX,
    Path memory path,
    address payable to,
    uint256 deadline
) external returns (uint256 amountOut);

function swapExactAVAXForTokens(
    uint256 amountOutMin,
    Path memory path,
    address to,
    uint256 deadline
) external payable returns (uint256 amountOut);

// Path struct
struct Path {
    uint256[] pairBinSteps;  // Array of bin steps (fee tiers)
    IERC20[] tokenPath;       // Array of tokens
}

// Quote function
function findBestPathFromAmountIn(
    address[] memory route,
    uint256 amountIn
) external view returns (
    Quote memory quote
);

struct Quote {
    address[] route;
    address[] pairs;
    uint256[] binSteps;
    uint256[] amounts;
    uint256[] virtualAmountsWithoutSlippage;
    uint256[] fees;
}
```

## Implementation Strategy

### 1. Find Best Route:
```javascript
// Use quoter to find best bin steps
const quoter = new ethers.Contract(LB_QUOTER_ADDRESS, QUOTER_ABI, provider);
const quote = await quoter.findBestPathFromAmountIn(
    [tokenIn, tokenOut],
    amountIn
);
// Returns: route, pairs, binSteps, amounts
```

### 2. Build Path Struct:
```javascript
const path = {
    pairBinSteps: quote.binSteps,  // e.g., [20] for 0.20% fee
    tokenPath: [tokenIn, tokenOut]
};
```

### 3. Execute Swap:
```javascript
await lbRouter.swapExactTokensForTokens(
    amountIn,
    amountOutMin,
    path,
    userAddress,
    deadline
);
```

## Default Bin Steps (Fee Tiers)
- 1 bps = 0.01% (stablecoin pairs)
- 15 bps = 0.15% (common pairs)
- 20 bps = 0.20% (standard pairs)
- 25 bps = 0.25%
- 50 bps = 0.50%

## Fallback Strategy
If quoter is not available or fails:
1. Try common bin steps: [20, 15, 1]
2. Default to 20bps for most pairs
3. Use 1bps for stablecoin pairs (USDC/USDT)

## References
- Trader Joe V2 Docs: https://docs.traderjoexyz.com/
- LBRouter Contract: https://snowtrace.io/address/0xb4315e873dBcf96Ffd0acd8EA43f689D8c20fB30
- GitHub: https://github.com/traderjoe-xyz/joe-v2
