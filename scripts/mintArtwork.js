const hre = require("hardhat");

/**
 * 铸造艺术品示例脚本
 * 使用方法: npx hardhat run scripts/mintArtwork.js --network localhost
 */
async function main() {
  // 从环境变量或配置中获取合约地址
  const MAIN_CONTRACT_ADDRESS = process.env.MAIN_CONTRACT || "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

  console.log("连接到 ArtShareMain 合约:", MAIN_CONTRACT_ADDRESS);

  const [deployer, artworkOwner] = await hre.ethers.getSigners();
  console.log("使用账户:", artworkOwner.address);

  const ArtShareMain = await hre.ethers.getContractFactory("ArtShareMain");
  const artShareMain = ArtShareMain.attach(MAIN_CONTRACT_ADDRESS);

  // 艺术品信息
  const ipfsHash = "QmYourIPFSHashHere"; // 替换为实际的 IPFS hash
  const totalTokens = hre.ethers.parseEther("1000000"); // 100万代币
  const tokenName = "Van Gogh Starry Night Share";
  const tokenSymbol = "VGSN";

  console.log("\n铸造艺术品...");
  console.log("IPFS Hash:", ipfsHash);
  console.log("总代币数:", hre.ethers.formatEther(totalTokens));
  console.log("代币名称:", tokenName);
  console.log("代币符号:", tokenSymbol);

  const tx = await artShareMain.connect(artworkOwner).mintArtwork(
    ipfsHash,
    totalTokens,
    tokenName,
    tokenSymbol
  );

  console.log("交易已发送，等待确认...");
  const receipt = await tx.wait();
  console.log("✓ 交易确认，区块号:", receipt.blockNumber);

  // 获取新创建的艺术品ID（从事件中获取，或使用 artworkCounter - 1）
  const artworkId = await artShareMain.artworkCounter() - 1n;
  const artwork = await artShareMain.artworks(artworkId);

  console.log("\n=== 艺术品信息 ===");
  console.log("艺术品ID:", artwork.artworkId.toString());
  console.log("NFT 合约地址:", artwork.nftContract);
  console.log("NFT Token ID:", artwork.nftTokenId.toString());
  console.log("ERC-20 代币地址:", artwork.erc20Token);
  console.log("总供应量:", hre.ethers.formatEther(artwork.totalSupply));
  console.log("所有者:", artwork.owner);
  console.log("状态:", artwork.isActive ? "活跃" : "已停用");

  // 获取代币合约实例，查看分配情况
  const token = await hre.ethers.getContractAt("ArtShareToken", artwork.erc20Token);
  const ownerBalance = await token.balanceOf(artworkOwner.address);
  const platformBalance = await token.balanceOf(await artShareMain.owner());

  console.log("\n=== 代币分配 ===");
  console.log("所有者余额 (60% + 30%):", hre.ethers.formatEther(ownerBalance));
  console.log("平台余额 (10%):", hre.ethers.formatEther(platformBalance));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

