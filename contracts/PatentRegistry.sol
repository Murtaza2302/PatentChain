// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title PatentRegistry
 * @dev Decentralized Patent Ownership & Automated Resale Royalty Management System
 * with Role-Based Access Control (RBAC):
 * - INVENTOR: Registers patents & defines resale royalty
 * - BUYER: Purchases patents & resells on secondary market
 * - ADMIN: Patent Office Examiner who verifies and approves patents before public sale
 */
contract PatentRegistry {

    enum Role { NONE, INVENTOR, BUYER, ADMIN }
    enum PatentStatus { PENDING, APPROVED, REJECTED }

    struct Patent {
        uint256 id;
        string patentCode;       // e.g. "PAT-001"
        string title;
        string description;
        string ipfsCID;          // IPFS document hash (Pinata)
        string category;
        address payable inventor;       // Original creator (never changes)
        address payable currentOwner;   // Updates on every transfer/sale
        uint256 originalPrice;   // In Wei
        uint256 currentPrice;    // Listing price in Wei (0 if not listed)
        uint8 royaltyPercent;    // e.g. 8 for 8% (Max 50%)
        bool forSale;
        uint256 registeredAt;
        uint256 resaleCount;
        uint256 totalRoyaltyPaid;
        PatentStatus status;     // PENDING, APPROVED, REJECTED
    }

    struct SaleRecord {
        uint256 patentId;
        address from;
        address to;
        uint256 price;
        uint256 royaltyPaid;
        uint256 sellerProceeds;
        uint256 timestamp;
        uint256 blockNumber;
        bool isResale;
    }

    address public admin;
    address public designatedExaminer = 0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199;
    uint256 private _patentIdCounter;
    
    // User Address => Role
    mapping(address => Role) public userRoles;

    // patentId => Patent
    mapping(uint256 => Patent) public patents;
    
    // patentId => array of SaleRecords
    mapping(uint256 => SaleRecord[]) public saleHistory;

    // patentId => array of owners in sequence (Provenance chain)
    mapping(uint256 => address[]) public ownershipHistory;

    // Reentrancy lock
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status;

    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }

    modifier onlyAdmin() {
        require(
            msg.sender == admin || 
            msg.sender == designatedExaminer || 
            userRoles[msg.sender] == Role.ADMIN, 
            "Only Patent Examiner/Admin can perform this action"
        );
        _;
    }

    // Events
    event RoleAssigned(address indexed user, Role role, uint256 timestamp);

    event PatentRegistered(
        uint256 indexed id,
        string patentCode,
        string title,
        string ipfsCID,
        address indexed inventor,
        uint256 initialPrice,
        uint8 royaltyPercent,
        uint256 timestamp
    );

    event PatentStatusUpdated(
        uint256 indexed id,
        PatentStatus status,
        address indexed reviewer,
        uint256 timestamp
    );

    event PatentListed(
        uint256 indexed id,
        address indexed owner,
        uint256 price,
        uint256 timestamp
    );

    event PatentListingCanceled(
        uint256 indexed id,
        address indexed owner,
        uint256 timestamp
    );

    event PatentSold(
        uint256 indexed id,
        string patentCode,
        address indexed from,
        address indexed to,
        address inventor,
        uint256 price,
        uint256 royaltyPaid,
        uint256 sellerProceeds,
        bool isResale,
        uint256 timestamp
    );

    constructor() {
        _status = _NOT_ENTERED;
        _patentIdCounter = 0;
        admin = msg.sender;
        userRoles[msg.sender] = Role.ADMIN;
        userRoles[designatedExaminer] = Role.ADMIN;
        emit RoleAssigned(designatedExaminer, Role.ADMIN, block.timestamp);
    }

    /**
     * @dev Set or choose user role
     */
    function setUserRole(Role _role) external {
        require(_role != Role.NONE, "Role cannot be NONE");
        userRoles[msg.sender] = _role;
        emit RoleAssigned(msg.sender, _role, block.timestamp);
    }

    /**
     * @dev Admin can update the designated examiner address
     */
    function setDesignatedExaminer(address _examiner) external onlyAdmin {
        require(_examiner != address(0), "Invalid examiner address");
        designatedExaminer = _examiner;
        userRoles[_examiner] = Role.ADMIN;
        emit RoleAssigned(_examiner, Role.ADMIN, block.timestamp);
    }

    function getUserRole(address _user) external view returns (Role) {
        if ((_user == admin || _user == designatedExaminer) && userRoles[_user] == Role.NONE) {
            return Role.ADMIN;
        }
        return userRoles[_user];
    }

    /**
     * @dev Register a new patent with custom Patent ID / Code onto the blockchain.
     */
    function registerPatent(
        string memory _customCode,
        string memory _title,
        string memory _description,
        string memory _ipfsCID,
        string memory _category,
        uint256 _initialPrice,
        uint8 _royaltyPercent
    ) public returns (uint256) {
        require(bytes(_title).length > 0, "Title is required");
        require(bytes(_ipfsCID).length > 0, "IPFS CID is required");
        require(_royaltyPercent > 0 && _royaltyPercent <= 50, "Royalty must be between 1% and 50%");
        require(_initialPrice > 0, "Initial price must be greater than 0");

        // Auto-assign INVENTOR role if not assigned
        if (userRoles[msg.sender] == Role.NONE) {
            userRoles[msg.sender] = Role.INVENTOR;
            emit RoleAssigned(msg.sender, Role.INVENTOR, block.timestamp);
        }

        _patentIdCounter++;
        uint256 newId = _patentIdCounter;

        string memory pCode = bytes(_customCode).length > 0
            ? _customCode 
            : string(abi.encodePacked("PAT-", _uintToString(newId)));

        Patent storage p = patents[newId];
        p.id = newId;
        p.patentCode = pCode;
        p.title = _title;
        p.description = _description;
        p.ipfsCID = _ipfsCID;
        p.category = _category;
        p.inventor = payable(msg.sender);
        p.currentOwner = payable(msg.sender);
        p.originalPrice = _initialPrice;
        p.currentPrice = _initialPrice;
        p.royaltyPercent = _royaltyPercent;
        p.forSale = false; // Waiting for Examiner approval before public listing
        p.registeredAt = block.timestamp;
        p.resaleCount = 0;
        p.totalRoyaltyPaid = 0;
        p.status = PatentStatus.PENDING; // Starts in PENDING state

        // Initialize ownership chain with original inventor
        ownershipHistory[newId].push(msg.sender);

        emit PatentRegistered(
            newId,
            pCode,
            _title,
            _ipfsCID,
            msg.sender,
            _initialPrice,
            _royaltyPercent,
            block.timestamp
        );

        return newId;
    }

    /**
     * @dev Overload for 6-arg registerPatent (auto-generates "PAT-xxx")
     */
    function registerPatent(
        string memory _title,
        string memory _description,
        string memory _ipfsCID,
        string memory _category,
        uint256 _initialPrice,
        uint8 _royaltyPercent
    ) external returns (uint256) {
        return registerPatent("", _title, _description, _ipfsCID, _category, _initialPrice, _royaltyPercent);
    }

    /**
     * @dev Examiner / Admin approves or updates patent status
     */
    function setPatentStatus(uint256 _patentId, PatentStatus _newStatus) external onlyAdmin {
        Patent storage p = patents[_patentId];
        require(p.id != 0, "Patent does not exist");
        p.status = _newStatus;
        if (_newStatus == PatentStatus.APPROVED) {
            p.forSale = true; // Automatically listed for marketplace trading upon approval
        } else {
            p.forSale = false;
        }
        emit PatentStatusUpdated(_patentId, _newStatus, msg.sender, block.timestamp);
    }

    /**
     * @dev Purchase patent with automated royalty split
     */
    function buyPatent(uint256 _patentId) external payable nonReentrant {
        Patent storage p = patents[_patentId];
        require(p.id != 0, "Patent does not exist");
        require(p.forSale, "Patent is not currently for sale");
        require(p.status == PatentStatus.APPROVED, "Patent must be approved by Examiner before sale");
        require(msg.value >= p.currentPrice, "Insufficient payment sent");
        require(msg.sender != p.currentOwner, "Owner cannot buy their own patent");

        // Auto-assign BUYER role if user is new
        if (userRoles[msg.sender] == Role.NONE) {
            userRoles[msg.sender] = Role.BUYER;
            emit RoleAssigned(msg.sender, Role.BUYER, block.timestamp);
        }

        address payable previousOwner = p.currentOwner;
        address payable inventor = p.inventor;
        uint256 salePrice = p.currentPrice;
        uint256 excess = msg.value - salePrice;

        bool isResale = (previousOwner != inventor);
        uint256 royaltyAmount = 0;
        uint256 sellerProceeds = salePrice;

        if (isResale) {
            royaltyAmount = (salePrice * uint256(p.royaltyPercent)) / 100;
            sellerProceeds = salePrice - royaltyAmount;

            p.resaleCount++;
            p.totalRoyaltyPaid += royaltyAmount;

            (bool royaltySuccess, ) = inventor.call{value: royaltyAmount}("");
            require(royaltySuccess, "Failed to transfer royalty to inventor");

            (bool sellerSuccess, ) = previousOwner.call{value: sellerProceeds}("");
            require(sellerSuccess, "Failed to transfer funds to seller");
        } else {
            (bool inventorSuccess, ) = inventor.call{value: salePrice}("");
            require(inventorSuccess, "Failed to transfer funds to inventor");
        }

        if (excess > 0) {
            (bool refundSuccess, ) = payable(msg.sender).call{value: excess}("");
            require(refundSuccess, "Failed to refund excess payment");
        }

        p.currentOwner = payable(msg.sender);
        p.forSale = false;
        p.currentPrice = 0;

        ownershipHistory[_patentId].push(msg.sender);

        SaleRecord memory record = SaleRecord({
            patentId: _patentId,
            from: previousOwner,
            to: msg.sender,
            price: salePrice,
            royaltyPaid: royaltyAmount,
            sellerProceeds: sellerProceeds,
            timestamp: block.timestamp,
            blockNumber: block.number,
            isResale: isResale
        });
        saleHistory[_patentId].push(record);

        emit PatentSold(
            _patentId,
            p.patentCode,
            previousOwner,
            msg.sender,
            inventor,
            salePrice,
            royaltyAmount,
            sellerProceeds,
            isResale,
            block.timestamp
        );
    }

    function listForSale(uint256 _patentId, uint256 _price) external {
        Patent storage p = patents[_patentId];
        require(p.id != 0, "Patent does not exist");
        require(msg.sender == p.currentOwner, "Only current owner can list for sale");
        require(_price > 0, "Listing price must be greater than 0");

        p.currentPrice = _price;
        p.forSale = true;

        emit PatentListed(_patentId, msg.sender, _price, block.timestamp);
    }

    function cancelListing(uint256 _patentId) external {
        Patent storage p = patents[_patentId];
        require(p.id != 0, "Patent does not exist");
        require(msg.sender == p.currentOwner, "Only current owner can cancel listing");
        require(p.forSale, "Patent is not listed for sale");

        p.forSale = false;
        p.currentPrice = 0;

        emit PatentListingCanceled(_patentId, msg.sender, block.timestamp);
    }

    function getPatent(uint256 _patentId) external view returns (Patent memory) {
        require(patents[_patentId].id != 0, "Patent does not exist");
        return patents[_patentId];
    }

    function getSaleHistory(uint256 _patentId) external view returns (SaleRecord[] memory) {
        return saleHistory[_patentId];
    }

    function getOwnershipHistory(uint256 _patentId) external view returns (address[] memory) {
        return ownershipHistory[_patentId];
    }

    function getTotalPatents() external view returns (uint256) {
        return _patentIdCounter;
    }

    function getAllPatents() external view returns (Patent[] memory) {
        uint256 count = _patentIdCounter;
        Patent[] memory items = new Patent[](count);
        for (uint256 i = 1; i <= count; i++) {
            items[i - 1] = patents[i];
        }
        return items;
    }

    function _uintToString(uint256 v) internal pure returns (string memory) {
        if (v == 0) return "000";
        uint256 digits = 0;
        uint256 temp = v;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer;
        if (digits < 3) {
            uint256 padding = 3 - digits;
            buffer = new bytes(3);
            for (uint256 i = 0; i < padding; i++) {
                buffer[i] = "0";
            }
            temp = v;
            for (uint256 i = 3; i > padding; i--) {
                buffer[i - 1] = bytes1(uint8(48 + (temp % 10)));
                temp /= 10;
            }
        } else {
            buffer = new bytes(digits);
            temp = v;
            while (temp != 0) {
                digits -= 1;
                buffer[digits] = bytes1(uint8(48 + (temp % 10)));
                temp /= 10;
            }
        }
        return string(buffer);
    }
}
