// Protocol Contract Addresses for Avalanche Fuji Testnet (Chain ID: 43113)

module.exports = {
  // Avalanche Fuji RPC
  RPC_URL: 'https://api.avax-test.network/ext/bc/C/rpc',
  CHAIN_ID: 43113,

  // Aave V3 Fuji Addresses
  // Based on official Aave deployments
  AAVE: {
    // Pool Addresses Provider - Entry point to get all protocol contracts
    POOL_ADDRESSES_PROVIDER: '0x220c6A7D868FC38ECB47d5E69b99e9906300286A', // Fuji V3
    
    // Will be fetched dynamically from PoolAddressesProvider:
    // - POOL: await provider.getPool()
    // - POOL_DATA_PROVIDER: await provider.getPoolDataProvider()
    // - PRICE_ORACLE: await provider.getPriceOracle()
  },

  // Trader Joe Fuji Addresses
  TRADER_JOE: {
    // Trader Joe V2 Router on Fuji
    ROUTER_V2: '0xd7f655E3376cE2D7A2b08fF01Eb3B1023191A901',
    FACTORY_V2: '0xF5c7d9733e5f53abCC1695820c4818C59B457C2C',
    
    // Liquidity Book (V2.1) - Latest DEX
    LB_ROUTER: '0xb4315e873dBcf96Ffd0acd8EA43f689D8c20fB30',
    LB_FACTORY: '0x8e42f2F4101563bF679975178e883EC7FF5e5a3d',
  },

  // Common Fuji Testnet Tokens
  TOKENS: {
    // Native token wrapper
    WAVAX: '0x8d3d33232bfcb7B901846AE7B8E84aE282ee2882', // Aave V3 Fuji WAVAX
    
    // Stablecoins on Fuji - ACTUAL TESTNET TOKENS (from Aave UI faucet)
    USDC: '0xCaC7Ffa82c0f43EBB0FC11FCd32123EcA46626cf', // YOUR testnet USDC
    DAI: '0x676bD5B5d0955925aeCe653C50426940c58036c8', // YOUR testnet DAI
    
    // Other test tokens (from Aave UI faucet)
    AAVE: '0xfB4CeA030Fa61FC435E922CFDc4bF9C80456E19b', // YOUR testnet AAVE
    WBTC: '0x0EFD8Ad2231c0B9C4d63F892E0a0a59a626Ce88d', // YOUR testnet WBTC
    WETH: '0xf97b6C636167B529B6f1D729Bd9bC0e2Bd491848', // YOUR testnet WETH
    
    // Aave aTokens (interest-bearing tokens)
    aAvaDAI: '0xc2E0542ae75DF6ceC02fea12972918a5D18Eb956', // aToken for DAI
    
    // Other tokens (may need updating if you use them)
    USDT: '0x0343A9099f42868C1E8Ae9e501Abc043FD5fD816', // Aave V3 Fuji USDT
    LINK: '0x1410420D603293cc0Eec6eC0234a5c4b4061f4B1', // Aave V3 Fuji LINK
  },

  // Chainlink Price Feeds on Fuji
  CHAINLINK: {
    AVAX_USD: '0x5498BB86BC934c8D34FDA08E81D444153d0D06aD',
    ETH_USD: '0x86d67c3D38D2bCeE722E601025C25a575021c6EA',
    BTC_USD: '0x31CF013A08c6Ac228C94551d535d5BAfE19c602a',
  },

  // Benqi Fuji (Alternative lending protocol)
  BENQI: {
    // Benqi lending pools on Fuji
    COMPTROLLER: '0x', // To be added if needed
  },

  // 0xGasless Configuration
  GASLESS: {
    // IMPORTANT: Fuji testnet requires USE_EOA=true in .env
    // Smart Account (AA) mode is not supported on Fuji testnet
    // Transactions will be executed via traditional EOA (externally owned account)
    BUNDLER_URL: 'https://bundler.0xgasless.com/43113',
    PAYMASTER_URL_TEMPLATE: 'https://paymaster.0xgasless.com/v1/43113/rpc/',
    USE_EOA: true, // Required for Fuji testnet
  }
};
