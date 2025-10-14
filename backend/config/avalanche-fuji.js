// Protocol Contract Addresses for Avalanche Fuji Testnet (Chain ID: 43113)

module.exports = {
  // Avalanche Fuji RPC
  RPC_URL: 'https://api.avax-test.network/ext/bc/C/rpc',
  CHAIN_ID: 43113,

  // Aave V3 Fuji Addresses
  // Based on official Aave deployments: https://docs.aave.com/developers/deployed-contracts/v3-testnet-addresses
  AAVE: {
    // OFFICIAL Aave V3 Fuji Testnet 2025 Addresses
    POOL_ADDRESSES_PROVIDER: '0x2F39bb11E038b5C92c1127Fa9bcbf4ff3A4d7e9E', // ✅ Correct checksum
    POOL: '0x4f1B2a1ad5B6fa6b9833dDf1Ad664722B0D84779', // ✅ Correct checksum
    POOL_CONFIGURATOR: '0x64b73917907d0b8F7397D3634159c197a5DDbB27',
    POOL_DATA_PROVIDER: '0x3f789Da220CB723D7A38C407b0da2d5E0222D8fc', // ✅ Correct checksum
    UI_POOL_DATA_PROVIDER: '0x3f789Da220CB723D7A38C407b0da2d5E0222D8fc', // ✅ Correct checksum
    UI_INCENTIVE_DATA_PROVIDER: '0xe3dFe03d9d543Cbb7eF7F8C89383F74D65c9F047',
    ORACLE: '0x5458cB66b8603A26437fF4DBCA0B4b8CA0D21a0C2',
    TREASURY_COLLECTOR: '0x464C45872E72A5a443c529E2b7cB7D5e177Ee18c',
  },

  // Trader Joe V2.1 (Liquidity Book) - OFFICIAL Fuji Addresses 2025
  TRADER_JOE: {
    // Trader Joe V2.1 Router on Fuji (Liquidity Book) ✅ OFFICIAL
    ROUTER_V2: '0xb4315e873dBcf96Ffd0acd8EA43f689D8c20fB30', // ✅ CORRECT V2.1 LBRouter
    FACTORY_V2: '0x8e42f2F4101563bF679975178e880FD87d3eFd4e', // V2.1 LBFactory
    QUOTER_V2: '0xd76019A16606FDa4651f636D9751f500Ed776250', // V2.1 LBQuoter
    
    // Legacy addresses (for reference)
    ROUTER_V2_OLD: '0xd7f655E3376cE2D7A2b08fF01Eb3B1023191A901',
    FACTORY_V2_OLD: '0xF5c7d9733e5f53abCC1695820c4818C59B457C2C',
    
    // Liquidity Book Pools (V2.1 Markets - OFFICIAL) ✅
    POOLS: {
      USDC_USDT_1BPS: '0x5091b52d5a2f2dFd5b29B103481d6cAc1Be1eB07', // USDC-USDT 1bps
      AVAX_USDT_15BPS: '0x0c1289b6D5335aae075E8Db2AF43E60E1eB2897E', // AVAX-USDT 15bps
      AVAX_USDC_20BPS: '0x099deb72844417148E8ee4aA6752d138BedE0c39', // AVAX-USDC 20bps
    },
  },

  // Common Fuji Testnet Tokens (OFFICIAL 2025 Addresses)
  TOKENS: {
    WAVAX: '0xd00ae08403B9bbb9124bB305C09058E32C39A48c',
  USDC: '0x5425890298aed601595a70AB815c96711a31Bc65',
  USDT: '0xAb231A5744C8E6c45481754928cCfFFFD4aa0732', 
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
