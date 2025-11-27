// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ArtShareToken
 * @dev ERC-20 token representing fractional ownership of a specific artwork
 */
contract ArtShareToken is ERC20, Ownable {
    uint256 public artworkId; // Associated artwork ID
    uint256 public constant TOTAL_SUPPLY = 1_000_000 * 10**18; // 1 million tokens per artwork

    event TokensPurchased(address indexed buyer, uint256 amount, uint256 price);

    constructor(
        uint256 _artworkId,
        string memory name,
        string memory symbol,
        address initialOwner
    ) ERC20(name, symbol) Ownable(initialOwner) {
        artworkId = _artworkId;
    }

    /**
     * @dev Mint tokens to a specific address (only owner/main contract can call)
     */
    function mint(address to, uint256 amount) public onlyOwner {
        require(totalSupply() + amount <= TOTAL_SUPPLY, "Exceeds total supply");
        _mint(to, amount);
    }

    /**
     * @dev Burn tokens from a specific address
     */
    function burn(address from, uint256 amount) public onlyOwner {
        _burn(from, amount);
    }
}

