// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TipRing {
    struct Creator {
        address addr;
        string name;
        string bio;
        uint256 totalReceived;
        uint256 tipCount;
        bool registered;
        uint256 createdAt;
    }

    struct Tip {
        address from;
        address to;
        uint256 amount;
        string message;
        uint256 timestamp;
    }

    mapping(address => Creator) public creators;
    address[] public creatorList;
    Tip[] public tips;
    mapping(address => uint256[]) private sentTips;
    mapping(address => uint256[]) private receivedTips;

    function register(string calldata name, string calldata bio) external {
        require(!creators[msg.sender].registered, "Already registered");
        creators[msg.sender] = Creator(msg.sender, name, bio, 0, 0, true, block.timestamp);
        creatorList.push(msg.sender);
    }

    function tip(address creator, string calldata message) external payable {
        require(creators[creator].registered, "Not a creator");
        require(msg.value > 0, "Amount required");
        uint256 id = tips.length;
        tips.push(Tip(msg.sender, creator, msg.value, message, block.timestamp));
        sentTips[msg.sender].push(id);
        receivedTips[creator].push(id);
        creators[creator].totalReceived += msg.value;
        creators[creator].tipCount++;
        payable(creator).transfer(msg.value);
    }

    function getCreator(address addr) external view returns (Creator memory) { return creators[addr]; }
    function getTopCreators(uint256 count) external view returns (Creator[] memory) {
        uint256 n = count > creatorList.length ? creatorList.length : count;
        Creator[] memory result = new Creator[](n);
        for (uint256 i = 0; i < n; i++) result[i] = creators[creatorList[i]];
        return result;
    }
    function getMySentTips() external view returns (uint256[] memory) { return sentTips[msg.sender]; }
    function getMyReceivedTips() external view returns (uint256[] memory) { return receivedTips[msg.sender]; }
    function totalCreators() external view returns (uint256) { return creatorList.length; }
    function totalTips() external view returns (uint256) { return tips.length; }
}
