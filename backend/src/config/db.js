const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ngo_management';
  const isAtlas = uri.includes('mongodb+srv://') || uri.includes('mongodb.net');

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isAtlas ? 15000 : 2500,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    if (isAtlas) {
      console.error(`MongoDB Atlas connection failed: ${error.message}`);
      process.exit(1);
    }
    console.warn(`Local MongoDB not reachable (${error.message}). Starting in-memory database for local testing...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      console.log(`MongoDB In-Memory Connected: ${conn.connection.host}`);
    } catch (memErr) {
      console.error(`MongoDB connection error: ${memErr.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
