import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom'
import { ethers } from 'ethers'
import './App.css'

// 合约地址（部署后需要更新）
// 默认地址是启动脚本部署的地址
const MAIN_CONTRACT_ADDRESS = import.meta.env.VITE_MAIN_CONTRACT || '0xa513E6E4b8f2a923D98304ec87F64353C4D5C853'
const NFT_CONTRACT_ADDRESS = import.meta.env.VITE_NFT_CONTRACT || '0x0165878A594ca255338adfa4d48449f69242Eb8F'

// 合约 ABI
import ArtShareMainABI from './abis/ArtShareMain.json'
import ArtShareTokenABI from './abis/ArtShareToken.json'

function App() {
  const [account, setAccount] = useState(null)
  const [provider, setProvider] = useState(null)
  const [signer, setSigner] = useState(null)
  const [contract, setContract] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    checkWalletConnection()
  }, [])

  const checkWalletConnection = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' })
        if (accounts.length > 0) {
          connectWallet()
        }
      } catch (err) {
        console.error('检查钱包连接失败:', err)
      }
    }
  }

  const connectWallet = async () => {
    // 检查 MetaMask 是否安装
    if (typeof window.ethereum === 'undefined') {
      const installMetaMask = confirm(
        '未检测到 MetaMask！\n\n' +
        '请先安装 MetaMask 浏览器扩展：\n' +
        '1. 访问 https://metamask.io/\n' +
        '2. 下载并安装扩展\n' +
        '3. 刷新页面后重试\n\n' +
        '点击"确定"打开 MetaMask 官网'
      )
      if (installMetaMask) {
        window.open('https://metamask.io/download/', '_blank')
      }
      return
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum)
      const accounts = await provider.send('eth_requestAccounts', [])
      
      if (accounts.length === 0) {
        alert('请先在 MetaMask 中解锁账户')
        return
      }

      const signer = await provider.getSigner()
      const contract = new ethers.Contract(MAIN_CONTRACT_ADDRESS, ArtShareMainABI, signer)

      setProvider(provider)
      setSigner(signer)
      setContract(contract)
      setAccount(accounts[0])
      setError(null)
    } catch (error) {
      console.error('连接钱包失败:', error)
      let errorMessage = '连接钱包失败'
      
      if (error.code === 4001) {
        errorMessage = '用户拒绝了连接请求'
      } else if (error.code === -32002) {
        errorMessage = '连接请求已提交，请在 MetaMask 中处理'
      } else {
        errorMessage = error.message || '未知错误'
      }
      
      setError(errorMessage)
      alert('连接钱包失败: ' + errorMessage)
    }
  }

  // 错误边界
  if (error) {
    console.error('应用错误:', error)
  }

  return (
    <Router>
      <div className="app">
        <Navbar account={account} connectWallet={connectWallet} />
        {error && <div style={{padding: '1rem', background: '#ffebee', color: '#c62828', textAlign: 'center'}}>{error}</div>}
        <Routes>
          <Route path="/" element={<Home contract={contract} account={account} />} />
          <Route path="/artworks" element={<Artworks contract={contract} account={account} />} />
          <Route path="/artwork/:id" element={<ArtworkDetail contract={contract} account={account} />} />
          <Route path="/governance" element={<Governance contract={contract} account={account} />} />
          <Route path="/dashboard" element={<Dashboard contract={contract} account={account} />} />
        </Routes>
      </div>
    </Router>
  )
}

function Navbar({ account, connectWallet }) {
  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">ArtShare</Link>
        <div className="nav-menu">
          <Link to="/" className="nav-link">首页</Link>
          <Link to="/artworks" className="nav-link">艺术品</Link>
          <Link to="/governance" className="nav-link">治理</Link>
          <Link to="/dashboard" className="nav-link">我的</Link>
          {account ? (
            <span className="nav-account">{account.slice(0, 6)}...{account.slice(-4)}</span>
          ) : (
            <button onClick={connectWallet} className="connect-btn">连接钱包</button>
          )}
        </div>
      </div>
    </nav>
  )
}

function Home({ contract, account }) {
  return (
    <div className="container">
      <div className="hero">
        <h1>ArtShare</h1>
        <p className="subtitle">艺术品部分所有权与收益分享平台</p>
        <p className="description">
          通过区块链技术，让每个人都能拥有高价值艺术品的部分所有权，并自动获得收益分成
        </p>
        {!account && (
          <button onClick={() => window.location.href = '/#connect'} className="cta-button">
            开始使用
          </button>
        )}
      </div>

      <div className="features">
        <div className="feature-card">
          <h3>🎨 NFT 艺术品</h3>
          <p>每件艺术品都铸造为独特的 NFT，确保真实性和所有权</p>
        </div>
        <div className="feature-card">
          <h3>💰 部分所有权</h3>
          <p>通过 ERC-20 代币实现艺术品部分所有权，降低投资门槛</p>
        </div>
        <div className="feature-card">
          <h3>📊 自动收益分配</h3>
          <p>智能合约自动将展览、租赁、销售收益分配给代币持有者</p>
        </div>
        <div className="feature-card">
          <h3>🗳️ 治理投票</h3>
          <p>代币持有者可以投票决定艺术品的展览、授权、出售等事项</p>
        </div>
      </div>
    </div>
  )
}

function Artworks({ contract, account }) {
  const [artworks, setArtworks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadArtworks()
  }, [contract])

  const loadArtworks = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // 如果没有连接钱包，使用只读方式连接合约
      let contractInstance = contract
      
      if (!contractInstance) {
        // 使用默认 provider 创建只读合约实例
        const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545')
        contractInstance = new ethers.Contract(
          MAIN_CONTRACT_ADDRESS,
          ArtShareMainABI,
          provider
        )
      }

      const count = await contractInstance.artworkCounter()
      console.log('艺术品数量:', count.toString())
      
      const artworkList = []
      
      for (let i = 0; i < count; i++) {
        try {
          const artwork = await contractInstance.artworks(i)
          artworkList.push({
            id: i,
            owner: artwork.owner,
            totalRevenue: artwork.totalRevenue,
            isActive: artwork.isActive,
            erc20Token: artwork.erc20Token
          })
        } catch (err) {
          console.error(`加载艺术品 #${i} 失败:`, err)
        }
      }
      
      console.log('加载到的艺术品:', artworkList.length)
      setArtworks(artworkList)
    } catch (error) {
      console.error('加载艺术品失败:', error)
      setError('加载艺术品失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="container"><div className="loading">加载中...</div></div>

  return (
    <div className="container">
      <h2>艺术品列表</h2>
      {error && (
        <div style={{padding: '1rem', background: '#ffebee', color: '#c62828', borderRadius: '8px', marginBottom: '1rem'}}>
          {error}
        </div>
      )}
      <div className="artworks-grid">
        {artworks.length === 0 ? (
          <div>
            <p>暂无艺术品</p>
            <p style={{marginTop: '1rem', color: '#666'}}>
              提示：如果没有连接钱包，请刷新页面重试。如果已连接钱包仍显示为空，请检查浏览器控制台（F12）的错误信息。
            </p>
          </div>
        ) : (
          artworks.map((artwork) => (
            <Link key={artwork.id} to={`/artwork/${artwork.id}`} className="artwork-card">
              <h3>艺术品 #{artwork.id}</h3>
              <p>所有者: {artwork.owner.slice(0, 6)}...{artwork.owner.slice(-4)}</p>
              <p>总收益: {ethers.formatEther(artwork.totalRevenue)} ETH</p>
              <p>状态: {artwork.isActive ? '✅ 活跃' : '❌ 已停用'}</p>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

function ArtworkDetail({ contract, account }) {
  const navigate = useNavigate()
  const artworkId = parseInt(window.location.pathname.split('/')[2])
  const [artwork, setArtwork] = useState(null)
  const [tokenBalance, setTokenBalance] = useState('0')
  const [pendingRevenue, setPendingRevenue] = useState('0')
  const [purchaseAmount, setPurchaseAmount] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      loadArtwork()
    }
  }, [artworkId]) // 只在 artworkId 变化时重新加载

  const loadArtwork = async () => {
    if (isLoading) return // 防止重复调用
    
    setIsLoading(true)
    setLoading(true)
    setError(null)
    
    try {
      // 如果没有连接钱包，使用只读方式连接合约
      let contractInstance = contract
      
      if (!contractInstance) {
        const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545')
        
        // 确保 ABI 是数组
        const abi = Array.isArray(ArtShareMainABI) ? ArtShareMainABI : (ArtShareMainABI?.abi || ArtShareMainABI)
        
        contractInstance = new ethers.Contract(
          MAIN_CONTRACT_ADDRESS,
          abi,
          provider
        )
      }

      // 直接调用并解构返回值
      const result = await contractInstance.artworks(artworkId)
      
      // 解构返回值（根据 ABI 顺序）
      const [
        artworkId_val,
        nftContract,
        nftTokenId,
        erc20Token,
        totalSupply,
        owner,
        totalRevenue,
        isActive
      ] = result
      
      // 检查返回的数据是否有效
      if (!owner || owner === ethers.ZeroAddress) {
        throw new Error('艺术品不存在或数据无效')
      }
      
      setArtwork({
        id: artworkId,
        owner: owner,
        totalRevenue: totalRevenue,
        isActive: isActive,
        erc20Token: erc20Token
      })

      // 如果已连接钱包，加载用户相关信息
      if (account && artworkData.erc20Token && contract) {
        try {
          const tokenContract = new ethers.Contract(artworkData.erc20Token, ArtShareTokenABI, contract.signer)
          const balance = await tokenContract.balanceOf(account)
          setTokenBalance(ethers.formatEther(balance))

          const pending = await contract.getPendingRevenue(artworkId, account)
          setPendingRevenue(ethers.formatEther(pending))
        } catch (err) {
          console.error('加载用户信息失败:', err)
          // 即使加载用户信息失败，也显示艺术品基本信息
        }
      } else {
        setTokenBalance('0')
        setPendingRevenue('0')
      }
    } catch (error) {
      console.error('加载艺术品详情失败:', error)
      setError('加载艺术品详情失败: ' + error.message)
    } finally {
      setLoading(false)
      setIsLoading(false)
    }
  }

  const handlePurchase = async () => {
    if (!contract || !purchaseAmount) return

    try {
      const amount = ethers.parseEther(purchaseAmount)
      const tx = await contract.purchaseTokens(artworkId, amount)
      await tx.wait()
      alert('购买成功!')
      setPurchaseAmount('')
      loadArtwork()
    } catch (error) {
      console.error('购买失败:', error)
      alert('购买失败: ' + error.message)
    }
  }

  const handleClaimRevenue = async () => {
    if (!contract) return

    try {
      const tx = await contract.claimRevenue(artworkId)
      await tx.wait()
      alert('收益领取成功!')
      loadArtwork()
    } catch (error) {
      console.error('领取收益失败:', error)
      alert('领取收益失败: ' + error.message)
    }
  }

  if (loading) return <div className="container"><div className="loading">加载中...</div></div>
  
  if (error) {
    return (
      <div className="container">
        <button onClick={() => navigate('/artworks')} className="back-btn">← 返回</button>
        <div style={{padding: '2rem', background: '#ffebee', color: '#c62828', borderRadius: '8px', marginTop: '1rem'}}>
          <h3>加载失败</h3>
          <p>{error}</p>
          <button onClick={loadArtwork} className="action-btn" style={{marginTop: '1rem'}}>重试</button>
        </div>
      </div>
    )
  }

  if (!artwork) {
    return (
      <div className="container">
        <button onClick={() => navigate('/artworks')} className="back-btn">← 返回</button>
        <div style={{padding: '2rem', textAlign: 'center'}}>
          <p>艺术品不存在</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <button onClick={() => navigate('/artworks')} className="back-btn">← 返回</button>
      <div className="artwork-detail">
        <h2>艺术品 #{artwork.id}</h2>
        <div className="detail-info">
          <p><strong>所有者:</strong> {artwork.owner}</p>
          <p><strong>总收益:</strong> {ethers.formatEther(artwork.totalRevenue)} ETH</p>
          <p><strong>状态:</strong> {artwork.isActive ? '✅ 活跃' : '❌ 已停用'}</p>
        </div>

        {account && (
          <div className="user-actions">
            <div className="action-section">
              <h3>我的持有</h3>
              <p>代币余额: {tokenBalance}</p>
              <p>待领取收益: {pendingRevenue} ETH</p>
              {parseFloat(pendingRevenue) > 0 && (
                <button onClick={handleClaimRevenue} className="action-btn">
                  领取收益
                </button>
              )}
            </div>

            <div className="action-section">
              <h3>购买代币</h3>
              <input
                type="text"
                placeholder="输入购买数量"
                value={purchaseAmount}
                onChange={(e) => setPurchaseAmount(e.target.value)}
                className="input-field"
              />
              <button onClick={handlePurchase} className="action-btn">
                购买
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Governance({ contract, account }) {
  const [proposals, setProposals] = useState([])
  const [newProposal, setNewProposal] = useState({ artworkId: '', type: 'exhibit', description: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadProposals()
  }, [contract])

  const loadProposals = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // 如果没有连接钱包，使用只读方式连接合约
      let contractInstance = contract
      
      if (!contractInstance) {
        const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545')
        const abi = Array.isArray(ArtShareMainABI) ? ArtShareMainABI : (ArtShareMainABI?.abi || ArtShareMainABI)
        contractInstance = new ethers.Contract(
          MAIN_CONTRACT_ADDRESS,
          abi,
          provider
        )
      }

      // 获取提案数量
      const countResult = await contractInstance.proposalCounter()
      const count = typeof countResult === 'bigint' ? countResult : countResult[0] || countResult
      const countNum = Number(count)
      
      console.log('提案数量:', countNum)
      
      const proposalList = []
      
      for (let i = 0; i < countNum; i++) {
        try {
          const proposalResult = await contractInstance.proposals(i)
          
          // 解构返回值
          const [
            proposalId,
            artworkId,
            proposalType,
            description,
            votesFor,
            votesAgainst,
            deadline,
            executed
          ] = proposalResult
          
          proposalList.push({
            id: Number(proposalId),
            artworkId: Number(artworkId),
            type: proposalType,
            description: description,
            votesFor: votesFor,
            votesAgainst: votesAgainst,
            deadline: deadline,
            executed: executed
          })
        } catch (err) {
          console.error(`加载提案 #${i} 失败:`, err)
        }
      }
      
      setProposals(proposalList)
    } catch (error) {
      console.error('加载提案失败:', error)
      setError('加载提案失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProposal = async () => {
    if (!contract || !newProposal.artworkId || !newProposal.description) return

    try {
      const tx = await contract.createProposal(
        newProposal.artworkId,
        newProposal.type,
        newProposal.description
      )
      await tx.wait()
      alert('提案创建成功!')
      setNewProposal({ artworkId: '', type: 'exhibit', description: '' })
      loadProposals()
    } catch (error) {
      console.error('创建提案失败:', error)
      alert('创建提案失败: ' + error.message)
    }
  }

  const handleVote = async (proposalId, support) => {
    if (!contract) return

    try {
      const tx = await contract.vote(proposalId, support)
      await tx.wait()
      alert('投票成功!')
      loadProposals()
    } catch (error) {
      console.error('投票失败:', error)
      alert('投票失败: ' + error.message)
    }
  }

  if (loading) return <div className="container"><div className="loading">加载中...</div></div>

  return (
    <div className="container">
      <h2>治理</h2>
      
      {error && (
        <div style={{padding: '1rem', background: '#ffebee', color: '#c62828', borderRadius: '8px', marginBottom: '1rem'}}>
          {error}
        </div>
      )}
      
      {account && (
        <div className="create-proposal">
          <h3>创建新提案</h3>
          <input
            type="number"
            placeholder="艺术品ID"
            value={newProposal.artworkId}
            onChange={(e) => setNewProposal({ ...newProposal, artworkId: e.target.value })}
            className="input-field"
          />
          <select
            value={newProposal.type}
            onChange={(e) => setNewProposal({ ...newProposal, type: e.target.value })}
            className="input-field"
          >
            <option value="exhibit">展览</option>
            <option value="license">授权</option>
            <option value="sell">出售</option>
          </select>
          <textarea
            placeholder="提案描述"
            value={newProposal.description}
            onChange={(e) => setNewProposal({ ...newProposal, description: e.target.value })}
            className="input-field"
            rows="3"
          />
          <button onClick={handleCreateProposal} className="action-btn">
            创建提案
          </button>
        </div>
      )}

      <div className="proposals-list">
        <h3>提案列表</h3>
        {proposals.length === 0 ? (
          <p>暂无提案</p>
        ) : (
          proposals.map((proposal) => (
            <div key={proposal.id} className="proposal-card">
              <h4>提案 #{proposal.id} - {proposal.type}</h4>
              <p>{proposal.description}</p>
              <p>艺术品ID: {proposal.artworkId.toString()}</p>
              <p>支持: {ethers.formatEther(proposal.votesFor)} | 反对: {ethers.formatEther(proposal.votesAgainst)}</p>
              <p>截止时间: {new Date(Number(proposal.deadline) * 1000).toLocaleString()}</p>
              <p>状态: {proposal.executed ? '✅ 已执行' : '⏳ 进行中'}</p>
              {account && !proposal.executed && new Date() < new Date(Number(proposal.deadline) * 1000) && (
                <div className="vote-buttons">
                  <button onClick={() => handleVote(proposal.id, true)} className="vote-btn vote-yes">
                    支持
                  </button>
                  <button onClick={() => handleVote(proposal.id, false)} className="vote-btn vote-no">
                    反对
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function Dashboard({ contract, account }) {
  const [artworks, setArtworks] = useState([])
  const [totalRevenue, setTotalRevenue] = useState('0')

  useEffect(() => {
    if (contract && account) {
      loadDashboard()
    }
  }, [contract, account])

  const loadDashboard = async () => {
    try {
      const count = await contract.artworkCounter()
      const artworkList = []
      let total = BigInt(0)
      
      for (let i = 0; i < count; i++) {
        const artwork = await contract.artworks(i)
        const tokenContract = new ethers.Contract(artwork.erc20Token, ArtShareTokenABI, contract.signer)
        const balance = await tokenContract.balanceOf(account)
        
        if (balance > 0) {
          const pending = await contract.getPendingRevenue(i, account)
          total += pending
          
          artworkList.push({
            id: i,
            balance: ethers.formatEther(balance),
            pendingRevenue: ethers.formatEther(pending)
          })
        }
      }
      
      setArtworks(artworkList)
      setTotalRevenue(ethers.formatEther(total))
    } catch (error) {
      console.error('加载仪表板失败:', error)
    }
  }

  if (!account) {
    return (
      <div className="container">
        <h2>我的仪表板</h2>
        <p>请先连接钱包</p>
      </div>
    )
  }

  return (
    <div className="container">
      <h2>我的仪表板</h2>
      <div className="dashboard-summary">
        <div className="summary-card">
          <h3>总待领取收益</h3>
          <p className="big-number">{totalRevenue} ETH</p>
        </div>
        <div className="summary-card">
          <h3>持有艺术品数</h3>
          <p className="big-number">{artworks.length}</p>
        </div>
      </div>

      <div className="my-artworks">
        <h3>我持有的艺术品</h3>
        {artworks.length === 0 ? (
          <p>您还没有持有任何艺术品代币</p>
        ) : (
          artworks.map((artwork) => (
            <div key={artwork.id} className="artwork-card">
              <h4>艺术品 #{artwork.id}</h4>
              <p>代币余额: {artwork.balance}</p>
              <p>待领取收益: {artwork.pendingRevenue} ETH</p>
              <Link to={`/artwork/${artwork.id}`} className="view-link">查看详情 →</Link>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default App
