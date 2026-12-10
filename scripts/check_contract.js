const hre = require("hardhat");

async function main() {
  const contractAddress = require("../frontend/src/contracts/PatentRegistry.json").contractAddress;
  console.log("Checking contract at:", contractAddress);

  try {
    const patentRegistry = await hre.ethers.getContractAt("PatentRegistry", contractAddress);
    const count = await patentRegistry.getTotalPatents();
    console.log("Patents Count on-chain:", count.toString());

    const designated = await patentRegistry.designatedExaminer();
    const designatedRole = await patentRegistry.getUserRole(designated);
    console.log(`Designated Examiner: ${designated} (Role: ${designatedRole.toString()})`);

    for (let i = 1; i <= count; i++) {
      const p = await patentRegistry.getPatent(i);
      console.log(`Patent #${p.id} (${p.patentCode}): title="${p.title}", status=${p.status} (0:PENDING, 1:APPROVED), forSale=${p.forSale}, price=${hre.ethers.formatEther(p.currentPrice)} POL, owner=${p.currentOwner}`);
    }
  } catch (err) {
    console.error("Contract call failed:", err.message);
  }
}

main().catch(console.error);
