# SolPredict — On-Chain Solana Price Prediction dApp

**SolPredict** is a simple Solana dApp (Devnet) that lets users connect Phantom, view live SOL price (USD), predict whether SOL will "Moon" or go "Down", and store predictions on-chain using the Memo program.

## Live demo
(Deploy to GitHub Pages or Vercel and paste link here)

## Features
- Phantom wallet connection (Devnet)
- Live SOL price (CoinGecko)
- On-chain predictions stored as Memo instructions
- Show recent predictions (signature, time, wallet)
- Clean, mobile-friendly UI

## Tech
- HTML, CSS, JavaScript
- @solana/web3.js
- Phantom wallet (Devnet)
- CoinGecko price API

## How to run locally
1. Clone repo
2. Place `index.html`, `app.js`, `style.css`, `README.md` in same folder
3. Open `index.html` with a static server (Live Server in VS Code) or deploy to Vercel/GitHub Pages
4. Install Phantom Browser Extension and switch to **Devnet**
5. Connect and test

## Notes
- Uses Devnet to avoid real funds
- Memo program used for simple on-chain storage (no custom programs required)
