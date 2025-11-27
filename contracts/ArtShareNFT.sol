// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ArtShareNFT
 * @dev NFT contract representing unique artworks
 */
contract ArtShareNFT is ERC721URIStorage, Ownable {
    uint256 private _tokenIdCounter;
    mapping(uint256 => address) public artworkOwner; // tokenId => original owner

    event ArtworkMinted(uint256 indexed tokenId, address indexed owner, string ipfsHash);

    constructor() ERC721("ArtShare Artwork", "ARTNFT") Ownable(msg.sender) {}

    /**
     * @dev Mint a new artwork NFT
     * @param to Address to mint the NFT to
     * @param ipfsHash IPFS hash containing artwork metadata
     * @return tokenId The minted token ID
     */
    function mintArtwork(address to, string memory ipfsHash) public onlyOwner returns (uint256) {
        uint256 tokenId = _tokenIdCounter;
        _tokenIdCounter++;
        
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, ipfsHash);
        artworkOwner[tokenId] = to;
        
        emit ArtworkMinted(tokenId, to, ipfsHash);
        return tokenId;
    }

    /**
     * @dev Get the current token ID counter
     */
    function getCurrentTokenId() public view returns (uint256) {
        return _tokenIdCounter;
    }
}

