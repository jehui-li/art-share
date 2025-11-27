const hre = require("hardhat");

/**
 * 完整的 ArtShare 交互示例脚本
 * 演示所有核心功能的使用
 */
async function main() {
  console.log("=== ArtShare 功能演示 ===\n");

  // 获取签名者
  const [owner, user1, user2, oracle] = await hre.ethers.getSigners();
  console.log("Owner:", owner.address);
  console.log("User1 (Artwork Owner):", user1.address);
  console.log("User2 (Investor):", user2.address);
  console.log("Oracle:", oracle.address);
  console.log("\n");

  // 部署合约（如果还未部署）
  console.log("1. 部署合约...");
  const ArtShareNFT = await hre.ethers.getContractFactory("ArtShareNFT");
  const artShareNFT = await ArtShareNFT.deploy();
  await artShareNFT.waitForDeployment();
  const nftAddress = await artShareNFT.getAddress();

  const ArtShareMain = await hre.ethers.getContractFactory("ArtShareMain");
  const artShareMain = await ArtShareMain.deploy(nftAddress);
  await artShareMain.waitForDeployment();
  const mainAddress = await artShareMain.getAddress();

  await artShareNFT.transferOwnership(mainAddress);
  console.log("✓ 合约部署完成");
  console.log("  ArtShareNFT:", nftAddress);
  console.log("  ArtShareMain:", mainAddress);
  console.log("\n");

  // 功能 1: 铸造艺术品
  console.log("2. 功能1: 铸造艺术品 NFT 和发行代币...");
  const ipfsHash = "QmTestHash123456789";
  const totalTokens = hre.ethers.parseEther("1000000");
  const tokenName = "Mona Lisa Share";
  const tokenSymbol = "MLS";

  const mintTx = await artShareMain.connect(user1).mintArtwork(
    ipfsHash,
    totalTokens,
    tokenName,
    tokenSymbol
  );
  await mintTx.wait();
  console.log("✓ 艺术品铸造成功");

  const artwork = await artShareMain.artworks(0);
  console.log("  艺术品ID:", artwork.artworkId.toString());
  console.log("  所有者:", artwork.owner);
  console.log("  总代币数:", hre.ethers.formatEther(artwork.totalSupply));
  console.log("  ERC-20 代币地址:", artwork.erc20Token);
  console.log("\n");

  // 获取代币合约实例
  const token = await hre.ethers.getContractAt("ArtShareToken", artwork.erc20Token);

  // 功能 2: 购买代币
  console.log("3. 功能2: 购买部分所有权代币...");
  const purchaseAmount = hre.ethers.parseEther("100000"); // 10万代币（10%）
  await token.connect(user1).approve(mainAddress, purchaseAmount);
  await artShareMain.connect(user2).purchaseTokens(0, purchaseAmount);
  console.log("✓ 代币购买成功");

  const user2Balance = await token.balanceOf(user2.address);
  console.log("  User2 代币余额:", hre.ethers.formatEther(user2Balance));
  console.log("\n");

  // 功能 3: 授权预言机
  console.log("4. 功能3: 授权预言机...");
  await artShareMain.setOracle(oracle.address, true);
  console.log("✓ 预言机授权完成");
  console.log("\n");

  // 功能 4: 报告收益
  console.log("5. 功能4: 预言机报告收益事件...");
  const revenueAmount = hre.ethers.parseEther("100"); // 100 ETH
  const reportTx = await artShareMain.connect(oracle).reportRevenue(
    0,
    revenueAmount,
    "exhibition"
  );
  await reportTx.wait();
  console.log("✓ 收益报告成功");

  const revenueEvent = await artShareMain.revenueEvents(0);
  console.log("  收益金额:", hre.ethers.formatEther(revenueEvent.amount), "ETH");
  console.log("  事件类型:", revenueEvent.eventType);
  console.log("  时间戳:", new Date(Number(revenueEvent.timestamp) * 1000).toLocaleString());
  console.log("\n");

  // 功能 5: 查看待领取收益
  console.log("6. 功能5: 查看待领取收益...");
  const pendingRevenue = await artShareMain.getPendingRevenue(0, user2.address);
  console.log("  User2 待领取收益:", hre.ethers.formatEther(pendingRevenue), "ETH");
  console.log("\n");

  // 功能 6: 领取收益（需要先发送 ETH 到合约）
  console.log("7. 功能6: 领取收益...");
  // 注意：实际环境中，收益应该通过 reportRevenue 时自动转入合约
  // 这里为了演示，我们手动发送 ETH
  const sendTx = await owner.sendTransaction({
    to: mainAddress,
    value: revenueAmount
  });
  await sendTx.wait();

  const claimTx = await artShareMain.connect(user2).claimRevenue(0);
  await claimTx.wait();
  console.log("✓ 收益领取成功");
  console.log("\n");

  // 功能 7: 创建治理提案
  console.log("8. 功能7: 创建治理提案...");
  const createProposalTx = await artShareMain.connect(user2).createProposal(
    0,
    "exhibit",
    "Exhibit artwork at the Metropolitan Museum of Art"
  );
  await createProposalTx.wait();
  console.log("✓ 提案创建成功");

  const proposal = await artShareMain.proposals(0);
  console.log("  提案ID:", proposal.proposalId.toString());
  console.log("  提案类型:", proposal.proposalType);
  console.log("  描述:", proposal.description);
  console.log("  截止时间:", new Date(Number(proposal.deadline) * 1000).toLocaleString());
  console.log("\n");

  // 功能 8: 投票
  console.log("9. 功能8: 投票...");
  const voteTx1 = await artShareMain.connect(user2).vote(0, true);
  await voteTx1.wait();
  console.log("✓ User2 投票支持");

  const voteTx2 = await artShareMain.connect(user1).vote(0, true);
  await voteTx2.wait();
  console.log("✓ User1 投票支持");

  const updatedProposal = await artShareMain.proposals(0);
  console.log("  支持票数:", hre.ethers.formatEther(updatedProposal.votesFor));
  console.log("  反对票数:", hre.ethers.formatEther(updatedProposal.votesAgainst));
  console.log("\n");

  // 功能 9: 执行提案（需要等待投票期结束）
  console.log("10. 功能9: 执行提案...");
  console.log("  加速时间到投票期结束...");
  await hre.ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
  await hre.ethers.provider.send("evm_mine");

  const executeTx = await artShareMain.connect(user1).executeProposal(0);
  await executeTx.wait();
  console.log("✓ 提案执行成功");
  console.log("\n");

  // 功能 10: 查询信息
  console.log("11. 功能10: 查询所有信息...");
  const finalArtwork = await artShareMain.artworks(0);
  console.log("  艺术品总收益:", hre.ethers.formatEther(finalArtwork.totalRevenue), "ETH");
  console.log("  艺术品状态:", finalArtwork.isActive ? "活跃" : "已停用");

  const finalProposal = await artShareMain.proposals(0);
  console.log("  提案状态:", finalProposal.executed ? "已执行" : "待执行");
  console.log("\n");

  console.log("=== 所有功能演示完成 ===");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

