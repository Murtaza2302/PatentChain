const { ethers } = require('ethers');

async function main() {
  const targetAddress = process.argv[2] || '0x3f0e261e5a8e1092f3501edd49aaa3b28aaf5180';
  const amountEth = process.argv[3] || '100.0';

  console.log(`💸 Funding ${targetAddress} with ${amountEth} ETH on Localhost...`);

  const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
  const funder = new ethers.Wallet(
    '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
    provider
  );

  const tx = await funder.sendTransaction({
    to: targetAddress,
    value: ethers.parseEther(amountEth)
  });
  await tx.wait();

  const balance = await provider.getBalance(targetAddress);
  console.log(`✅ Success! New Balance of ${targetAddress}: ${ethers.formatEther(balance)} ETH`);
}

main().catch(console.error);

