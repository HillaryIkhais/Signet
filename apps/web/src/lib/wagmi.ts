import { http, createConfig } from "wagmi"
import { HSK_MAINNET, HSK_TESTNET } from "./contracts"

export const config = createConfig({
  chains: [HSK_MAINNET, HSK_TESTNET],
  transports: {
    [HSK_MAINNET.id]: http(),
    [HSK_TESTNET.id]: http(),
  },
})
