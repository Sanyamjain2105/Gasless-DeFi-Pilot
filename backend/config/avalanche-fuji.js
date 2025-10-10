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
    WAVAX: '0xd00ae08403B9bbb9124bB305C09058E32C39A48c', // Official WAVAX on Fuji
    
    // Stablecoins on Fuji (these might need deployment or use faucet)
    USDC: '0x5425890298aed601595a70AB815c96711a31Bc65', // Aave Fuji USDC
    USDT: '0x', // To be verified
    DAI: '0x', // To be verified
    
    // Other test tokens
    LINK: '0x0b9d5D9136855f6FEc3c0993feE6E9CE8a297846',
    WBTC: '0x', // To be verified
    WETH: '0x', // To be verified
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
