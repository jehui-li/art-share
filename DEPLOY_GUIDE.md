# ArtShare 完整部署和启动指南

## ✅ 项目开发状态

### 已完成的功能

#### 智能合约（100%）
- ✅ ArtShareNFT - 艺术品 NFT 合约
- ✅ ArtShareToken - 部分所有权 ERC-20 代币
- ✅ ArtShareMain - 主合约，包含：
  - ✅ 艺术品铸造和代币发行
  - ✅ 收益分配机制
  - ✅ 治理投票系统
  - ✅ 代币购买功能

#### 前端界面（100%）
- ✅ 连接 MetaMask 钱包
- ✅ 浏览艺术品列表
- ✅ 查看艺术品详情
- ✅ 购买部分所有权代币
- ✅ 查看和领取收益
- ✅ 创建治理提案
- ✅ 投票功能
- ✅ 个人仪表板

#### 测试和脚本（100%）
- ✅ 完整测试套件
- ✅ 部署脚本
- ✅ 交互演示脚本

---

## 🚀 一键启动（推荐方式）

### 方式一：使用启动脚本（最简单）

```bash
# 在项目根目录
chmod +x start.sh
./start.sh
```

这个脚本会自动：
1. 启动本地区块链节点
2. 部署智能合约
3. 创建测试数据
4. 启动前端

### 方式二：手动启动（分步执行）

---

## 📋 完整部署步骤

### 第一步：安装依赖

```bash
# 在项目根目录
npm install

# 进入前端目录
cd frontend
npm install
cd ..
```

### 第二步：启动本地区块链节点

**打开终端 1**，运行：

```bash
npm run node
```

保持运行，你会看到：
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/
```

### 第三步：部署智能合约

**打开终端 2**，运行：

```bash
npm run deploy:local
```

等待部署完成，你会看到合约地址：
```
ArtShareNFT deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
ArtShareMain deployed to: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

**重要**：复制这两个地址！

### 第四步：配置前端环境变量

**打开终端 3**，进入前端目录：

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

### 第五步：创建测试数据（可选但推荐）

**在终端 2**（或新终端），运行：

```bash
npx hardhat run scripts/interact.js --network localhost
```

这会创建：
- 1 个测试艺术品
- 代币分配
- 收益事件
- 治理提案

### 第六步：启动前端

**在终端 3**（frontend 目录），运行：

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
4. 保存

### 2. 导入测试账户

在运行 `npm run node` 的终端中，你会看到账户信息：

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

1. MetaMask → 账户图标 → "导入账户"
2. 粘贴私钥
3. 导入

---

## 📱 使用前端

### 1. 连接钱包

- 打开 http://localhost:3000
- 点击右上角"连接钱包"
- 在 MetaMask 中选择"Hardhat Local"网络
- 确认连接

### 2. 功能使用

#### 浏览艺术品
- 点击导航栏"艺术品"
- 查看所有已铸造的艺术品
- 点击卡片查看详情

#### 购买代币
1. 进入艺术品详情页
2. 在"购买代币"部分输入数量
3. 点击"购买"
4. 在 MetaMask 中确认

#### 领取收益
1. 在艺术品详情页或"我的"页面
2. 查看"待领取收益"
3. 点击"领取收益"按钮
4. 在 MetaMask 中确认

#### 创建提案
1. 点击"治理"页面
2. 填写提案信息：
   - 艺术品ID
   - 提案类型（展览/授权/出售）
   - 描述
3. 点击"创建提案"

#### 投票
1. 在"治理"页面查看提案
2. 点击"支持"或"反对"
3. 在 MetaMask 中确认

#### 查看仪表板
- 点击"我的"查看：
  - 总待领取收益
  - 持有艺术品数量
  - 每个艺术品的详细信息

---

## 🐛 常见问题

### 问题 1: 合约部署失败

**解决**：
```bash
# 确保节点正在运行
# 检查端口 8545 是否被占用
lsof -i :8545

# 如果被占用，杀死进程或使用其他端口
```

### 问题 2: 前端无法连接合约

**解决**：
- 检查 `.env` 文件中的合约地址是否正确
- 确保合约已成功部署
- 重启前端服务器

### 问题 3: MetaMask 连接失败

**解决**：
- 确保 MetaMask 已安装并解锁
- 确保已切换到"Hardhat Local"网络
- 刷新页面重试

### 问题 4: 没有艺术品显示

**解决**：
```bash
# 运行测试数据脚本
npx hardhat run scripts/interact.js --network localhost
```

### 问题 5: 交易失败

**解决**：
- 确保账户有足够的 ETH
- 检查网络是否正确
- 查看浏览器控制台（F12）的错误信息

---

## 📊 项目结构

```
project/
├── contracts/          # 智能合约
│   ├── ArtShareNFT.sol
│   ├── ArtShareToken.sol
│   └── ArtShareMain.sol
├── frontend/          # React 前端
│   ├── src/
│   │   ├── App.jsx    # 主应用
│   │   └── abis/      # 合约 ABI
│   └── package.json
├── scripts/           # 部署和交互脚本
│   ├── deploy.js
│   ├── interact.js
│   └── mintArtwork.js
├── test/              # 测试文件
└── hardhat.config.js # Hardhat 配置
```

---

## 🎯 快速命令参考

```bash
# 启动节点（终端1）
npm run node

# 部署合约（终端2）
npm run deploy:local

# 创建测试数据（终端2）
npx hardhat run scripts/interact.js --network localhost

# 启动前端（终端3）
cd frontend && npm run dev

# 运行测试
npm run test

# 编译合约
npm run compile
```

---

## ✅ 验证部署成功

1. **合约部署**：终端 2 显示合约地址
2. **节点运行**：终端 1 显示 "Started HTTP..."
3. **前端运行**：浏览器可以访问 http://localhost:3000
4. **钱包连接**：MetaMask 可以连接并显示账户

---

## 🎉 完成！

现在你可以：
- ✅ 在前端浏览艺术品
- ✅ 购买部分所有权代币
- ✅ 领取收益
- ✅ 创建和投票提案
- ✅ 查看个人仪表板

所有功能都已开发完成并可以使用！

