// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Treasury} from "../src/Treasury.sol";
import {DelegatedAccount} from "../src/DelegatedAccount.sol";
import {MockUSDC} from "./MockUSDC.sol";

// SIGNET Core Invariant Tests
//
// Scenario:
//   Treasury budget: $100 (100_000_000 USDC)
//   Agent A allocation: $80, max payment: $70
//   Agent B allocation: $80, max payment: $70
//
// The shared budget prevents two individually valid $70 payments
// from collectively exceeding $100.
contract ConcurrentSpendTest {
    address public owner = address(0x1234);
    address public principal = address(0x4321); // EIP-7702 principal EOA
    address public agentA = address(0x5678);
    address public agentB = address(0x9abc);
    address public recipient = address(0xdef0);
    address public usdc;

    uint256 public constant BUDGET = 100_000_000;    // $100
    uint256 public constant ALLOCATION = 80_000_000;  // $80 per agent
    uint256 public constant PAYMENT = 70_000_000;     // $70 per payment

    Treasury public treasury;
    DelegatedAccount public delegatedAccount;
    MockUSDC public usdcToken;

    uint256 public testsPassed;
    uint256 public testsTotal;

    function reset() internal {
        usdcToken = new MockUSDC();
        usdc = address(usdcToken);

        treasury = new Treasury(address(0));
        delegatedAccount = new DelegatedAccount();

        // Initialize DelegatedAccount (simulates EIP-7702 setCode + initialize on principal's EOA)
        delegatedAccount.initialize(address(treasury), principal);

        // Wire Treasury to DelegatedAccount
        treasury.setDelegatedAccount(address(delegatedAccount));

        // Mint USDC to principal (principal holds funds, transfers from their balance)
        usdcToken.mint(principal, 1_000_000_000);
        usdcToken.approve(address(treasury), 1_000_000_000);

        address[] memory allowed = new address[](1);
        allowed[0] = recipient;

        treasury.registerAgent(agentA, usdc, allowed, PAYMENT, ALLOCATION, block.timestamp + 30 days);
        treasury.registerAgent(agentB, usdc, allowed, PAYMENT, ALLOCATION, block.timestamp + 30 days);
        treasury.setGlobalBudget(BUDGET);
    }

    function testTreasuryDeployed() public {
        reset();
        testsTotal++;
        require(address(treasury) != address(0), "Treasury not deployed");
        testsPassed++;
    }

    function testDelegatedAccountInitialized() public {
        reset();
        testsTotal++;
        require(delegatedAccount.initialized(), "DelegatedAccount not initialized");
        require(delegatedAccount.owner() == principal, "Owner should be principal");
        require(delegatedAccount.treasury() == address(treasury), "Treasury mismatch");
        testsPassed++;
    }

    // TEST 1: Agent A pays $70 -> succeeds (within individual cap and shared budget)
    function testAgentAPaysSeventy() public {
        reset();
        testsTotal++;

        // Call through DelegatedAccount (simulating EIP-7702 execution on principal's EOA)
        // msg.sender in DelegatedAccount = agentA, but USDC transferFrom uses msg.sender
        // in Treasury = principal (since delegated code runs as principal)
        delegatedAccount.executePayment(agentA, 1, usdc, recipient, PAYMENT, bytes32(0));

        uint256 remaining = treasury.remainingBudget();
        require(remaining == 30_000_000, "Remaining should be $30 after Agent A pays $70");

        testsPassed++;
    }

    // TEST 2: Agent B pays $70 after Agent A -> REVERTED (shared budget exhausted)
    function testAgentBBlockedAfterA() public {
        reset();
        testsTotal++;

        // Agent A pays first
        delegatedAccount.executePayment(agentA, 1, usdc, recipient, PAYMENT, bytes32(0));

        // Agent B tries to pay $70 - only $30 remains
        bool reverted = false;
        try delegatedAccount.executePayment(agentB, 1, usdc, recipient, PAYMENT, bytes32(0)) {} catch {
            reverted = true;
        }
        require(reverted, "Agent B's $70 should be reverted - BudgetExceeded");

        // Verify budget unchanged
        uint256 remaining = treasury.remainingBudget();
        require(remaining == 30_000_000, "Budget should still be $30 after blocked attempt");

        testsPassed++;
    }

    // TEST 3: Nonce replay protection - same nonce twice
    function testNonceReplay() public {
        reset();
        testsTotal++;

        delegatedAccount.executePayment(agentA, 1, usdc, recipient, PAYMENT, bytes32(0));

        bool reverted = false;
        try delegatedAccount.executePayment(agentA, 1, usdc, recipient, PAYMENT, bytes32(0)) {} catch {
            reverted = true;
        }
        require(reverted, "Same nonce should be rejected");

        testsPassed++;
    }

    // TEST 4: Revocation blocks agent
    function testRevocationBlocksAgent() public {
        reset();
        testsTotal++;

        treasury.revokeAgent(agentA);

        bool reverted = false;
        try delegatedAccount.executePayment(agentA, 1, usdc, recipient, PAYMENT, bytes32(0)) {} catch {
            reverted = true;
        }
        require(reverted, "Revoked agent should be rejected");

        // Agent B should still work
        delegatedAccount.executePayment(agentB, 1, usdc, recipient, PAYMENT, bytes32(0));
        uint256 remaining = treasury.remainingBudget();
        require(remaining == 30_000_000, "Agent B should still be able to pay");

        testsPassed++;
    }

    // TEST 5: Individual cap enforcement ($90 > $80 allocation)
    function testIndividualCap() public {
        reset();
        testsTotal++;

        bool reverted = false;
        try delegatedAccount.executePayment(agentA, 1, usdc, recipient, 90_000_000, bytes32(0)) {} catch {
            reverted = true;
        }
        require(reverted, "$90 should exceed $80 individual cap");

        testsPassed++;
    }

    // TEST 6: Direct Treasury call rejected (not through DelegatedAccount)
    function testDirectTreasuryCallRejected() public {
        reset();
        testsTotal++;

        bool reverted = false;
        try treasury.reserveAndPay(principal, agentA, 1, usdc, recipient, PAYMENT) {} catch {
            reverted = true;
        }
        require(reverted, "Direct Treasury call should be rejected - only DelegatedAccount can call");

        testsPassed++;
    }

    // TEST 7: Both agents independently valid but collectively exceed budget
    // This is the core SIGNET demonstration
    function testCollectiveOverspendPrevented() public {
        reset();
        testsTotal++;

        // Each agent individually has $80 allocation and $70 max payment
        // Both are "individually valid" for a $70 payment
        // But shared budget is only $100 - only one can succeed

        // Agent A pays $70 -> succeeds
        delegatedAccount.executePayment(agentA, 1, usdc, recipient, PAYMENT, bytes32(0));
        require(treasury.remainingBudget() == 30_000_000, "After A: $30 remaining");

        // Agent B tries $70 -> each individually valid ($80 allocation, $70 max)
        // But collectively would exceed $100 budget -> REVERTED
        bool bReverted = false;
        try delegatedAccount.executePayment(agentB, 2, usdc, recipient, PAYMENT, bytes32(0)) {} catch {
            bReverted = true;
        }
        require(bReverted, "Agent B's $70 must be blocked - shared budget would be exceeded");

        // Verify no second transfer occurred
        require(treasury.remainingBudget() == 30_000_000, "Budget unchanged after blocked attempt");

        testsPassed++;
    }

    function getResults() public view returns (uint256 passed, uint256 total) {
        return (testsPassed, testsTotal);
    }
}