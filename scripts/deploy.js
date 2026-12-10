const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("----------------------------------------------------");
  console.log("🚀 Deploying PatentRegistry Smart Contract...");
  console.log(`🌐 Network: ${hre.network.name} (Chain ID: ${hre.network.config.chainId})`);

  const signers = await hre.ethers.getSigners();
  if (signers.length === 0) {
    console.error("❌ No deployment account found!");
    console.error("👉 Please add your test wallet private key to .env:");
    console.error("   PRIVATE_KEY=your_private_key_without_0x_prefix");
    console.error("💧 Get free Polygon Amoy test POL at: https://faucet.polygon.technology/");
    process.exit(1);
  }
  const deployer = signers[0];
  console.log(`👤 Deployer Address: ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 Deployer Balance: ${hre.ethers.formatEther(balance)} ETH/POL`);

  // Deploy Contract
  const PatentRegistry = await hre.ethers.getContractFactory("PatentRegistry");
  const patentRegistry = await PatentRegistry.deploy();
  await patentRegistry.waitForDeployment();

  const contractAddress = await patentRegistry.getAddress();
  console.log(`✅ PatentRegistry successfully deployed to: ${contractAddress}`);
  console.log("----------------------------------------------------");

  // Seed initial patents on blockchain for instant testing
  try {
    console.log("🌱 Seeding initial demo patents to blockchain...");
    const tx1 = await patentRegistry.registerPatent(
      "AI-Based Crop Disease Detection System",
      "Convolutional neural network architecture fine-tuned for high-resolution multispectral crop imagery. Detects early foliar blights, rusts, and fungal infections with autonomous geo-tagged pesticide micro-dispensing.",
      "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
      "Agriculture & AI",
      hre.ethers.parseEther("0.50"),
      8
    );
    await tx1.wait();
    console.log("   ✅ Seeded PAT-001 (AI Crop Disease Detection, 8% Royalty)");

    const tx2 = await patentRegistry.registerPatent(
      "Solid-State Battery Fast Charging Protocol",
      "Electrolyte thermal stabilization matrix enabling 80% charge cycles under 6 minutes for electric vehicles.",
      "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
      "Clean Energy",
      hre.ethers.parseEther("1.20"),
      10
    );
    await tx2.wait();
    console.log("   ✅ Seeded PAT-002 (Solid-State Battery, 10% Royalty)");

    const tx3 = await patentRegistry.registerPatent(
      "Zero-Knowledge Biometric Authentication Key",
      "Privacy-preserving cryptographic proof for decentralized passwordless identity verification.",
      "QmZtmD2qt8fJpq3CLDHtaGAs6564RGTjTMjTRTRdP6gAEq",
      "Cybersecurity",
      hre.ethers.parseEther("1.50"),
      7
    );
    await tx3.wait();
    console.log("   ✅ Seeded PAT-003 (ZK Biometrics, 7% Royalty, PENDING REVIEW)");

    // Approve PAT-001 and PAT-002, leave PAT-003 pending for live Examiner demo
    await (await patentRegistry.setPatentStatus(1, 1)).wait();
    await (await patentRegistry.setPatentStatus(2, 1)).wait();
    console.log("   ⚖️ Examiner approved PAT-001 & PAT-002 for Marketplace trading.");
    console.log("   ⏳ PAT-003 left PENDING for live Examiner Console demonstration.");
  } catch (seedErr) {
    console.warn("⚠️ Could not seed sample patents:", seedErr.message);
  }
  console.log("----------------------------------------------------");

  // Save ABI and Address to frontend
  const frontendContractsDir = path.join(__dirname, "..", "frontend", "src", "contracts");
  if (!fs.existsSync(frontendContractsDir)) {
    fs.mkdirSync(frontendContractsDir, { recursive: true });
  }

  const artifact = await hre.artifacts.readArtifact("PatentRegistry");
  const contractData = {
    contractAddress: contractAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    abi: artifact.abi,
  };

  fs.writeFileSync(
    path.join(frontendContractsDir, "PatentRegistry.json"),
    JSON.stringify(contractData, null, 2)
  );
  console.log(`📁 Exported ABI and Contract Address to frontend/src/contracts/PatentRegistry.json`);

  // Update .env file with contract address
  const envPath = path.join(__dirname, "..", ".env");
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, "utf8");
    if (envContent.includes("CONTRACT_ADDRESS=")) {
      envContent = envContent.replace(/CONTRACT_ADDRESS=.*/g, `CONTRACT_ADDRESS=${contractAddress}`);
    } else {
      envContent += `\nCONTRACT_ADDRESS=${contractAddress}`;
    }
    fs.writeFileSync(envPath, envContent);
    console.log(`📝 Updated CONTRACT_ADDRESS in root .env`);
  }

  // Update frontend .env
  const frontendEnvPath = path.join(__dirname, "..", "frontend", ".env");
  const frontendEnvContent = `VITE_CONTRACT_ADDRESS=${contractAddress}\nVITE_CHAIN_ID=${hre.network.config.chainId || 80002}\n`;
  fs.writeFileSync(frontendEnvPath, frontendEnvContent);
  console.log(`📝 Created frontend/.env with VITE_CONTRACT_ADDRESS`);

  console.log("----------------------------------------------------");
  console.log("🎉 Deployment & Frontend Synchronization Complete!");
  console.log("----------------------------------------------------");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });

