#!/usr/bin/env bash
set -euo pipefail

echo "=== AEGIS Protocol Setup ==="

# Check prerequisites
command -v solana >/dev/null 2>&1 || { echo "Error: solana CLI not found. Install from https://docs.solanalabs.com/cli/install"; exit 1; }
command -v anchor >/dev/null 2>&1 || { echo "Error: anchor CLI not found. Install via avm: cargo install --git https://github.com/coral-xyz/anchor avm && avm install 0.30.1"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "Error: pnpm not found. Install via: npm install -g pnpm"; exit 1; }

# Generate wallet if not exists
WALLET_PATH="$HOME/.config/solana/aegis-dev.json"
if [ ! -f "$WALLET_PATH" ]; then
  echo "Generating dev wallet..."
  solana-keygen new -o "$WALLET_PATH" --no-bip39-passphrase
fi

# Set config
solana config set --url devnet
solana config set --keypair "$WALLET_PATH"

# Install dependencies
echo "Installing Node dependencies..."
pnpm install

# Build Anchor program
echo "Building Anchor program..."
anchor build

echo "=== Setup complete ==="
echo "Wallet: $WALLET_PATH"
solana address -k "$WALLET_PATH"
