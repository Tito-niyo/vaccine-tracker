const { ethers } = require("ethers");
const client = require("prom-client");
const express = require("express");

// 1. Prometheus Metrics Setup
const registry = new client.Registry();

// Temperature gauge for vaccine shipments
const tempGauge = new client.Gauge({
  name: 'shipment_temperature_celsius',
  help: 'Current temperature of the tracked vaccine shipment',
  registers: [registry],
});

// Block time metrics
const blockTimeGauge = new client.Gauge({
  name: 'ethereum_block_time_seconds',
  help: 'Time between blocks in seconds',
  registers: [registry],
});

// Gas price metrics
const gasPriceGauge = new client.Gauge({
  name: 'ethereum_gas_price_gwei',
  help: 'Current gas price in Gwei',
  registers: [registry],
});

// Revert tracking metrics
const revertCounter = new client.Counter({
  name: 'shipment_reverts_total',
  help: 'Total number of shipment transaction reverts',
  registers: [registry],
});

// 2. Network & Contract Configuration (from environment)
const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"; // Default to deployed proxy

// We only need the read function for state polling
const abi = [
  "function shipmentTemperatures(uint256) public view returns (uint256)"
];

const provider = new ethers.JsonRpcProvider(RPC_URL);
const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);

// Track last block for block time calculation
let lastBlockNumber = null;
let lastBlockTimestamp = null;

// 3. The Monitoring Engine
async function fetchBlockchainData() {
  try {
    // Fetch temperature from contract
    const currentTemp = await contract.shipmentTemperatures(1);
    tempGauge.set(Number(currentTemp));
    
    // Fetch block info for block time metrics
    const block = await provider.getBlock('latest');
    const blockNumber = block.number;
    const blockTimestamp = block.timestamp;
    
    // Calculate block time
    if (lastBlockNumber !== null && lastBlockTimestamp !== null) {
      const blockTime = blockTimestamp - lastBlockTimestamp;
      blockTimeGauge.set(blockTime);
    }
    
    lastBlockNumber = blockNumber;
    lastBlockTimestamp = blockTimestamp;
    
    // Fetch gas price
    const feeData = await provider.getFeeData();
    const gasPriceGwei = Number(feeData.gasPrice) / 1e9;
    gasPriceGauge.set(gasPriceGwei);
    
    console.log(`[${new Date().toLocaleTimeString()}] ✅ MONITORING: Temp=${currentTemp}°C, BlockTime=${blockTimestamp - lastBlockTimestamp}s, Gas=${gasPriceGwei.toFixed(2)}gwei`);
  } catch (err) {
    // Logs the error but keeps the script running
    console.error(`[${new Date().toLocaleTimeString()}] ⚠️ RPC Delay: ${err.shortMessage || err.message || "Network busy"}`);
  }
}

// 4. Automation Strategy
async function start() {
  console.log("--- Vaccine Cold Chain Monitor: ONLINE ---");
  console.log(`Watching Contract: ${CONTRACT_ADDRESS}`);
  console.log(`RPC URL: ${RPC_URL}`);

  // Fetch immediately on startup
  await fetchBlockchainData();

  // Polling Interval: 10 seconds
  setInterval(fetchBlockchainData, 10000); 
}

// 5. Metrics Endpoint for Prometheus
const app = express();
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", registry.contentType);
  res.send(await registry.metrics());
});

const PORT = process.env.PORT || 9000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Exporter serving metrics at http://localhost:${PORT}/metrics`);
  start();
});