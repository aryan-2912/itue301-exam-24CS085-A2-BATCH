const mongoose = require('mongoose');

async function connectDB(uri) {
  await mongoose.connect(uri);
  console.log('[DB] Connected to MongoDB:', mongoose.connection.name);
}

module.exports = connectDB;
