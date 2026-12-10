# 🔗 PatentChain — Blockchain-Based Patent Ownership & Resale Royalty System

> **A decentralized platform where patents are registered on-chain with immutable provenance, and a Solidity smart contract automatically routes predefined royalty cuts to the original inventor on every secondary market resale.**

---

## 💡 The Core Innovation

In traditional patent licensing, royalties depend on voluntary reporting, recurring usage accounting, and manual audits. When a patent is sold outright to a new corporate owner, the original inventor receives nothing if that owner later flips the patent for millions.

**PatentChain solves this with Programmable Resale Royalties:**
```text
           [ Original Inventor (e.g. Abhijit) ]
                           │
                 First Sale: ₹5,00,000 (100% to Inventor)
                           ▼
                  [ Buyer A (Company A) ]
                           │
                 Resale #1: ₹8,00,000
                ┌──────────┴──────────┐
                │                     │
          8% Royalty: ₹64,000    92% Net: ₹7,36,000
          Auto-Sent to Inventor   Auto-Sent to Company A
                │                     │
                └──────────┬──────────┘
                           ▼
                  [ Buyer B (Company B) ]
                           │
                 Resale #2: ₹12,00,000
                ┌──────────┴──────────┐
                │                     │
          8% Royalty: ₹96,000    92% Net: ₹11,04,000
          Auto-Sent to Inventor   Auto-Sent to Company B
                           ▼
                  [ Buyer C (Company C) ]
```

---

## 🎨 Design Theme: Clean White / Light Theme
Built exclusively with a modern, high-contrast, clean **white and slate palette**:
- High-contrast typography using **Plus Jakarta Sans**
- Crisp white cards with subtle border shading
- Real-time visual payment split demonstrations
- Polygonscan Amoy blockchain explorer linking

---

## 🏗️ Technical Architecture

| Layer | Technology | Responsibility |
|---|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS (White Theme) | 7 interactive screens, visual payout calculators, responsive UI |
| **Web3 Client** | ethers.js v6, MetaMask | Wallet connection, contract signing, network switching |
| **Smart Contract** | Solidity `^0.8.20`, Hardhat | Ownership tracking, non-reentrant automated royalty distribution |
| **Blockchain** | Polygon Amoy Testnet (Chain ID `80002`) / Local EVM | Immutable ledger, trustless execution |
| **IPFS Storage** | Pinata IPFS Gateway | Decentralized storage of patent PDFs & technical drawings |
| **Backend API** | Node.js, Express, Mongoose | Search indexing, cache layer, transaction analytics |
| **Database** | MongoDB (with in-memory fallback) | Platform volume stats and metadata cache |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- [Node.js](https://nodejs.org/) v18+ or v20+
- [MetaMask Browser Extension](https://metamask.io/)

### 2. Install Dependencies
```bash
# Root (Hardhat & Smart Contracts)
npm install

# Frontend
cd frontend && npm install && cd ..

# Backend
cd backend && npm install && cd ..
```

### 3. Run the Smart Contract Test Suite
Verify that all 6 automated royalty division tests pass:
```bash
npm test
```
*Expected Output: `6 passing (712ms)`*

### 4. Start the Application
Open three terminal windows (or tabs):

```bash
# Terminal 1: Run Backend API (Port 5000)
npm run backend

# Terminal 2: Run Frontend (Port 3000)
npm run frontend

# Terminal 3 (Optional - For Local EVM Node):
npm run node
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser!

---

## 🌐 Deploying to Polygon Amoy Testnet

1. Get free test POL from the [Polygon Faucet](https://faucet.polygon.technology/).
2. Open [`.env`](file:///.env) and set your test wallet private key:
   ```env
   AMOY_RPC_URL=https://polygon-amoy-bor-rpc.publicnode.com
   PRIVATE_KEY=your_metamask_private_key_without_0x
   ```
3. Run the automated deployment script:
   ```bash
   npm run deploy:amoy
   ```
*The script will deploy the contract to Polygon Amoy and automatically update `frontend/src/contracts/PatentRegistry.json` and `.env`.*

---

## 🎬 3-Step Live Presentation Demo Walkthrough

Use this exact scenario during your project presentation or defense:

### Step 1: Inventor Registers Patent
1. In MetaMask, connect **Account 1** (The Inventor).
2. Go to **"Register Patent"** page:
   - **Title**: `AI-Based Crop Disease Detection System`
   - **Category**: `Agriculture & AI`
   - **Resale Royalty**: `8%`
   - **Initial Price**: `0.50 POL`
   - **Upload**: Select any sample PDF patent file.
3. Click **"Deploy Patent Registration to Polygon"** and confirm in MetaMask.
4. The patent is registered with ID `PAT-001`, and the document hash is pinned to IPFS!

### Step 2: Primary First Sale (Inventor $\rightarrow$ Company A)
1. In MetaMask, switch to **Account 2** (Company A).
2. Go to **"Marketplace"** and click on `PAT-001`.
3. Note the breakdown: *"Primary Sale: 100% of 0.50 POL goes directly to Inventor"*.
4. Click **"Buy Patent for 0.50 POL"** and confirm.
5. **Result**: Account 1 (Inventor) receives `0.50 POL`. Account 2 (Company A) becomes the legal on-chain owner.

### Step 3: Secondary Resale with Automated Royalty (Company A $\rightarrow$ Company B)
1. While logged in as **Account 2** (Company A), navigate to **"Owner Portfolio"**.
2. Click **"List for Secondary Resale"** on `PAT-001`:
   - Enter resale price: `0.80 POL`.
   - The UI automatically previews the smart contract split:
     - **Inventor Royalty (8%)**: `0.064 POL`
     - **Company A Net Proceeds (92%)**: `0.736 POL`
3. Click **"Confirm Listing"**.
4. In MetaMask, switch to **Account 3** (Company B).
5. Open `PAT-001` in the Marketplace and click **"Buy Patent for 0.80 POL"**.
6. **The Magic Moment**:
   - The smart contract automatically transfers **`0.064 POL`** directly to **Account 1 (Inventor)** without any action from them!
   - The smart contract transfers **`0.736 POL`** to **Account 2 (Company A)**.
   - **Account 3 (Company B)** receives patent ownership!
7. Visit **"Inventor Dashboard"** with Account 1 to see cumulative royalty earnings, and visit **"Blockchain History"** to inspect the immutable transaction hash!

---

## ⚖️ Project Limitations & Real-World Discussion

When presenting to evaluators, highlight these technical distinctions:
1. **Digital Asset vs. Statutory Patent Law**: Holding the token proves cryptographic ownership and contractual royalty entitlement on-chain, but legal enforcement requires integration with national patent authorities (e.g., USPTO or Indian Patent Office).
2. **Oracle Bridge**: A production version would integrate a Chainlink decentralized oracle or API hook into government patent registries to automatically flag invalidations, expirations, or litigations.
3. **Public IPFS vs. Secret Prior Art**: In a real patent application before filing, documents contain sensitive trade secrets; production systems would use encrypted IPFS (e.g., Lit Protocol or ZK-proofs) until formal publication.

---

## 📁 Repository Structure
```
patentchain/
├── contracts/
│   └── PatentRegistry.sol       # Solidity contract with automated royalty split
├── test/
│   └── PatentRegistry.test.js   # 6 unit tests with 100% pass rate
├── scripts/
│   └── deploy.js                # One-click deployment & frontend ABI sync
├── hardhat.config.js            # Hardhat config with Amoy and Localhost networks
├── backend/
│   ├── index.js                 # Express server with MongoDB connection
│   ├── models/                  # Mongoose schemas: Patent.js & Transaction.js
│   └── routes/                  # REST APIs: /api/patents, /api/transactions, /api/ipfs
└── frontend/
    ├── src/
    │   ├── components/          # Navbar, PatentCard
    │   ├── context/             # Web3Context.jsx (MetaMask & network auto-switch)
    │   ├── pages/               # 7 White-Theme Pages: Landing, Marketplace, Details,
    │   │                        # Register, InventorDashboard, OwnerPortfolio, Ledger
    │   └── utils/               # contract.js (ethers v6) and ipfs.js (Pinata)
    └── tailwind.config.js       # Crisp White/Light theme Tailwind config
```

