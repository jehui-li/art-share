# ArtShare: Fractional Art Ownership and Revenue Sharing Platform

ArtShare is a decentralized application (DApp) that enables fractional ownership of high-value artworks through NFTs and ERC-20 tokens, with automated revenue distribution and governance mechanisms.

## Project Overview

ArtShare tokenizes artworks as NFTs and issues ERC-20 tokens representing fractional ownership. Token holders automatically receive proportional shares of revenue from exhibitions, rentals, or sales, with governance rights to vote on asset management decisions.

## Features

- **NFT Representation**: Each artwork is minted as a unique NFT
- **Fractional Ownership**: ERC-20 tokens represent partial ownership
- **Automated Revenue Distribution**: Smart contracts automatically distribute revenue to token holders
- **Governance**: Token holders can vote on decisions (exhibitions, licensing, sales)
- **Oracle Integration**: Real-world revenue events are verified on-chain

## Project Structure

```
project/
├── contracts/
│   ├── ArtShareNFT.sol      # NFT contract for artworks
│   ├── ArtShareToken.sol    # ERC-20 token for fractional ownership
│   └── ArtShareMain.sol     # Main contract with revenue distribution and governance
├── frontend/                 # React frontend DApp
│   ├── src/
│   │   ├── App.jsx          # Main application component
│   │   ├── App.css          # Styles
│   │   └── abis/            # Contract ABIs
│   ├── package.json
│   └── vite.config.js
├── test/
│   └── ArtShare.test.js     # Test suite
├── scripts/
│   ├── deploy.js            # Deployment script
│   ├── interact.js          # Interaction demo
│   └── mintArtwork.js       # Mint artwork example
├── hardhat.config.js        # Hardhat configuration
└── package.json             # Dependencies
```

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Hardhat

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file (optional, for deployment to testnets):
```
PRIVATE_KEY=your_private_key_here
SEPOLIA_URL=https://sepolia.infura.io/v3/your_api_key
ETHERSCAN_API_KEY=your_etherscan_api_key
```

## Compilation

Compile the smart contracts:
```bash
npm run compile
```

## Testing

Run the test suite:
```bash
npm run test
```

The test suite covers:
- Artwork minting and token allocation
- Revenue reporting and distribution
- Governance proposals and voting
- Token purchase operations

## Deployment

### Local Network

1. Start a local Hardhat node:
```bash
npm run node
```

2. In another terminal, deploy contracts:
```bash
npm run deploy:local
```

### Sepolia Testnet

Deploy to Sepolia testnet:
```bash
npm run deploy:sepolia
```

## Contract Architecture

### ArtShareNFT
- ERC-721 NFT contract representing unique artworks
- Stores artwork metadata via IPFS hash
- Tracks original artwork owner

### ArtShareToken
- ERC-20 token contract for each artwork
- Fixed supply of 1,000,000 tokens per artwork
- Represents fractional ownership shares

### ArtShareMain
- Main contract managing all core functionality
- **Artwork Management**: Mint artworks, issue tokens
- **Revenue Distribution**: Oracle reports revenue, automatic distribution to holders
- **Governance**: Create proposals, vote, execute decisions
- **Token Operations**: Purchase and transfer fractional ownership tokens

## Quick Start

### 1. 安装和编译
```bash
npm install
npm run compile
```

### 2. 启动本地网络并部署
```bash
# 终端1: 启动本地节点
npm run node

# 终端2: 部署合约
npm run deploy:local
```

### 3. 运行完整功能演示
```bash
npx hardhat run scripts/interact.js --network localhost
```

### 4. 运行测试
```bash
npm run test
```

## 功能列表

### ✅ 艺术品管理
- 铸造艺术品 NFT 和发行部分所有权代币
- 启用/禁用艺术品

### ✅ 收益分配
- 预言机报告收益事件
- 自动收益分配
- 用户领取收益

### ✅ 治理机制
- 创建治理提案
- 投票（按代币余额加权）
- 执行通过的提案

### ✅ 代币操作
- 购买部分所有权代币
- 查询待领取收益
- 查询艺术品信息

**详细功能说明和使用方法，请查看 [FEATURES.md](./FEATURES.md)**

## Key Functions

### Artwork Management
- `mintArtwork(ipfsHash, totalTokens, tokenName, tokenSymbol)`: Mint NFT and issue fractional tokens
- `setArtworkActive(artworkId, active)`: Enable/disable artwork

### Revenue Distribution
- `reportRevenue(artworkId, amount, eventType)`: Oracle reports revenue (oracle only)
- `distributeRevenue(eventId)`: Distribute revenue to token holders
- `claimRevenue(artworkId)`: Claim accumulated revenue share

### Governance
- `createProposal(artworkId, proposalType, description)`: Create governance proposal
- `vote(proposalId, support)`: Vote on proposal (weighted by token balance)
- `executeProposal(proposalId)`: Execute passed proposal

### Token Operations
- `purchaseTokens(artworkId, amount)`: Purchase fractional ownership tokens

## Token Allocation

When an artwork is minted, tokens are allocated as follows:
- **60%**: Available for public sale
- **30%**: Retained by original artwork owner
- **10%**: Reserved for platform operations

## Security Considerations

- Uses OpenZeppelin's audited contracts (ERC721, ERC20, Ownable, ReentrancyGuard)
- Reentrancy protection on critical functions
- Oracle authorization required for revenue reporting
- Voting power weighted by token balance
- Minimum voting power requirement

## Frontend Application

前端 DApp 已创建！包含完整的用户界面。

### 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端将在 http://localhost:3000 打开

详细说明请查看 [frontend/README.md](./frontend/README.md)

### 前端功能

- ✅ 连接 MetaMask 钱包
- ✅ 浏览艺术品列表
- ✅ 查看艺术品详情
- ✅ 购买部分所有权代币
- ✅ 查看和领取收益
- ✅ 创建治理提案
- ✅ 投票功能
- ✅ 个人仪表板

## Development Roadmap

- [x] Frontend DApp interface
- [ ] Oracle service integration (Chainlink)
- [ ] IPFS integration for metadata storage
- [ ] DEX integration for token trading
- [ ] Gas optimization improvements
- [ ] Additional governance features

## License

MIT

## Team

- **Zhihui Li**: Smart Contract & Oracle Integration
- **Jingyi Hou**: Frontend Development & Governance Interface
- **Meihua Li**: Project Management, Documentation & Compliance

