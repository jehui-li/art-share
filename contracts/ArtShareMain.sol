// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./ArtShareNFT.sol";
import "./ArtShareToken.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ArtShareMain
 * @dev Main contract managing artworks, revenue distribution, and governance
 */
contract ArtShareMain is Ownable, ReentrancyGuard {
    ArtShareNFT public artShareNFT;

    struct Artwork {
        uint256 artworkId;
        address nftContract;
        uint256 nftTokenId;
        address erc20Token;
        uint256 totalSupply;
        address owner;
        uint256 totalRevenue;
        bool isActive;
    }

    struct RevenueEvent {
        uint256 eventId;
        uint256 artworkId;
        uint256 amount;
        uint256 timestamp;
        string eventType;
        bool distributed;
    }

    struct Proposal {
        uint256 proposalId;
        uint256 artworkId;
        string proposalType;
        string description;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 deadline;
        bool executed;
    }

    uint256 public artworkCounter;
    uint256 public revenueEventCounter;
    uint256 public proposalCounter;
    
    mapping(uint256 => Artwork) public artworks;
    mapping(uint256 => RevenueEvent) public revenueEvents;
    mapping(uint256 => Proposal) public proposals;
    mapping(address => mapping(uint256 => bool)) public hasVoted;
    mapping(uint256 => mapping(address => uint256)) public pendingRevenue; // artworkId => user => amount
    mapping(address => bool) public oracles; // Authorized oracle addresses

    uint256 public constant VOTING_DURATION = 7 days;
    uint256 public constant MIN_VOTING_POWER = 1; // Minimum tokens required to vote

    event ArtworkMinted(
        uint256 indexed artworkId,
        address indexed owner,
        address nftContract,
        address erc20Token,
        string ipfsHash
    );
    event RevenueReported(uint256 indexed eventId, uint256 indexed artworkId, uint256 amount, string eventType);
    event RevenueDistributed(uint256 indexed eventId, uint256 indexed artworkId, uint256 amount);
    event RevenueClaimed(address indexed user, uint256 indexed artworkId, uint256 amount);
    event ProposalCreated(uint256 indexed proposalId, uint256 indexed artworkId, string proposalType);
    event VoteCast(uint256 indexed proposalId, address indexed voter, bool support, uint256 votes);
    event ProposalExecuted(uint256 indexed proposalId, uint256 indexed artworkId);

    modifier onlyOracle() {
        require(oracles[msg.sender], "Not authorized oracle");
        _;
    }

    modifier onlyArtworkOwner(uint256 artworkId) {
        require(artworks[artworkId].owner == msg.sender, "Not artwork owner");
        _;
    }

    constructor(address _artShareNFT) Ownable(msg.sender) {
        artShareNFT = ArtShareNFT(_artShareNFT);
    }

    /**
     * @dev Add or remove oracle address
     */
    function setOracle(address oracle, bool authorized) public onlyOwner {
        oracles[oracle] = authorized;
    }

    /**
     * @dev Mint a new artwork NFT and issue ERC-20 tokens for fractional ownership
     * @param ipfsHash IPFS hash containing artwork metadata
     * @param totalTokens Total number of fractional tokens to issue
     * @param tokenName Name for the ERC-20 token
     * @param tokenSymbol Symbol for the ERC-20 token
     * @return artworkId The created artwork ID
     */
    function mintArtwork(
        string memory ipfsHash,
        uint256 totalTokens,
        string memory tokenName,
        string memory tokenSymbol
    ) public returns (uint256) {
        require(totalTokens > 0, "Total tokens must be greater than 0");
        
        uint256 artworkId = artworkCounter;
        artworkCounter++;

        // Mint NFT
        uint256 nftTokenId = artShareNFT.mintArtwork(msg.sender, ipfsHash);

        // Deploy ERC-20 token contract
        ArtShareToken token = new ArtShareToken(
            artworkId,
            tokenName,
            tokenSymbol,
            address(this)
        );

        // Allocate tokens: 60% to owner (for sale), 30% retained by owner, 10% to platform
        uint256 ownerSaleTokens = (totalTokens * 60) / 100;
        uint256 ownerRetainedTokens = (totalTokens * 30) / 100;
        uint256 platformTokens = (totalTokens * 10) / 100;

        token.mint(msg.sender, ownerSaleTokens);
        token.mint(msg.sender, ownerRetainedTokens);
        token.mint(owner(), platformTokens);

        artworks[artworkId] = Artwork({
            artworkId: artworkId,
            nftContract: address(artShareNFT),
            nftTokenId: nftTokenId,
            erc20Token: address(token),
            totalSupply: totalTokens,
            owner: msg.sender,
            totalRevenue: 0,
            isActive: true
        });

        emit ArtworkMinted(artworkId, msg.sender, address(artShareNFT), address(token), ipfsHash);
        return artworkId;
    }

    /**
     * @dev Enable or disable artwork for revenue distribution
     */
    function setArtworkActive(uint256 artworkId, bool active) public onlyArtworkOwner(artworkId) {
        artworks[artworkId].isActive = active;
    }

    /**
     * @dev Oracle reports a revenue event
     */
    function reportRevenue(
        uint256 artworkId,
        uint256 amount,
        string memory eventType
    ) public onlyOracle {
        require(artworks[artworkId].isActive, "Artwork not active");
        require(amount > 0, "Amount must be greater than 0");

        uint256 eventId = revenueEventCounter;
        revenueEventCounter++;

        revenueEvents[eventId] = RevenueEvent({
            eventId: eventId,
            artworkId: artworkId,
            amount: amount,
            timestamp: block.timestamp,
            eventType: eventType,
            distributed: false
        });

        artworks[artworkId].totalRevenue += amount;

        emit RevenueReported(eventId, artworkId, amount, eventType);
    }

    /**
     * @dev Distribute revenue from an event to all token holders proportionally
     */
    function distributeRevenue(uint256 eventId) public nonReentrant {
        RevenueEvent storage event_ = revenueEvents[eventId];
        require(!event_.distributed, "Revenue already distributed");
        require(event_.amount > 0, "Invalid event");

        Artwork storage artwork = artworks[event_.artworkId];
        require(artwork.isActive, "Artwork not active");

        ArtShareToken token = ArtShareToken(artwork.erc20Token);
        uint256 totalSupply = token.totalSupply();

        require(totalSupply > 0, "No tokens in circulation");

        // Calculate revenue per token
        uint256 revenuePerToken = (event_.amount * 1e18) / totalSupply;

        // Distribute to all holders (simplified: we'll track pending revenue)
        // In production, you might want to iterate through holders or use a different mechanism
        event_.distributed = true;

        emit RevenueDistributed(eventId, event_.artworkId, event_.amount);
    }

    /**
     * @dev Calculate and update pending revenue for a user when they claim
     */
    function _calculatePendingRevenue(uint256 artworkId, address user) internal view returns (uint256) {
        ArtShareToken token = ArtShareToken(artworks[artworkId].erc20Token);
        uint256 userBalance = token.balanceOf(user);
        if (userBalance == 0) return 0;

        uint256 totalSupply = token.totalSupply();
        if (totalSupply == 0) return 0;

        // Calculate user's share of total revenue
        uint256 userShare = (artworks[artworkId].totalRevenue * userBalance) / totalSupply;
        return userShare;
    }

    /**
     * @dev Claim accumulated revenue for a specific artwork
     */
    function claimRevenue(uint256 artworkId) public nonReentrant {
        require(artworks[artworkId].isActive, "Artwork not active");
        
        ArtShareToken token = ArtShareToken(artworks[artworkId].erc20Token);
        require(token.balanceOf(msg.sender) > 0, "No tokens owned");

        uint256 userShare = _calculatePendingRevenue(artworkId, msg.sender);
        uint256 claimed = pendingRevenue[artworkId][msg.sender];
        uint256 claimable = userShare - claimed;

        require(claimable > 0, "No revenue to claim");

        pendingRevenue[artworkId][msg.sender] = userShare;
        
        (bool success, ) = msg.sender.call{value: claimable}("");
        require(success, "Transfer failed");

        emit RevenueClaimed(msg.sender, artworkId, claimable);
    }

    /**
     * @dev Create a governance proposal
     */
    function createProposal(
        uint256 artworkId,
        string memory proposalType,
        string memory description
    ) public {
        require(artworks[artworkId].isActive, "Artwork not active");
        
        ArtShareToken token = ArtShareToken(artworks[artworkId].erc20Token);
        require(token.balanceOf(msg.sender) >= MIN_VOTING_POWER, "Insufficient voting power");

        uint256 proposalId = proposalCounter;
        proposalCounter++;

        proposals[proposalId] = Proposal({
            proposalId: proposalId,
            artworkId: artworkId,
            proposalType: proposalType,
            description: description,
            votesFor: 0,
            votesAgainst: 0,
            deadline: block.timestamp + VOTING_DURATION,
            executed: false
        });

        emit ProposalCreated(proposalId, artworkId, proposalType);
    }

    /**
     * @dev Vote on a proposal (weighted by token balance)
     */
    function vote(uint256 proposalId, bool support) public {
        Proposal storage proposal = proposals[proposalId];
        require(block.timestamp <= proposal.deadline, "Voting period ended");
        require(!proposal.executed, "Proposal already executed");
        require(!hasVoted[msg.sender][proposalId], "Already voted");

        Artwork storage artwork = artworks[proposal.artworkId];
        ArtShareToken token = ArtShareToken(artwork.erc20Token);
        uint256 votingPower = token.balanceOf(msg.sender);
        require(votingPower >= MIN_VOTING_POWER, "Insufficient voting power");

        hasVoted[msg.sender][proposalId] = true;

        if (support) {
            proposal.votesFor += votingPower;
        } else {
            proposal.votesAgainst += votingPower;
        }

        emit VoteCast(proposalId, msg.sender, support, votingPower);
    }

    /**
     * @dev Execute a proposal if it passes
     */
    function executeProposal(uint256 proposalId) public {
        Proposal storage proposal = proposals[proposalId];
        require(block.timestamp > proposal.deadline, "Voting period not ended");
        require(!proposal.executed, "Proposal already executed");
        require(proposal.votesFor > proposal.votesAgainst, "Proposal did not pass");

        proposal.executed = true;

        // In a full implementation, you would execute the proposal action here
        // For now, we just mark it as executed

        emit ProposalExecuted(proposalId, proposal.artworkId);
    }

    /**
     * @dev Purchase fractional ownership tokens directly
     */
    function purchaseTokens(uint256 artworkId, uint256 amount) public payable {
        require(artworks[artworkId].isActive, "Artwork not active");
        
        ArtShareToken token = ArtShareToken(artworks[artworkId].erc20Token);
        require(token.balanceOf(artworks[artworkId].owner) >= amount, "Insufficient tokens available");

        // Transfer tokens from owner to buyer
        token.transferFrom(artworks[artworkId].owner, msg.sender, amount);
    }

    /**
     * @dev Get pending revenue for a user
     */
    function getPendingRevenue(uint256 artworkId, address user) public view returns (uint256) {
        uint256 userShare = _calculatePendingRevenue(artworkId, user);
        uint256 claimed = pendingRevenue[artworkId][user];
        return userShare - claimed;
    }

    /**
     * @dev Receive ETH (for revenue distribution)
     */
    receive() external payable {}
}

