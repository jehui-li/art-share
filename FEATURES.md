# ArtShare 功能说明与运行指南

## 📋 功能列表

### 1. 艺术品管理功能
- ✅ 铸造艺术品 NFT
- ✅ 发行部分所有权代币
- ✅ 启用/禁用艺术品

### 2. 收益分配功能
- ✅ 预言机报告收益事件
- ✅ 自动收益分配
- ✅ 用户领取收益

### 3. 治理功能
- ✅ 创建治理提案
- ✅ 投票（按代币余额加权）
- ✅ 执行通过的提案

### 4. 代币操作功能
- ✅ 购买部分所有权代币
- ✅ 查看待领取收益
- ✅ 查询艺术品信息

---

## 🚀 如何运行

### 前置准备

1. **安装依赖**
```bash
npm install
```

2. **编译合约**
```bash
npm run compile
```

3. **启动本地测试网络**（在一个终端窗口）
```bash
npm run node
```

4. **部署合约**（在另一个终端窗口）
```bash
npm run deploy:local
```

部署成功后，你会看到合约地址，类似：
```
ArtShareNFT deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
ArtShareMain deployed to: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

---

## 📖 功能详细说明与使用方法

### 功能 1: 铸造艺术品 NFT 和发行代币

**功能描述**：将艺术品代币化为 NFT，并发行 ERC-20 代币代表部分所有权。

**运行方式**：

#### 方法 A: 使用 Hardhat Console（交互式）

```bash
npx hardhat console --network localhost
```

然后在控制台中执行：

```javascript
// 获取合约实例
const ArtShareMain = await ethers.getContractFactory("ArtShareMain");
const main = await ArtShareMain.attach("0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"); // 替换为你的部署地址

// 获取签名者
const [owner, user1] = await ethers.getSigners();

// 铸造艺术品
const ipfsHash = "QmTestHash123456789";
const totalTokens = ethers.parseEther("1000000"); // 100万代币
const tokenName = "Mona Lisa Share";
const tokenSymbol = "MLS";

const tx = await main.connect(user1).mintArtwork(ipfsHash, totalTokens, tokenName, tokenSymbol);
await tx.wait();

// 查看艺术品信息
const artwork = await main.artworks(0);
console.log("Artwork ID:", artwork.artworkId.toString());
console.log("Owner:", artwork.owner);
console.log("ERC-20 Token Address:", artwork.erc20Token);
```

#### 方法 B: 使用脚本文件

创建 `scripts/mintArtwork.js` 并运行（见下方脚本文件）

---

### 功能 2: 购买部分所有权代币

**功能描述**：投资者购买艺术品的部分所有权代币。

**运行方式**：

```javascript
// 在 Hardhat Console 中
const main = await ArtShareMain.attach("0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512");
const [owner, user1, user2] = await ethers.getSigners();

// 获取艺术品信息
const artwork = await main.artworks(0);
const token = await ethers.getContractAt("ArtShareToken", artwork.erc20Token);

// 艺术品所有者批准代币转移
const purchaseAmount = ethers.parseEther("10000"); // 购买1万代币
await token.connect(user1).approve(await main.getAddress(), purchaseAmount);

// 用户2购买代币
await main.connect(user2).purchaseTokens(0, purchaseAmount);

// 查看用户2的代币余额
const balance = await token.balanceOf(user2.address);
console.log("User2 balance:", ethers.formatEther(balance), "tokens");
```

---

### 功能 3: 预言机报告收益事件

**功能描述**：授权预言机报告艺术品产生的收益（展览费、租赁费、销售收入等）。

**运行方式**：

```javascript
// 首先，合约所有者需要授权预言机地址
const [owner, oracle] = await ethers.getSigners();
await main.setOracle(oracle.address, true);

// 预言机报告收益
const revenueAmount = ethers.parseEther("10"); // 10 ETH 收益
await main.connect(oracle).reportRevenue(0, revenueAmount, "exhibition");

// 查看收益事件
const event = await main.revenueEvents(0);
console.log("Revenue Amount:", ethers.formatEther(event.amount), "ETH");
console.log("Event Type:", event.eventType);
```

---

### 功能 4: 用户领取收益

**功能描述**：代币持有者按比例领取累积的收益。

**运行方式**：

```javascript
// 查看用户待领取收益
const pendingRevenue = await main.getPendingRevenue(0, user2.address);
console.log("Pending Revenue:", ethers.formatEther(pendingRevenue), "ETH");

// 领取收益（需要先有收益被报告）
if (pendingRevenue > 0) {
  await main.connect(user2).claimRevenue(0);
  console.log("Revenue claimed successfully!");
}
```

---

### 功能 5: 创建治理提案

**功能描述**：代币持有者创建治理提案（如展览、授权、出售等决策）。

**运行方式**：

```javascript
// 用户2创建提案（需要持有代币）
await main.connect(user2).createProposal(
  0, // artworkId
  "exhibit", // proposalType: "exhibit", "license", "sell"
  "Exhibit artwork at the Metropolitan Museum" // description
);

// 查看提案
const proposal = await main.proposals(0);
console.log("Proposal Type:", proposal.proposalType);
console.log("Description:", proposal.description);
console.log("Deadline:", new Date(Number(proposal.deadline) * 1000));
```

---

### 功能 6: 投票

**功能描述**：代币持有者投票支持或反对提案（投票权重 = 代币余额）。

**运行方式**：

```javascript
// 用户2投票支持提案
await main.connect(user2).vote(0, true); // true = 支持, false = 反对

// 用户1投票反对提案
await main.connect(user1).vote(0, false);

// 查看投票结果
const proposal = await main.proposals(0);
console.log("Votes For:", ethers.formatEther(proposal.votesFor));
console.log("Votes Against:", ethers.formatEther(proposal.votesAgainst));
```

---

### 功能 7: 执行提案

**功能描述**：投票期结束后，如果支持票 > 反对票，可以执行提案。

**运行方式**：

```javascript
// 等待投票期结束（7天），或使用 Hardhat 加速时间
await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
await ethers.provider.send("evm_mine");

// 执行提案
await main.connect(user1).executeProposal(0);
console.log("Proposal executed!");
```

---

### 功能 8: 查询功能

**功能描述**：查询艺术品、收益、提案等信息。

**运行方式**：

```javascript
// 查询艺术品信息
const artwork = await main.artworks(0);
console.log("Artwork Owner:", artwork.owner);
console.log("Total Revenue:", ethers.formatEther(artwork.totalRevenue), "ETH");
console.log("Is Active:", artwork.isActive);

// 查询代币余额
const token = await ethers.getContractAt("ArtShareToken", artwork.erc20Token);
const balance = await token.balanceOf(user2.address);
console.log("Token Balance:", ethers.formatEther(balance));

// 查询待领取收益
const pending = await main.getPendingRevenue(0, user2.address);
console.log("Pending Revenue:", ethers.formatEther(pending), "ETH");

// 查询提案信息
const proposal = await main.proposals(0);
console.log("Proposal Status:", proposal.executed ? "Executed" : "Pending");
```

---

## 🧪 运行测试

运行完整的测试套件：

```bash
npm run test
```

运行特定测试：

```bash
npx hardhat test test/ArtShare.test.js
```

---

## 📝 完整使用示例脚本

查看 `scripts/` 目录下的示例脚本：
- `interact.js` - 完整交互示例
- `mintArtwork.js` - 铸造艺术品示例

---

## 🔧 常用命令速查

```bash
# 编译
npm run compile

# 测试
npm run test

# 启动本地节点
npm run node

# 部署到本地
npm run deploy:local

# 部署到 Sepolia 测试网
npm run deploy:sepolia

# 进入交互式控制台
npx hardhat console --network localhost
```

---

## ⚠️ 注意事项

1. **预言机授权**：只有合约所有者可以授权预言机地址
2. **投票权限**：需要持有至少 1 个代币才能投票
3. **投票期限**：提案投票期为 7 天
4. **收益领取**：需要先有收益被报告才能领取
5. **代币分配**：铸造时自动分配 60% 可售、30% 保留、10% 平台

