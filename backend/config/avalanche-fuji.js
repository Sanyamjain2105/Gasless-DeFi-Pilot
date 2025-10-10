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
    
    // Stablecoins on Fuji - Aave V3 Reserve Tokens
    USDC: '0x6a17716Ce178e84835cfA73AbdB71cb455032456', // Aave V3 Fuji USDC
    USDT: '0x0343A9099f42868C1E8Ae9e501Abc043FD5fD816', // Aave V3 Fuji USDT
    DAI: '0xE8BA4db946a310A1Aca92571A53D3bdE834B5409', // Aave V3 Fuji DAI
    
    // Other test tokens
    LINK: '0x1410420D603293cc0Eec6eC0234a5c4b4061f4B1', // Aave V3 Fuji LINK
    WBTC: '0x9BDf15A56a03A542eA588137233013aBC5A4B98a', // Aave V3 Fuji WBTC
    WETH: '0x4288C8fa6A7Dd3fD62cc8306883df6E68e0627A0', // Aave V3 Fuji WETH
    AAVE: '0x6B07B2dD6879E56f522C79531cAa2A9306304F05', // Aave V3 Fuji AAVE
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
