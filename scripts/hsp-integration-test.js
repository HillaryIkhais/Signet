#!/usr/bin/env node
// SIGNET HSP Integration Test — HSK Chain Testnet
// Run with: node scripts/hsp-integration-test.js
// Requires: viem, your funded EOA private keys in .env

import { createWalletClient, http, parseAbi, encodeFunctionData } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

// ============================================================
// CONFIGURATION — SET YOUR ENV VARS
// ============================================================
const RPC_URL = process.env.HSK_TESTNET_RPC || 'https://testnet.hsk.xyz';
const CHAIN_ID = 133;
const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;
const PRINCIPAL_PRIVATE_KEY = process.env.PRINCIPAL_PRIVATE_KEY;
const AGENT_A_PRIVATE_KEY = process.env.AGENT_A_PRIVATE_KEY;
const AGENT_B_PRIVATE_KEY = process.env.AGENT_B_PRIVATE_KEY;
const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS; // deployed contract
const DELEGATED_ACCOUNT_ADDRESS = process.env.DELEGATED_ACCOUNT_ADDRESS; // deployed contract
const TESTNET_USDC = process.env.TESTNET_USDC; // from HSP chain registry
const RECIPIENT = process.env.RECIPIENT;
const EXPIRY = Math.floor(Date.now() / 1000) + 604800; // 7 days

if (!DEPLOYER_PRIVATE_KEY || !PRINCIPAL_PRIVATE_KEY || !AGENT_A_PRIVATE_KEY || !AGENT_B_PRIVATE_KEY) {
  console.error('Missing private keys. Set DEPLOYER_PRIVATE_KEY, PRINCIPAL_PRIVATE_KEY, AGENT_A_PRIVATE_KEY, AGENT_B_PRIVATE_KEY');
  process.exit(1);
}

if (!TREASURY_ADDRESS || !DELEGATED_ACCOUNT_ADDRESS || !TESTNET_USDC || !RECIPIENT) {
  console.error('Missing contract addresses. Deploy contracts first (deploy.sh), then set env vars');
  process.exit(1);
}

// ============================================================
// CONTRACT ABIs
// ============================================================
const TREASURY_ABI = parseAbi([
  'function registerAgent(address agent, address token, address[] allowedRecipients, uint256 maxIndividualPayment, uint256 individualAllocation, uint256 expiry) external',
  'function revokeAgent(address agent) external',
  'function setGlobalBudget(uint256 amount) external',
  'function deposit(address token, uint256 amount) external',
  'function reserveAndPay(address payer, address agent, uint256 nonce, address token, address recipient, uint256 amount) external',
  'function remainingBudget() view returns (uint256)',
  'function getAgent(address agent) view returns (bool active, bool revoked, address token, uint256 maxIndividualPayment, uint256 individualAllocation, uint256 expiry)',
  'function delegatedAccount() view returns (address)',
  'event AgentRegistered(address indexed agent, address indexed token, uint256 individualAllocation, uint256 maxIndividualPayment, uint256 expiry)',
  'event AgentRevoked(address indexed agent)',
  'event GlobalBudgetSet(uint256 globalBudget)',
  'event PaymentExecuted(address indexed agent, address indexed recipient, uint256 amount, uint256 remainingBudget)',
  'event PaymentRejected(address indexed agent, address indexed recipient, uint256 amount, string reason)',
]);

const DELEGATED_ACCOUNT_ABI = parseAbi([
  'function initialize(address _treasury, address _owner) external',
  'function executePayment(address agent, uint256 nonce, address token, address recipient, uint256 amount, bytes32 mandateHash) external',
  'function isValidSignature(bytes32 hash, bytes calldata signature) external view returns (bytes4 magicValue)',
  'function initialized() view returns (bool)',
  'function owner() view returns (address)',
  'function treasury() view returns (address)',
  'event HSPReceipt(bytes32 indexed mandateHash, address indexed agent, address indexed recipient, uint256 amount, uint256 remainingBudget)',
]);

const USDC_ABI = parseAbi([
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function transferFrom(address sender, address recipient, uint256 amount) external returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
]);

// ============================================================
// HELPERS
// ============================================================
const BUDGET = 100_000_000n;   // $100 in USDC (6 decimals)
const ALLOCATION = 80_000_000n; // $80 per agent
const PAYMENT = 70_000_000n;   // $70 per payment

const deployerAccount = privateKeyToAccount(DEPLOYER_PRIVATE_KEY);
const principalAccount = privateKeyToAccount(PRINCIPAL_PRIVATE_KEY);
const agentAAccount = privateKeyToAccount(AGENT_A_PRIVATE_KEY);
const agentBAccount = privateKeyToAccount(AGENT_B_PRIVATE_KEY);

const deployerClient = createWalletClient({
  account: deployerAccount,
  chain: { id: CHAIN_ID, name: 'HSK Testnet', nativeCurrency: { name: 'HSK', symbol: 'HSK', decimals: 18 }, rpcUrls: { default: { http: [RPC_URL] } } },
  transport: http(RPC_URL),
});

const principalClient = createWalletClient({
  account: principalAccount,
  chain: deployerClient.chain,
  transport: http(RPC_URL),
});

const agentAClient = createWalletClient({
  account: agentAAccount,
  chain: deployerClient.chain,
  transport: http(RPC_URL),
});

const agentBClient = createWalletClient({
  account: agentBAccount,
  chain: deployerClient.chain,
  transport: http(RPC_URL),
});

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

// ============================================================
// STEP 1: Deploy contracts (if not already deployed)
// ============================================================
async function deployContracts() {
  console.log('\n=== Deploying Contracts ===');

  const treasuryHash = await deployerClient.deployContract({
    abi: TREASURY_ABI,
    bytecode: '0x', // Will be filled by forge artifacts
    args: [], // constructor(delegatedAccount) - set after
  });
  // Note: Use forge create for deployment, this is a placeholder
  console.log('Use forge create to deploy contracts. See deploy.sh');
}

// ============================================================
// STEP 2: Wire Treasury → DelegatedAccount
// ============================================================
async function wireContracts() {
  console.log('\n=== Wiring Treasury → DelegatedAccount ===');
  const hash = await deployerClient.writeContract({
    address: TREASURY_ADDRESS as `0x${string}`,
    abi: TREASURY_ABI,
    functionName: 'setDelegatedAccount',
    args: [DELEGATED_ACCOUNT_ADDRESS as `0x${string}`],
  });
  console.log('setDelegatedAccount tx:', hash);
}

// ============================================================
// STEP 3: EIP-7702 Authorization
// ============================================================
async function eip7702Authorize() {
  console.log('\n=== EIP-7702 Authorization ===');
  // This requires an EIP-7702 compatible wallet or direct RPC call
  // The principal's EOA signs setCode authorization to delegate to DelegatedAccount code
  console.log('Sign EIP-7702 authorization for principal to use DelegatedAccount code');
  console.log('Use: cast wallet sign-auth --private-key $PRINCIPAL_KEY $DELEGATED_ACCOUNT_ADDRESS');
  console.log('Then: cast send --auth auth.json 0x --private-key $PRINCIPAL_KEY');
}

// ============================================================
// STEP 4: Initialize DelegatedAccount at Principal
// ============================================================
async function initializeDelegatedAccount() {
  console.log('\n=== Initialize DelegatedAccount ===');
  const hash = await principalClient.writeContract({
    address: DELEGATED_ACCOUNT_ADDRESS as `0x${string}`,
    abi: DELEGATED_ACCOUNT_ABI,
    functionName: 'initialize',
    args: [TREASURY_ADDRESS as `0x${string}`, principalAccount.address],
  });
  console.log('initialize tx:', hash);

  const initialized = await deployerClient.readContract({
    address: DELEGATED_ACCOUNT_ADDRESS as `0x${string}`,
    abi: DELEGATED_ACCOUNT_ABI,
    functionName: 'initialized',
  });
  console.log('Initialized:', initialized);

  const owner = await deployerClient.readContract({
    address: DELEGATED_ACCOUNT_ADDRESS as `0x${string}`,
    abi: DELEGATED_ACCOUNT_ABI,
    functionName: 'owner',
  });
  console.log('Owner:', owner);
}

// ============================================================
// STEP 5: Register Agents + Set Budget
// ============================================================
async function registerAgents() {
  console.log('\n=== Register Agents ===');

  // Agent A
  const hashA = await deployerClient.writeContract({
    address: TREASURY_ADDRESS as `0x${string}`,
    abi: TREASURY_ABI,
    functionName: 'registerAgent',
    args: [
      agentAAccount.address,
      TESTNET_USDC as `0x${string}`,
      [RECIPIENT as `0x${string}`],
      PAYMENT,
      ALLOCATION,
      EXPIRY,
    ],
  });
  console.log('Agent A registered:', hashA);

  // Agent B
  const hashB = await deployerClient.writeContract({
    address: TREASURY_ADDRESS as `0x${string}`,
    abi: TREASURY_ABI,
    functionName: 'registerAgent',
    args: [
      agentBAccount.address,
      TESTNET_USDC as `0x${string}`,
      [RECIPIENT as `0x${string}`],
      PAYMENT,
      ALLOCATION,
      EXPIRY,
    ],
  });
  console.log('Agent B registered:', hashB);

  // Set global budget $100
  const hashBudget = await deployerClient.writeContract({
    address: TREASURY_ADDRESS as `0x${string}`,
    abi: TREASURY_ABI,
    functionName: 'setGlobalBudget',
    args: [BUDGET],
  });
  console.log('Global budget set:', hashBudget);
}

// ============================================================
// STEP 6: Fund Principal + Approve Treasury
// ============================================================
async function fundPrincipal() {
  console.log('\n=== Fund Principal ===');
  console.log('Principal needs testnet USDC from HSP faucet first');
  console.log('Then: approve Treasury to spend USDC');

  const hash = await principalClient.writeContract({
    address: TESTNET_USDC as `0x${string}`,
    abi: USDC_ABI,
    functionName: 'approve',
    args: [TREASURY_ADDRESS as `0x${string}`, BUDGET],
  });
  console.log('Approve tx:', hash);

  const allowance = await deployerClient.readContract({
    address: TESTNET_USDC as `0x${string}`,
    abi: USDC_ABI,
    functionName: 'allowance',
    args: [principalAccount.address, TREASURY_ADDRESS as `0x${string}`],
  });
  console.log('Allowance:', allowance.toString());
}

// ============================================================
// STEP 7: The Critical Test — Concurrent Spend
// ============================================================
async function runCriticalTest() {
  console.log('\n=== CRITICAL TEST: Concurrent Spend ===');
  console.log('Budget: $100 | Agent A: $70 | Agent B: $70');
  console.log('Each agent individually has $80 allowance');
  console.log('Only one $70 payment can succeed');

  // Agent A pays $70 through DelegatedAccount
  console.log('\n--- Agent A pays $70 ---');
  try {
    const hashA = await agentAClient.writeContract({
      address: DELEGATED_ACCOUNT_ADDRESS as `0x${string}`,
      abi: DELEGATED_ACCOUNT_ABI,
      functionName: 'executePayment',
      args: [
        agentAAccount.address, // agent
        1n, // nonce
        TESTNET_USDC as `0x${string}`, // token
        RECIPIENT as `0x${string}`, // recipient
        PAYMENT, // amount
        // mandateHash would be the HSP signed mandate hash
        // For now use zeros - HSP integration requires actual mandate signing
        '0x0000000000000000000000000000000000000000000000000000000000000000',
      ],
      account: principalAccount, // principal's EOA executes via EIP-7702
    });
    console.log('Agent A payment tx:', hashA);

    const remainingA = await deployerClient.readContract({
      address: TREASURY_ADDRESS as `0x${string}`,
      abi: TREASURY_ABI,
      functionName: 'remainingBudget',
    });
    console.log('Remaining budget after A:', remainingA.toString(), `($${Number(remainingA) / 1e6})`);
  } catch (e) {
    console.error('Agent A payment FAILED:', e.message);
  }

  // Agent B pays $70 through DelegatedAccount — should REVERT
  console.log('\n--- Agent B pays $70 (should be BLOCKED) ---');
  try {
    const hashB = await agentBClient.writeContract({
      address: DELEGATED_ACCOUNT_ADDRESS as `0x${string}`,
      abi: DELEGATED_ACCOUNT_ABI,
      functionName: 'executePayment',
      args: [
        agentBAccount.address, // agent
        1n, // nonce (different from A's nonce)
        TESTNET_USDC as `0x${string}`, // token
        RECIPIENT as `0x${string}`, // recipient
        PAYMENT, // amount
        '0x0000000000000000000000000000000000000000000000000000000000000000',
      ],
      account: principalAccount, // principal's EOA executes via EIP-7702
    });
    console.error('ERROR: Agent B payment should have been REVERTED but succeeded:', hashB);
  } catch (e) {
    console.log('Agent B payment correctly REVERTED:', e.message);
    const remainingB = await deployerClient.readContract({
      address: TREASURY_ADDRESS as `0x${string}`,
      abi: TREASURY_ABI,
      functionName: 'remainingBudget',
    });
    console.log('Remaining budget after B (should be unchanged):', remainingB.toString(), `($${Number(remainingB) / 1e6})`);
  }

  // Verify final state
  console.log('\n=== Final State ===');
  const finalBudget = await deployerClient.readContract({
    address: TREASURY_ADDRESS as `0x${string}`,
    abi: TREASURY_ABI,
    functionName: 'remainingBudget',
  });
  console.log('Final remaining budget:', finalBudget.toString(), `($${Number(finalBudget) / 1e6})`);
  console.log(Number(finalBudget) === 30_000_000n ? '✅ INVARIANT HELD: $30 remaining' : '❌ INVARIANT BROKEN');
}

// ============================================================
// MAIN
// ============================================================
async function main() {
  console.log('SIGNET HSP Integration Test');
  console.log('RPC:', RPC_URL);
  console.log('Chain ID:', CHAIN_ID);
  console.log('Treasury:', TREASURY_ADDRESS);
  console.log('DelegatedAccount:', DELEGATED_ACCOUNT_ADDRESS);
  console.log('USDC:', TESTNET_USDC);
  console.log('Recipient:', RECIPIENT);

  // Uncomment steps as needed:
  // await deployContracts();
  // await wireContracts();
  // await eip7702Authorize();
  // await initializeDelegatedAccount();
  // await registerAgents();
  // await fundPrincipal();
  await runCriticalTest();
}

main().catch(console.error);
