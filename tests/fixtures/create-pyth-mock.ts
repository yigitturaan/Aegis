import { createMockPythPriceUpdateData } from "../utils";
import * as fs from "fs";
import * as path from "path";

// Mock SOL/USD price feed
const feedId = Buffer.alloc(32, 0xab);
const price = 14800000000n; // $148.00
const conf = 1000n;
const exponent = -8;
const publishTime = BigInt(Math.floor(Date.now() / 1000));

const data = createMockPythPriceUpdateData(feedId, price, conf, exponent, publishTime);

// Pyth Receiver Program ID
const PYTH_OWNER = "rec5EKMGg6MxZYaMdyBfgwp4d5rB9T1VQH5pJv5LtFJ";

// Fixed pubkey for test pyth account
const PYTH_ACCOUNT_PUBKEY = "PythMock1111111111111111111111111111111111111";

const accountJson = {
  pubkey: PYTH_ACCOUNT_PUBKEY,
  account: {
    lamports: 10_000_000, // 0.01 SOL rent
    data: [data.toString("base64"), "base64"],
    owner: PYTH_OWNER,
    executable: false,
    rentEpoch: 0,
    space: data.length,
  },
};

const outPath = path.join(__dirname, "pyth-mock.json");
fs.writeFileSync(outPath, JSON.stringify(accountJson, null, 2));
console.log(`Written mock Pyth account to ${outPath}`);
console.log(`Account pubkey: ${PYTH_ACCOUNT_PUBKEY}`);
console.log(`Data length: ${data.length} bytes`);
