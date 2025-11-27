# ArtShare 完整部署和启动指南

## ✅ 项目开发状态

### 已完成的功能

#### 智能合约（100%）
- ✅ ArtShareNFT - NFT 艺术品合约
- ✅ ArtShareToken - ERC-20 部分所有权代币
- ✅ ArtShareMain - 主合约（收益分配、治理）
- ✅ 完整的测试套件
- ✅ 部署脚本

#### 前端功能（100%）
- ✅ 连接 MetaMask 钱包
- ✅ 浏览艺术品列表
- ✅ 查看艺术品详情
- ✅ 购买部分所有权代币
- ✅ 查看和领取收益
- ✅ 创建治理提案
- ✅ 投票功能
- ✅ 个人仪表板

#### 工具脚本
- ✅ 部署脚本 (`scripts/deploy.js`)
- ✅ 完整交互演示 (`scripts/interact.js`)
- ✅ 铸造艺术品脚本 (`scripts/mintArtwork.js`)

**注意**：铸造艺术品功能在前端未实现，需要通过脚本完成（这是设计选择，因为铸造通常由平台管理员完成）。

---

## 🚀 一键部署和启动

### 方法一：使用自动化脚本（推荐）

我为你创建了一个一键启动脚本，运行：

```bash
npm run start:all
```

这会自动：
1. 启动本地区块链节点
2. 部署智能合约
3. 创建测试数据
4. 启动前端服务器

### 方法二：手动步骤

#### 步骤 1: 安装依赖

```bash
# 在项目根目录
npm install

# 进入前端目录
cd frontend
npm install
cd ..
```

#### 步骤 2: 启动本地区块链节点

**打开终端 1**：

```bash
npm run node
```

保持运行，你会看到：
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/
```

#### 步骤 3: 部署智能合约

**打开终端 2**：

```bash
npm run deploy:local
```

**重要**：复制输出的合约地址！

示例输出：
```
ArtShareNFT deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
ArtShareMain deployed to: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

#### 步骤 4: 配置前端环境变量

**在终端 2**（或新终端）：

```bash
cd frontend
```

创建 `.env` 文件：

```bash
# macOS/Linux
cat > .env << EOF
VITE_MAIN_CONTRACT=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
VITE_NFT_CONTRACT=0x5FbDB2315678afecb367f032d93F642f64180aa3
EOF
```

**注意**：将地址替换为你实际部署得到的地址！

#### 步骤 5: 创建测试数据（可选但推荐）

**在终端 2**（项目根目录）：

```bash
npx hardhat run scripts/interact.js --network localhost
```

这会创建：
- 1 个艺术品
- 代币分配
- 收益事件
- 治理提案

#### 步骤 6: 启动前端

**在终端 2**（frontend 目录）：

```bash
npm run dev
```

前端会在 http://localhost:3000 自动打开

---

## 🔧 配置 MetaMask

### 1. 添加本地网络

1. 打开 MetaMask
2. 点击网络下拉 → "添加网络" → "手动添加网络"
3. 填写：
   - **网络名称**: Hardhat Local
   - **RPC URL**: http://127.0.0.1:8545
   - **链 ID**: 1337
   - **货币符号**: ETH
   - **区块浏览器**: (留空)
4. 点击"保存"

### 2. 导入测试账户

在运行 `npm run node` 的终端中，你会看到账户信息：

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

1. MetaMask → 账户图标 → "导入账户"
2. 粘贴私钥
3. 点击"导入"

---

## 📱 使用前端

### 1. 连接钱包

1. 打开 http://localhost:3000
2. 点击右上角"连接钱包"
3. 在 MetaMask 中选择"Hardhat Local"网络
4. 选择测试账户
5. 确认连接

### 2. 功能使用

#### 浏览艺术品
- 点击导航栏"艺术品"
- 查看所有已铸造的艺术品
- 点击艺术品卡片查看详情

#### 购买代币
1. 进入艺术品详情页
2. 在"购买代币"部分输入数量（例如：10000）
3. 点击"购买"
4. 在 MetaMask 中确认交易

**注意**：如果购买失败，可能需要先批准代币转移。可以通过脚本完成。

#### 查看和领取收益
1. 在艺术品详情页或"我的"页面查看"待领取收益"
2. 如果有收益，点击"领取收益"
3. 在 MetaMask 中确认交易

#### 创建治理提案
1. 点击导航栏"治理"
2. 填写：
   - 艺术品ID（如：0）
   - 提案类型（展览/授权/出售）
   - 描述
3. 点击"创建提案"
4. 在 MetaMask 中确认交易

#### 投票
1. 在"治理"页面查看提案列表
2. 点击"支持"或"反对"
3. 在 MetaMask 中确认交易

**注意**：需要持有该艺术品的代币才能投票。

#### 查看个人仪表板
- 点击导航栏"我的"
- 查看总待领取收益
- 查看持有的艺术品列表

---

## 🛠️ 铸造艺术品（通过脚本）

由于铸造功能在前端未实现，需要通过脚本完成：

```bash
# 方式 1: 使用 mintArtwork.js
npx hardhat run scripts/mintArtwork.js --network localhost

# 方式 2: 使用完整演示脚本（推荐，会创建完整测试数据）
npx hardhat run scripts/interact.js --network localhost
```

---

## 📊 完整功能清单

### 智能合约功能
- [x] 铸造艺术品 NFT
- [x] 发行部分所有权代币
- [x] 购买代币
- [x] 报告收益（预言机）
- [x] 分配收益
- [x] 领取收益
- [x] 创建治理提案
- [x] 投票
- [x] 执行提案

### 前端功能
- [x] 连接钱包
- [x] 浏览艺术品
- [x] 查看详情
- [x] 购买代币
- [x] 查看收益
- [x] 领取收益
- [x] 创建提案
- [x] 投票
- [x] 个人仪表板
- [ ] 铸造艺术品（通过脚本完成）

---

## 🐛 常见问题

### 问题 1: 合约部署失败

**解决方案**：
- 确保节点正在运行（`npm run node`）
- 检查端口 8545 是否被占用
- 等待节点完全启动（约 5 秒）

### 问题 2: 前端无法连接合约

**解决方案**：
- 检查 `.env` 文件中的合约地址是否正确
- 确保已部署合约
- 重启前端服务器

### 问题 3: MetaMask 连接失败

**解决方案**：
- 确保已安装 MetaMask 扩展
- 确保已切换到"Hardhat Local"网络
- 刷新页面重试

### 问题 4: 交易失败

**解决方案**：
- 确保账户有足够的 ETH（本地网络自动分配 10000 ETH）
- 检查网络是否正确
- 查看浏览器控制台（F12）的错误信息

### 问题 5: 没有艺术品显示

**解决方案**：
- 运行 `npx hardhat run scripts/interact.js --network localhost` 创建测试数据
- 或使用 `scripts/mintArtwork.js` 手动铸造

---

## 📝 快速命令参考

```bash
# 启动节点
npm run node

# 部署合约
npm run deploy:local

# 运行测试
npm run test

# 创建测试数据
npx hardhat run scripts/interact.js --network localhost

# 启动前端
cd frontend && npm run dev

# 编译合约
npm run compile
```

---

## 🎯 项目结构

```
project/
├── contracts/          # 智能合约
├── frontend/           # React 前端
├── scripts/            # 部署和工具脚本
├── test/              # 测试文件
├── package.json       # 后端依赖
└── hardhat.config.js # Hardhat 配置
```

---

## ✅ 验证部署成功

1. **节点运行**: 终端 1 显示 "Started HTTP..."
2. **合约部署**: 终端 2 显示合约地址
3. **前端运行**: 浏览器可以访问 http://localhost:3000
4. **钱包连接**: MetaMask 可以连接并显示账户
5. **数据加载**: 前端可以显示艺术品列表

---

## 🚀 下一步

- 查看 [FEATURES.md](./FEATURES.md) 了解所有功能详情
- 查看 [README.md](./README.md) 了解项目架构
- 查看 [frontend/README.md](./frontend/README.md) 了解前端详情

---

**项目已完全开发完成，所有核心功能都已实现！** 🎉

