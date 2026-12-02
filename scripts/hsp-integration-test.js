#!/usr/bin/env node
// SIGNET HSP Integration Test — HSK Chain Testnet
// Run with: node scripts/hsp-integration-test.js
// Requires: viem, your funded EOA private keys in .env

import { createWalletClient, http, parseAbi, encodeFunctionData, hexToBytes, toHex } from 'viem';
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
const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS;
const DELEGATED_ACCOUNT_ADDRESS = process.env.DELEGATED_ACCOUNT_ADDRESS;
const TESTNET_USDC = process.env.TESTNET_USDC;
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
  chain: { id: CHAIN_ID, name: 'HSK Testnet', nativeCurrency: { name: 'HSK', symbol: 'HSK', decimals: 18 }, rpcUrls: { default: { http: [RPC_URL] } } },
  transport: http(RPC_URL),
});

const agentAClient = createWalletClient({
  account: agentAAccount,
  chain: { id: CHAIN_ID, name: 'HSK Testnet', nativeCurrency: { name: 'HSK', symbol: 'HSK', decimals: 18 }, rpcUrls: { default: { http: [RPC_URL] } } },
  transport: http(RPC_URL),
});

const agentBClient = createWalletClient({
  account: agentBAccount,
  chain: { id: CHAIN_ID, name: 'HSK Testnet', nativeCurrency: { name: 'HSK', symbol: 'HSK', decimals: 18 }, rpcUrls: { default: { http: [RPC_URL] } } },
  transport: http(RPC_URL),
);

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

// ============================================================
// HSP MANDATE SIGNING
// ============================================================
function createDelegationGrant(principal, agent, permissionRef, maxIndividualPayment, individualAllocation, allowedTokens, allowedRecipients, startTime, endTime) {
  const grantRef = toHex(hexToBytes(
    principal.slice(2) +
    agent.slice(2) +
    permissionRef.slice(2) +
    startTime.toString(16).padStart(16, '0') +
    endTime.toString(16).padStart(16, '0')
  ));
  return { grantRef, principal, agent, onchainPermissionRef: permissionRef,
    capabilityLimits: { maxIndividualPayment, individualAllocation, allowedTokens, allowedRecipients },
    validityWindow: { start: startTime, end: endTime } };
}

function createPaymentMandate(grantRef, payer, recipient, amount, token, nonce) {
  return { grantRef, payer, recipient, amount, token, nonce, timestamp: BigInt(Math.floor(Date.now() / 1000)) };
}

function hashPaymentMandate(mandate) {
  const encoded = [
    mandate.grantRef.slice(2),
    mandate.payer.slice(2),
    mandate.recipient.slice(2),
    mandate.amount.toString(16).padStart(64, '0'),
    mandate.token.slice(2),
    mandate.nonce.toString(16).padStart(64, '0'),
    mandate.timestamp.toString(16).padStart(64, '0'),
  ].join('');
  return toHex(hexToBytes(encoded));
}

async function signMandate(client, mandate) {
  const hash = hashPaymentMandate(mandate);
  const signature = await client.signMessage({ message: { raw: hexToBytes(hash) } });
  return { hash, signature };
}

// ============================================================
// MAIN TEST
// ============================================================
async function runCriticalTest() {
  console.log('\n=== CRITICAL TEST: Concurrent Spend ===');
  console.log('Budget: $100 | Agent A: $70 | Agent B: $70');
  console.log('Each agent individually has $80 allowance');
  console.log('Only one $70 payment can succeed');

  // Create mandates
  const grantRef = '0x' + TREASURY_ADDRESS.slice(2) + agentAAccount.address.slice(2) + '0000000000000000';
  const mandateA = createPaymentMandate(grantRef, DELEGATED_ACCOUNT_ADDRESS, RECIPIENT, PAYMENT, TESTNET_USDC, 1n);
  const mandateB = createPaymentMandate(grantRef, DELEGATED_ACCOUNT_ADDRESS, RECIPIENT, PAYMENT, TESTNET_USDC, 2n);

  // Sign mandates (agent signs mandate)
  const signedA = await signMandate(agentAClient, mandateA);
  const signedB = await signMandate(agentBClient, mandateB);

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
        signedA.hash as `0x${string}`, // mandate hash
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
    return false;
  }

  // Agent B pays $70 through DelegatedAccount — should REVERT
  console.log('\n--- Agent B pays $70 (should be BLOCKED) ---');
  let agentBBlocked = false;
  try {
    const hashB = await agentBClient.writeContract({
      address: DELEGATED_ACCOUNT_ADDRESS as `0x${string}`,
      abi: DELEGATED_ACCOUNT_ABI,
      functionName: 'executePayment',
      args: [
        agentBAccount.address, // agent
        2n, // nonce
        TESTNET_USDC as `0x${string}`, // token
        RECIPIENT as `0x${string}`, // recipient
        PAYMENT, // amount
        signedB.hash as `0x${string}`, // mandate hash
      ],
      account: principalAccount, // principal's EOA executes via EIP-7702
    });
    console.error('ERROR: Agent B payment should have been REVERTED but succeeded:', hashB);
    return false;
  } catch (e) {
    const msg = e.message || String(e);
    if (msg.includes('BudgetExceeded') || msg.includes('BUDGET_EXCEEDED')) {
      console.log('Agent B payment correctly REVERTED (BudgetExceeded)');
      agentBBlocked = true;
    } else {
      console.error('Agent B reverted for wrong reason:', msg);
      return false;
    }
  }

  // Verify final state
  console.log('\n=== Final State ===');
  const finalBudget = await deployerClient.readContract({
    address: TREASURY_ADDRESS as `0x${string}`,
    abi: TREASURY_ABI,
    functionName: 'remainingBudget',
  });
  console.log('Final remaining budget:', finalBudget.toString(), `($${Number(finalBudget) / 1e6})`);

  const budgetCorrect = finalBudget === 30_000_000n;
  console.log(budgetCorrect ? '✅ INVARIANT HELD: $30 remaining' : '❌ INVARIANT BROKEN');

  // Verify HSP Receipt event was emitted for Agent A
  // (In production, you'd query the event logs from the tx receipt)
  console.log('\n=== Summary ===');
  console.log('Agent A $70:     SUCCESS');
  console.log('Agent B $70:     ' + (agentBBlocked ? 'BLOCKED (BudgetExceeded)' : 'FAILED - should be blocked'));
  console.log('Remaining $30:   ' + (budgetCorrect ? 'CORRECT' : 'WRONG'));
  console.log('\n' + (agentBBlocked && budgetCorrect ? '✅ ALL TESTS PASSED' : '❌ TESTS FAILED'));

  return agentBBlocked && budgetCorrect;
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

  const passed = await runCriticalTest();
  process.exit(passed ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });