#!/bin/bash

# ArtShare 一键启动脚本
# 自动启动节点、部署合约、创建测试数据、启动前端

echo "🚀 启动 ArtShare 项目..."
echo ""

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ 未找到 Node.js，请先安装 Node.js${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js 已安装${NC}"
echo ""

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 安装后端依赖...${NC}"
    npm install
fi

if [ ! -d "frontend/node_modules" ]; then
    echo -e "${YELLOW}📦 安装前端依赖...${NC}"
    cd frontend
    npm install
    cd ..
fi

echo -e "${GREEN}✅ 依赖已安装${NC}"
echo ""

# 启动本地区块链节点（后台）
echo -e "${YELLOW}🔗 启动本地区块链节点...${NC}"
npm run node > /tmp/artshare-node.log 2>&1 &
NODE_PID=$!
echo "节点进程 ID: $NODE_PID"
sleep 5

# 检查节点是否启动成功
if ! curl -s http://127.0.0.1:8545 > /dev/null; then
    echo -e "${RED}❌ 节点启动失败${NC}"
    kill $NODE_PID 2>/dev/null
    exit 1
fi

echo -e "${GREEN}✅ 节点已启动${NC}"
echo ""

# 部署合约
echo -e "${YELLOW}📝 部署智能合约...${NC}"
DEPLOY_OUTPUT=$(npm run deploy:local 2>&1)
echo "$DEPLOY_OUTPUT"

# 提取合约地址
MAIN_CONTRACT=$(echo "$DEPLOY_OUTPUT" | grep "ArtShareMain deployed to:" | awk '{print $NF}')
NFT_CONTRACT=$(echo "$DEPLOY_OUTPUT" | grep "ArtShareNFT deployed to:" | awk '{print $NF}')

if [ -z "$MAIN_CONTRACT" ] || [ -z "$NFT_CONTRACT" ]; then
    echo -e "${RED}❌ 合约部署失败，请检查错误信息${NC}"
    kill $NODE_PID 2>/dev/null
    exit 1
fi

echo -e "${GREEN}✅ 合约部署成功${NC}"
echo "  ArtShareMain: $MAIN_CONTRACT"
echo "  ArtShareNFT: $NFT_CONTRACT"
echo ""

# 配置前端环境变量
echo -e "${YELLOW}⚙️  配置前端环境变量...${NC}"
cd frontend
cat > .env << EOF
VITE_MAIN_CONTRACT=$MAIN_CONTRACT
VITE_NFT_CONTRACT=$NFT_CONTRACT
EOF
cd ..

echo -e "${GREEN}✅ 环境变量已配置${NC}"
echo ""

# 创建测试数据
echo -e "${YELLOW}📊 创建测试数据...${NC}"
npx hardhat run scripts/interact.js --network localhost > /dev/null 2>&1
echo -e "${GREEN}✅ 测试数据已创建${NC}"
echo ""

# 启动前端
echo -e "${YELLOW}🌐 启动前端开发服务器...${NC}"
cd frontend
npm run dev > /tmp/artshare-frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

sleep 3

# 检查前端是否启动成功
if curl -s http://localhost:3000 > /dev/null; then
    echo -e "${GREEN}✅ 前端已启动${NC}"
else
    echo -e "${YELLOW}⏳ 前端正在启动中...${NC}"
fi

echo ""
echo -e "${GREEN}═══════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 ArtShare 启动完成！${NC}"
echo -e "${GREEN}═══════════════════════════════════════${NC}"
echo ""
echo "📋 服务信息："
echo "  - 区块链节点: http://127.0.0.1:8545"
echo "  - 前端应用: http://localhost:3000"
echo ""
echo "📝 合约地址："
echo "  - ArtShareMain: $MAIN_CONTRACT"
echo "  - ArtShareNFT: $NFT_CONTRACT"
echo ""
echo "💡 提示："
echo "  1. 打开浏览器访问 http://localhost:3000"
echo "  2. 在 MetaMask 中添加本地网络："
echo "     - RPC URL: http://127.0.0.1:8545"
echo "     - 链 ID: 1337"
echo "  3. 导入测试账户私钥（在节点日志中查看）"
echo ""
echo "🛑 停止服务："
echo "  kill $NODE_PID $FRONTEND_PID"
echo ""

# 保存进程 ID
echo "$NODE_PID $FRONTEND_PID" > /tmp/artshare-pids.txt
