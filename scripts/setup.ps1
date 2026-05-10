$ErrorActionPreference = "Stop"

Write-Host "=== AEGIS Protocol Setup ==="

# Check prerequisites
if (-not (Get-Command solana -ErrorAction SilentlyContinue)) {
    Write-Error "solana CLI not found. Install from https://docs.solanalabs.com/cli/install"
    exit 1
}
if (-not (Get-Command anchor -ErrorAction SilentlyContinue)) {
    Write-Error "anchor CLI not found. Install via avm"
    exit 1
}
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    Write-Error "pnpm not found. Install via: npm install -g pnpm"
    exit 1
}

# Generate wallet if not exists
$walletPath = "$env:USERPROFILE\.config\solana\aegis-dev.json"
if (-not (Test-Path $walletPath)) {
    Write-Host "Generating dev wallet..."
    solana-keygen new -o $walletPath --no-bip39-passphrase
}

solana config set --url devnet
solana config set --keypair $walletPath

Write-Host "Installing Node dependencies..."
pnpm install

Write-Host "Building Anchor program..."
anchor build

Write-Host "=== Setup complete ==="
Write-Host "Wallet: $walletPath"
solana address -k $walletPath
