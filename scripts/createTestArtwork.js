const hre = require("hardhat");

/**
 * 创建测试艺术品（使用已部署的合约）
 * 使用方法: npx hardhat run scripts/createTestArtwork.js --network localhost
 */
async function main() {
  // 从环境变量或使用默认地址（前端配置的地址）
  const MAIN_CONTRACT_ADDRESS = process.env.MAIN_CONTRACT || "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853";

  console.log("连接到 ArtShareMain 合约:", MAIN_CONTRACT_ADDRESS);

  const [deployer, artworkOwner] = await hre.ethers.getSigners();
  console.log("使用账户:", artworkOwner.address);

  const ArtShareMain = await hre.ethers.getContractFactory("ArtShareMain");
  const artShareMain = ArtShareMain.attach(MAIN_CONTRACT_ADDRESS);

  // 检查合约是否有效
  try {
    const counter = await artShareMain.artworkCounter();
    console.log("当前艺术品数量:", counter.toString());
  } catch (error) {
    console.error("❌ 无法连接到合约，请检查合约地址是否正确");
    console.error("错误:", error.message);
    process.exit(1);
  }

  // 艺术品信息
  const ipfsHash = "QmTestHash123456789";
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

  // 获取新创建的艺术品ID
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
  console.log("\n✅ 艺术品创建成功！");
  console.log("现在可以在前端查看艺术品了。");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

