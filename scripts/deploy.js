const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // Deploy ArtShareNFT
  console.log("\nDeploying ArtShareNFT...");
  const ArtShareNFT = await hre.ethers.getContractFactory("ArtShareNFT");
  const artShareNFT = await ArtShareNFT.deploy();
  await artShareNFT.waitForDeployment();
  const nftAddress = await artShareNFT.getAddress();
  console.log("ArtShareNFT deployed to:", nftAddress);

  // Deploy ArtShareMain
  console.log("\nDeploying ArtShareMain...");
  const ArtShareMain = await hre.ethers.getContractFactory("ArtShareMain");
  const artShareMain = await ArtShareMain.deploy(nftAddress);
  await artShareMain.waitForDeployment();
  const mainAddress = await artShareMain.getAddress();
  console.log("ArtShareMain deployed to:", mainAddress);

  // Transfer NFT contract ownership to ArtShareMain
  console.log("\nTransferring NFT ownership to ArtShareMain...");
  await artShareNFT.transferOwnership(mainAddress);
  console.log("Ownership transferred successfully");

  // Save deployment addresses
  console.log("\n=== Deployment Summary ===");
  console.log("ArtShareNFT:", nftAddress);
  console.log("ArtShareMain:", mainAddress);
  console.log("\nTo verify contracts, run:");
  console.log(`npx hardhat verify --network ${hre.network.name} ${nftAddress}`);
  console.log(`npx hardhat verify --network ${hre.network.name} ${mainAddress} "${nftAddress}"`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

