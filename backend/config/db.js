const mongoose = require('mongoose');
const logger = require('./logger');

module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI manquant');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  logger.info('Connexion MongoDB établie');
};

