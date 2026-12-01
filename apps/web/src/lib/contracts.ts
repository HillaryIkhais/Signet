export const TREASURY_ABI = [
  "function registerAgent(address agent, address token, address[] allowedRecipients, uint256 maxIndividualPayment, uint256 individualAllocation, uint256 expiry) external",
  "function revokeAgent(address agent) external",
  "function setGlobalBudget(uint256 amount) external",
  "function deposit(address token, uint256 amount) external",
  "function reserveAndPay(address agent, uint256 nonce, address token, address recipient, uint256 amount) external",
  "function remainingBudget() view returns (uint256)",
  "function getAgent(address agent) view returns (bool active, bool revoked, address token, uint256 maxIndividualPayment, uint256 individualAllocation, uint256 expiry)",
  "event AgentRegistered(address indexed agent, address indexed token, uint256 individualAllocation, uint256 maxIndividualPayment, uint256 expiry)",
  "event AgentRevoked(address indexed agent)",
  "event GlobalBudgetSet(uint256 globalBudget)",
  "event PaymentExecuted(address indexed agent, address indexed recipient, uint256 amount, uint256 remainingBudget)",
] as const

export const DELEGATED_ACCOUNT_ABI = [
  "function executePayment(address agent, uint256 nonce, address token, address recipient, uint256 amount, bytes32 mandateHash) external",
  "function isValidSignature(bytes32 hash, bytes calldata signature) view returns (bytes4 magicValue)",
  "event HSPReceipt(bytes32 indexed mandateHash, address indexed agent, address indexed recipient, uint256 amount, uint256 remainingBudget)",
] as const

// HSK Chain
export const HSK_MAINNET = {
  id: 177,
  name: "HSK Chain Mainnet",
  network: "hsk",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.hskchain.com"] },
  },
  blockExplorers: {
    default: { name: "HashKey Scan", url: "https://scan.hskchain.com" },
  },
} as const

export const HSK_TESTNET = {
  id: 133,
  name: "HSK Chain Testnet",
  network: "hsk-testnet",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.testnet.hskchain.com"] },
  },
  blockExplorers: {
    default: { name: "HashKey Scan Testnet", url: "https://scan.testnet.hskchain.com" },
  },
} as const

// USDC on HSK mainnet
export const USDC_MAINNET = "0x054ed45810DbBAb8B27668922D110669c9D88D0a" as const

// Contract addresses — set after deployment
export const TREASURY_ADDRESS = process.env.NEXT_PUBLIC_TREASURY_ADDRESS as `0x${string}`
export const DELEGATED_ACCOUNT_ADDRESS = process.env.NEXT_PUBLIC_DELEGATED_ACCOUNT_ADDRESS as `0x${string}`
