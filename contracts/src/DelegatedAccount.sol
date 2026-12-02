// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ITreasury {
    function reserveAndPay(address payer, address agent, uint256 nonce, address token, address recipient, uint256 amount) external;
    function remainingBudget() external view returns (uint256);
    function getAgent(address agent) external view returns (bool active, bool revoked, address token, uint256 maxIndividualPayment, uint256 individualAllocation, uint256 expiry);
}

contract DelegatedAccount {
    // Events
    event HSPReceipt(bytes32 indexed mandateHash, address indexed agent, address indexed recipient, uint256 amount, uint256 remainingBudget);

    // Errors
    error InvalidCaller();
    error InvalidSignature();
    error NotInitialized();
    error AlreadyInitialized();

    address public treasury;
    address public owner;
    bool public initialized;

    // EIP-7702: no constructor args. initialize() must be called after setCode
    // to bind treasury and owner at the principal's EOA storage context.
    function initialize(address _treasury, address _owner) external {
        require(!initialized, "AlreadyInitialized");
        treasury = _treasury;
        owner = _owner;
        initialized = true;
    }

    // Narrow executor: only allows payments through Treasury. No arbitrary calls.
    function executePayment(
        address agent,
        uint256 nonce,
        address token,
        address recipient,
        uint256 amount,
        bytes32 mandateHash
    ) external {
        require(initialized, "NotInitialized");

        // Verify agent is registered and active before forwarding
        (bool active, bool revoked, address agentToken, uint256 maxIndividualPayment, uint256 individualAllocation, uint256 expiry) = ITreasury(treasury).getAgent(agent);
        if (!active || revoked) revert InvalidCaller();
        if (block.timestamp > expiry) revert InvalidCaller();
        if (token != agentToken) revert InvalidCaller();
        if (amount > maxIndividualPayment) revert InvalidCaller();
        if (amount > individualAllocation) revert InvalidCaller();

        // Atomic reservation + transfer inside Treasury (single conditional write)
        // Treasury calls USDC.transferFrom(owner, recipient, amount)
        // where owner = principal's EOA (set via initialize after EIP-7702 setCode)
        // so Transfer.from = principal ✓
        ITreasury(treasury).reserveAndPay(owner, agent, nonce, token, recipient, amount);

        emit HSPReceipt(mandateHash, agent, recipient, amount, ITreasury(treasury).remainingBudget());
    }

    // ERC-1271: validate principal's signature on HSP DelegationGrant
    // When deployed via EIP-7702 on principal's EOA, owner = principal,
    // so only principal's signatures validate as isValidSignature
    function isValidSignature(bytes32 hash, bytes calldata signature) external view returns (bytes4 magicValue) {
        require(initialized, "NotInitialized");
        if (signature.length != 65) revert InvalidSignature();
        bytes32 r = bytes32(signature[:32]);
        bytes32 s = bytes32(signature[32:64]);
        uint8 v = uint8(signature[64]);
        address signer = ecrecover(hash, v, r, s);
        if (signer == owner) {
            return 0x1626ba7e;
        }
        revert InvalidSignature();
    }
}