const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ArtShare", function () {
  let artShareNFT;
  let artShareMain;
  let owner;
  let user1;
  let user2;
  let oracle;

  beforeEach(async function () {
    [owner, user1, user2, oracle] = await ethers.getSigners();

    // Deploy ArtShareNFT
    const ArtShareNFT = await ethers.getContractFactory("ArtShareNFT");
    artShareNFT = await ArtShareNFT.deploy();
    await artShareNFT.waitForDeployment();

    // Deploy ArtShareMain
    const ArtShareMain = await ethers.getContractFactory("ArtShareMain");
    artShareMain = await ArtShareMain.deploy(await artShareNFT.getAddress());
    await artShareMain.waitForDeployment();

    // Transfer NFT contract ownership to ArtShareMain
    await artShareNFT.transferOwnership(await artShareMain.getAddress());
  });

  describe("Artwork Minting", function () {
    it("Should mint an artwork NFT and create fractional tokens", async function () {
      const ipfsHash = "QmTestHash123";
      const totalTokens = ethers.parseEther("1000000"); // 1 million tokens
      const tokenName = "ArtShare Token #1";
      const tokenSymbol = "ART1";

      await expect(
        artShareMain.connect(user1).mintArtwork(ipfsHash, totalTokens, tokenName, tokenSymbol)
      )
        .to.emit(artShareMain, "ArtworkMinted")
        .withArgs(0, user1.address, await artShareNFT.getAddress(), ethers.ZeroAddress, ipfsHash);

      const artwork = await artShareMain.artworks(0);
      expect(artwork.artworkId).to.equal(0);
      expect(artwork.owner).to.equal(user1.address);
      expect(artwork.isActive).to.be.true;
    });

    it("Should allocate tokens correctly (60% sale, 30% retained, 10% platform)", async function () {
      const totalTokens = ethers.parseEther("1000000");
      await artShareMain.connect(user1).mintArtwork(
        "QmTestHash",
        totalTokens,
        "Test Art",
        "TEST"
      );

      const artwork = await artShareMain.artworks(0);
      const token = await ethers.getContractAt("ArtShareToken", artwork.erc20Token);

      // Check owner's balance (60% + 30% = 90%)
      const ownerBalance = await token.balanceOf(user1.address);
      expect(ownerBalance).to.equal(ethers.parseEther("900000"));

      // Check platform balance (10%)
      const platformBalance = await token.balanceOf(owner.address);
      expect(platformBalance).to.equal(ethers.parseEther("100000"));
    });
  });

  describe("Revenue Distribution", function () {
    beforeEach(async function () {
      const totalTokens = ethers.parseEther("1000000");
      await artShareMain.connect(user1).mintArtwork(
        "QmTestHash",
        totalTokens,
        "Test Art",
        "TEST"
      );
      await artShareMain.setOracle(oracle.address, true);
    });

    it("Should allow oracle to report revenue", async function () {
      await expect(
        artShareMain.connect(oracle).reportRevenue(0, ethers.parseEther("10"), "exhibition")
      )
        .to.emit(artShareMain, "RevenueReported")
        .withArgs(0, 0, ethers.parseEther("10"), "exhibition");

      const artwork = await artShareMain.artworks(0);
      expect(artwork.totalRevenue).to.equal(ethers.parseEther("10"));
    });

    it("Should prevent non-oracle from reporting revenue", async function () {
      await expect(
        artShareMain.connect(user1).reportRevenue(0, ethers.parseEther("10"), "exhibition")
      ).to.be.revertedWith("Not authorized oracle");
    });

    it("Should allow users to claim revenue", async function () {
      // User2 purchases some tokens
      const artwork = await artShareMain.artworks(0);
      const token = await ethers.getContractAt("ArtShareToken", artwork.erc20Token);
      const purchaseAmount = ethers.parseEther("100000"); // 10% of total

      // Owner approves and transfers tokens to user2
      await token.connect(user1).transfer(user2.address, purchaseAmount);

      // Oracle reports revenue
      const revenueAmount = ethers.parseEther("100");
      await artShareMain.connect(oracle).reportRevenue(0, revenueAmount, "exhibition");

      // User2 should be able to claim 10% of revenue
      const claimableAmount = await artShareMain.getPendingRevenue(0, user2.address);
      expect(claimableAmount).to.be.closeTo(ethers.parseEther("10"), ethers.parseEther("0.01"));

      // Claim revenue
      await expect(artShareMain.connect(user2).claimRevenue(0))
        .to.emit(artShareMain, "RevenueClaimed")
        .withArgs(user2.address, 0, claimableAmount);
    });
  });

  describe("Governance", function () {
    beforeEach(async function () {
      const totalTokens = ethers.parseEther("1000000");
      await artShareMain.connect(user1).mintArtwork(
        "QmTestHash",
        totalTokens,
        "Test Art",
        "TEST"
      );

      // Transfer some tokens to user2 for voting
      const artwork = await artShareMain.artworks(0);
      const token = await ethers.getContractAt("ArtShareToken", artwork.erc20Token);
      await token.connect(user1).transfer(user2.address, ethers.parseEther("200000"));
    });

    it("Should allow token holders to create proposals", async function () {
      await expect(
        artShareMain.connect(user2).createProposal(0, "exhibit", "Exhibit artwork at gallery")
      )
        .to.emit(artShareMain, "ProposalCreated")
        .withArgs(0, 0, "exhibit");

      const proposal = await artShareMain.proposals(0);
      expect(proposal.artworkId).to.equal(0);
      expect(proposal.proposalType).to.equal("exhibit");
    });

    it("Should allow token holders to vote on proposals", async function () {
      await artShareMain.connect(user2).createProposal(0, "exhibit", "Test proposal");

      await expect(artShareMain.connect(user2).vote(0, true))
        .to.emit(artShareMain, "VoteCast")
        .withArgs(0, user2.address, true, ethers.parseEther("200000"));

      const proposal = await artShareMain.proposals(0);
      expect(proposal.votesFor).to.equal(ethers.parseEther("200000"));
    });

    it("Should prevent double voting", async function () {
      await artShareMain.connect(user2).createProposal(0, "exhibit", "Test proposal");
      await artShareMain.connect(user2).vote(0, true);

      await expect(artShareMain.connect(user2).vote(0, false))
        .to.be.revertedWith("Already voted");
    });

    it("Should allow executing passed proposals after deadline", async function () {
      await artShareMain.connect(user2).createProposal(0, "exhibit", "Test proposal");
      await artShareMain.connect(user2).vote(0, true);
      await artShareMain.connect(user1).vote(0, true);

      // Fast forward time
      await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
      await ethers.provider.send("evm_mine");

      await expect(artShareMain.connect(user1).executeProposal(0))
        .to.emit(artShareMain, "ProposalExecuted")
        .withArgs(0, 0);
    });
  });

  describe("Token Operations", function () {
    it("Should allow purchasing tokens", async function () {
      const totalTokens = ethers.parseEther("1000000");
      await artShareMain.connect(user1).mintArtwork(
        "QmTestHash",
        totalTokens,
        "Test Art",
        "TEST"
      );

      const artwork = await artShareMain.artworks(0);
      const token = await ethers.getContractAt("ArtShareToken", artwork.erc20Token);
      const purchaseAmount = ethers.parseEther("10000");

      // Owner approves main contract
      await token.connect(user1).approve(await artShareMain.getAddress(), purchaseAmount);

      // User2 purchases tokens
      await artShareMain.connect(user2).purchaseTokens(0, purchaseAmount);

      const user2Balance = await token.balanceOf(user2.address);
      expect(user2Balance).to.equal(purchaseAmount);
    });
  });
});

