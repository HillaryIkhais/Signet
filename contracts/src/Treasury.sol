// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transfer(address recipient, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
}

contract Treasury {
    // Events
    event AgentRegistered(address indexed agent, address indexed token, uint256 individualAllocation, uint256 maxIndividualPayment, uint256 expiry);
    event AgentRevoked(address indexed agent);
    event GlobalBudgetSet(uint256 globalBudget);
    event PaymentExecuted(address indexed agent, address indexed recipient, uint256 amount, uint256 remainingBudget);
    event PaymentRejected(address indexed agent, address indexed recipient, uint256 amount, string reason);

    // Errors
    error AgentNotRegistered();
    error AgentRevokedError();
    error GrantExpired();
    error NonceAlreadyUsed();
    error MandateStale();
    error AmountExceedsIndividual();
    error RecipientNotAllowed();
    error TokenNotAllowed();
    error BudgetExceeded();
    error NotOwner();
    error AlreadyRegistered();
    error NotRegistered();
    error TransferFailed();
    error OnlyDelegatedAccount();

    struct Agent {
        bool active;
        bool revoked;
        address token;
        address[] allowedRecipients;
        uint256 maxIndividualPayment;
        uint256 individualAllocation;
        uint256 expiry;
        mapping(uint256 => bool) usedNonces;
    }

    mapping(address => Agent) agents;
    address _owner;
    address _delegatedAccount;
    uint256 public globalBudget;
    uint256 public spent;
    uint256 public reserved;

    modifier onlyOwner() {
        if (msg.sender != _owner) revert NotOwner();
        _;
    }

    modifier onlyDelegated() {
        if (msg.sender != _delegatedAccount) revert OnlyDelegatedAccount();
        _;
    }

    constructor(address delegatedAccount) {
        _owner = msg.sender;
        _delegatedAccount = delegatedAccount;
    }

    function setDelegatedAccount(address account) external onlyOwner {
        _delegatedAccount = account;
    }

    function registerAgent(
        address agent,
        address token,
        address[] calldata allowedRecipients,
        uint256 maxIndividualPayment,
        uint256 individualAllocation,
        uint256 expiry
    ) external onlyOwner {
        require(!agents[agent].active, "AlreadyRegistered");
        agents[agent].active = true;
        agents[agent].revoked = false;
        agents[agent].token = token;
        agents[agent].allowedRecipients = allowedRecipients;
        agents[agent].maxIndividualPayment = maxIndividualPayment;
        agents[agent].individualAllocation = individualAllocation;
        agents[agent].expiry = expiry;
        emit AgentRegistered(agent, token, individualAllocation, maxIndividualPayment, expiry);
    }

    function revokeAgent(address agent) external onlyOwner {
        require(agents[agent].active, "NotRegistered");
        agents[agent].revoked = true;
        emit AgentRevoked(agent);
    }

    function setGlobalBudget(uint256 amount) external onlyOwner {
        globalBudget = amount;
        emit GlobalBudgetSet(amount);
    }

    function deposit(address token, uint256 amount) external onlyOwner {
        require(IERC20(token).transferFrom(msg.sender, address(this), amount), "TransferFailed");
    }

    function reserveAndPay(
        address payer,
        address agent,
        uint256 nonce,
        address token,
        address recipient,
        uint256 amount
    ) external onlyDelegated {
        Agent storage a = agents[agent];

        if (!a.active) {
            emit PaymentRejected(agent, recipient, amount, "AGENT_NOT_REGISTERED");
            revert AgentNotRegistered();
        }
        if (a.revoked) {
            emit PaymentRejected(agent, recipient, amount, "AGENT_REVOKED");
            revert AgentRevokedError();
        }
        if (block.timestamp > a.expiry) {
            emit PaymentRejected(agent, recipient, amount, "GRANT_EXPIRED");
            revert GrantExpired();
        }
        if (a.usedNonces[nonce]) {
            emit PaymentRejected(agent, recipient, amount, "NONCE_ALREADY_USED");
            revert NonceAlreadyUsed();
        }
        if (token != a.token) {
            emit PaymentRejected(agent, recipient, amount, "TOKEN_NOT_ALLOWED");
            revert TokenNotAllowed();
        }

        bool recipientAllowed = false;
        for (uint256 i = 0; i < a.allowedRecipients.length; i++) {
            if (a.allowedRecipients[i] == recipient) {
                recipientAllowed = true;
                break;
            }
        }
        if (!recipientAllowed) {
            emit PaymentRejected(agent, recipient, amount, "RECIPIENT_NOT_ALLOWED");
            revert RecipientNotAllowed();
        }
        if (amount > a.maxIndividualPayment) {
            emit PaymentRejected(agent, recipient, amount, "AMOUNT_EXCEEDS_INDIVIDUAL");
            revert AmountExceedsIndividual();
        }
        if (amount > a.individualAllocation) {
            emit PaymentRejected(agent, recipient, amount, "AMOUNT_EXCEEDS_INDIVIDUAL");
            revert AmountExceedsIndividual();
        }

        // ATOMIC: single conditional write. EVM serializes concurrent calls.
        if (spent + reserved + amount > globalBudget) {
            emit PaymentRejected(agent, recipient, amount, "BUDGET_EXCEEDED");
            revert BudgetExceeded();
        }

        a.usedNonces[nonce] = true;
        reserved += amount;

        // Transfer.from = payer (principal's EOA in EIP-7702 context)
        require(IERC20(token).transferFrom(payer, recipient, amount), "TransferFailed");

        reserved -= amount;
        spent += amount;

        emit PaymentExecuted(agent, recipient, amount, globalBudget - spent - reserved);
    }

    function remainingBudget() public view returns (uint256) {
        return globalBudget - spent - reserved;
    }

    function getAgent(address agent) public view returns (
        bool active,
        bool revoked,
        address token,
        uint256 maxIndividualPayment,
        uint256 individualAllocation,
        uint256 expiry
    ) {
        Agent storage a = agents[agent];
        return (a.active, a.revoked, a.token, a.maxIndividualPayment, a.individualAllocation, a.expiry);
    }

    function delegatedAccount() public view returns (address) {
        return _delegatedAccount;
    }
}