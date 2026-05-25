// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TimeBank {
    struct Service {
        address provider;
        string title;
        string description;
        uint256 hoursOffered; // time credits offered
        uint256 hoursWanted;  // time credits needed per use
        bool active;
        uint256 createdAt;
    }

    struct Exchange {
        address requester;
        address provider;
        uint256 serviceId;
        uint256 hours;
        bool confirmed;
        uint256 timestamp;
    }

    Service[] public services;
    Exchange[] public exchanges;
    mapping(address => uint256) public timeCredits;
    mapping(address => uint256[]) private myServices;
    mapping(address => uint256[]) private myExchanges;

    function register() external {
        if (timeCredits[msg.sender] == 0) timeCredits[msg.sender] = 5; // starter credits
    }

    function offerService(string calldata title, string calldata description, uint256 hoursOffered, uint256 hoursWanted) external returns (uint256) {
        uint256 id = services.length;
        services.push(Service(msg.sender, title, description, hoursOffered, hoursWanted, true, block.timestamp));
        myServices[msg.sender].push(id);
        return id;
    }

    function request(uint256 serviceId) external {
        Service storage s = services[serviceId];
        require(s.active, "Not active");
        require(s.provider != msg.sender, "Own service");
        require(timeCredits[msg.sender] >= s.hoursWanted, "Insufficient credits");
        timeCredits[msg.sender] -= s.hoursWanted;
        timeCredits[s.provider] += s.hoursWanted;
        uint256 id = exchanges.length;
        exchanges.push(Exchange(msg.sender, s.provider, serviceId, s.hoursWanted, true, block.timestamp));
        myExchanges[msg.sender].push(id);
        myExchanges[s.provider].push(id);
    }

    function getService(uint256 id) external view returns (Service memory) { return services[id]; }
    function getExchange(uint256 id) external view returns (Exchange memory) { return exchanges[id]; }
    function getMyServices() external view returns (uint256[] memory) { return myServices[msg.sender]; }
    function getMyExchanges() external view returns (uint256[] memory) { return myExchanges[msg.sender]; }
    function totalServices() external view returns (uint256) { return services.length; }
}
