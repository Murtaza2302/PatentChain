const { expect } = require("chai");
const { ethers } = require("hardhat");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("PatentRegistry — Resale Royalty Smart Contract", function () {
  let patentRegistry;
  let inventor, buyerA, buyerB, buyerC;

  beforeEach(async function () {
    [inventor, buyerA, buyerB, buyerC] = await ethers.getSigners();

    const PatentRegistryFactory = await ethers.getContractFactory("PatentRegistry");
    patentRegistry = await PatentRegistryFactory.deploy();
    await patentRegistry.waitForDeployment();
  });

  describe("1. Patent Registration", function () {
    it("Should register a new patent with correct metadata, pricing, and 8% royalty", async function () {
      const initialPrice = ethers.parseEther("5.0"); // 5 ETH
      const royaltyPercent = 8; // 8%

      const tx = await patentRegistry.connect(inventor).registerPatent(
        "AI-Based Crop Disease Detection System",
        "Deep convolutional neural network for hyperspectral foliar disease classification.",
        "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
        "Agriculture & AI",
        initialPrice,
        royaltyPercent
      );

      await expect(tx)
        .to.emit(patentRegistry, "PatentRegistered")
        .withArgs(
          1,
          "PAT-001",
          "AI-Based Crop Disease Detection System",
          "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
          inventor.address,
          initialPrice,
          royaltyPercent,
          anyValue
        );

      const patent = await patentRegistry.getPatent(1);
      expect(patent.patentCode).to.equal("PAT-001");
      expect(patent.inventor).to.equal(inventor.address);
      expect(patent.currentOwner).to.equal(inventor.address);
      expect(patent.originalPrice).to.equal(initialPrice);
      expect(patent.currentPrice).to.equal(initialPrice);
      expect(patent.royaltyPercent).to.equal(8);
      expect(patent.forSale).to.be.false; // Pending approval
      expect(patent.status).to.equal(0); // 0 = PENDING
    });

    it("Should reject invalid royalty rates (> 50% or 0%)", async function () {
      await expect(
        patentRegistry.connect(inventor).registerPatent(
          "Invalid Patent",
          "Desc",
          "QmCID",
          "Tech",
          ethers.parseEther("1.0"),
          0
        )
      ).to.be.revertedWith("Royalty must be between 1% and 50%");

      await expect(
        patentRegistry.connect(inventor).registerPatent(
          "Invalid Patent 2",
          "Desc",
          "QmCID",
          "Tech",
          ethers.parseEther("1.0"),
          55
        )
      ).to.be.revertedWith("Royalty must be between 1% and 50%");
    });
  });

  describe("2. First Primary Sale (Inventor -> Buyer A)", function () {
    beforeEach(async function () {
      await patentRegistry.connect(inventor).registerPatent(
        "AI-Based Crop Disease Detection System",
        "Desc",
        "QmCID",
        "Agriculture",
        ethers.parseEther("5.0"),
        8
      );
      // Examiner approves patent for sale
      await patentRegistry.setPatentStatus(1, 1);
    });

    it("Should transfer ownership to Buyer A and pay 100% of purchase price to Inventor", async function () {
      const price = ethers.parseEther("5.0");
      const inventorInitialBal = await ethers.provider.getBalance(inventor.address);

      // Buyer A buys patent
      await expect(
        patentRegistry.connect(buyerA).buyPatent(1, { value: price })
      )
        .to.emit(patentRegistry, "PatentSold")
        .withArgs(
          1,
          "PAT-001",
          inventor.address,
          buyerA.address,
          inventor.address,
          price,
          0, // 0 royalty for primary first sale
          price, // 100% proceeds to inventor
          false, // isResale = false
          anyValue
        );

      const inventorFinalBal = await ethers.provider.getBalance(inventor.address);
      expect(inventorFinalBal - inventorInitialBal).to.equal(price);

      // Verify Buyer A is new current owner and item is delisted until relisted
      const patent = await patentRegistry.getPatent(1);
      expect(patent.currentOwner).to.equal(buyerA.address);
      expect(patent.forSale).to.be.false;
      expect(patent.resaleCount).to.equal(0);
    });
  });

  describe("3. Secondary Resale #1 (Buyer A -> Buyer B)", function () {
    beforeEach(async function () {
      // Register
      await patentRegistry.connect(inventor).registerPatent(
        "AI-Based Crop Disease Detection System",
        "Desc",
        "QmCID",
        "Agriculture",
        ethers.parseEther("5.0"),
        8 // 8% royalty
      );
      await patentRegistry.setPatentStatus(1, 1); // Examiner approves
      // First sale to Buyer A
      await patentRegistry.connect(buyerA).buyPatent(1, { value: ethers.parseEther("5.0") });
    });

    it("Should automatically divide payment: 8% royalty to Inventor and 92% to Seller (Buyer A)", async function () {
      const resalePrice = ethers.parseEther("8.0"); // 8 ETH
      const expectedRoyalty = ethers.parseEther("0.64"); // 8% of 8 = 0.64 ETH
      const expectedSellerProceeds = ethers.parseEther("7.36"); // 92% of 8 = 7.36 ETH

      // Buyer A lists patent for 8 ETH
      await patentRegistry.connect(buyerA).listForSale(1, resalePrice);

      const inventorBalBefore = await ethers.provider.getBalance(inventor.address);
      const buyerABalBefore = await ethers.provider.getBalance(buyerA.address);

      // Buyer B buys from Buyer A
      await expect(
        patentRegistry.connect(buyerB).buyPatent(1, { value: resalePrice })
      )
        .to.emit(patentRegistry, "PatentSold")
        .withArgs(
          1,
          "PAT-001",
          buyerA.address,
          buyerB.address,
          inventor.address,
          resalePrice,
          expectedRoyalty,
          expectedSellerProceeds,
          true, // isResale = true
          anyValue
        );

      const inventorBalAfter = await ethers.provider.getBalance(inventor.address);
      const buyerABalAfter = await ethers.provider.getBalance(buyerA.address);

      // Check Inventor received exactly 0.64 ETH without doing anything
      expect(inventorBalAfter - inventorBalBefore).to.equal(expectedRoyalty);

      // Check Seller (Buyer A) received 7.36 ETH
      expect(buyerABalAfter - buyerABalBefore).to.equal(expectedSellerProceeds);

      // Check Buyer B is new owner
      const patent = await patentRegistry.getPatent(1);
      expect(patent.currentOwner).to.equal(buyerB.address);
      expect(patent.resaleCount).to.equal(1);
      expect(patent.totalRoyaltyPaid).to.equal(expectedRoyalty);
    });
  });

  describe("4. Secondary Resale #2 (Buyer B -> Buyer C)", function () {
    beforeEach(async function () {
      // 1. Register
      await patentRegistry.connect(inventor).registerPatent(
        "AI-Based Crop Disease Detection System",
        "Desc",
        "QmCID",
        "Agriculture",
        ethers.parseEther("5.0"),
        8
      );
      await patentRegistry.setPatentStatus(1, 1); // Examiner approves
      // 2. First sale to Buyer A (5 ETH)
      await patentRegistry.connect(buyerA).buyPatent(1, { value: ethers.parseEther("5.0") });
      // 3. Resale #1 to Buyer B (8 ETH)
      await patentRegistry.connect(buyerA).listForSale(1, ethers.parseEther("8.0"));
      await patentRegistry.connect(buyerB).buyPatent(1, { value: ethers.parseEther("8.0") });
    });

    it("Should pay Inventor royalty for the 2nd time (8% of 12 ETH = 0.96 ETH) to original inventor", async function () {
      const resalePrice2 = ethers.parseEther("12.0"); // 12 ETH
      const expectedRoyalty2 = ethers.parseEther("0.96"); // 8% of 12 = 0.96 ETH
      const expectedSellerProceeds2 = ethers.parseEther("11.04"); // 92% of 12 = 11.04 ETH

      // Buyer B lists for 12 ETH
      await patentRegistry.connect(buyerB).listForSale(1, resalePrice2);

      const inventorBalBefore = await ethers.provider.getBalance(inventor.address);
      const buyerBBalBefore = await ethers.provider.getBalance(buyerB.address);

      // Buyer C buys from Buyer B
      await patentRegistry.connect(buyerC).buyPatent(1, { value: resalePrice2 });

      const inventorBalAfter = await ethers.provider.getBalance(inventor.address);
      const buyerBBalAfter = await ethers.provider.getBalance(buyerB.address);

      // Inventor received second royalty payment
      expect(inventorBalAfter - inventorBalBefore).to.equal(expectedRoyalty2);
      expect(buyerBBalAfter - buyerBBalBefore).to.equal(expectedSellerProceeds2);

      const patent = await patentRegistry.getPatent(1);
      expect(patent.currentOwner).to.equal(buyerC.address);
      expect(patent.resaleCount).to.equal(2);
      // Total cumulative royalty: 0.64 + 0.96 = 1.60 ETH
      expect(patent.totalRoyaltyPaid).to.equal(ethers.parseEther("1.60"));
    });
  });

  describe("5. Provenance & Ownership Chain Audit", function () {
    it("Should preserve the complete chain of ownership from Inventor -> Buyer A -> Buyer B", async function () {
      await patentRegistry.connect(inventor).registerPatent(
        "AI-Based Crop Disease Detection System",
        "Desc",
        "QmCID",
        "Agriculture",
        ethers.parseEther("1.0"),
        10
      );
      await patentRegistry.setPatentStatus(1, 1); // Examiner approves

      await patentRegistry.connect(buyerA).buyPatent(1, { value: ethers.parseEther("1.0") });
      await patentRegistry.connect(buyerA).listForSale(1, ethers.parseEther("2.0"));
      await patentRegistry.connect(buyerB).buyPatent(1, { value: ethers.parseEther("2.0") });

      const chain = await patentRegistry.getOwnershipHistory(1);
      expect(chain.length).to.equal(3);
      expect(chain[0]).to.equal(inventor.address);
      expect(chain[1]).to.equal(buyerA.address);
      expect(chain[2]).to.equal(buyerB.address);

      const history = await patentRegistry.getSaleHistory(1);
      expect(history.length).to.equal(2);
      expect(history[0].isResale).to.be.false;
      expect(history[1].isResale).to.be.true;
    });
  });
});
