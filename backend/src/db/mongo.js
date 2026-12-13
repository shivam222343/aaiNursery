const dns = require('dns');
const mongoose = require('mongoose');
const config = require('../config/env');

let isConnected = false;

function ensureReliableDns() {
  const servers = dns.getServers();
  if (!servers.length || servers.every((ip) => ip === '127.0.0.1' || ip === '::1')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

async function connectMongoDB() {
  if (isConnected) return mongoose.connection;

  ensureReliableDns();
  mongoose.set('strictQuery', true);
  try {
    const conn = await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 10000,
      family: 4,
    });
    isConnected = true;
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
    return conn.connection;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    throw error;
  }
}

function getMongoStatus() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectMongoDB, getMongoStatus };
