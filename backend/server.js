require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const { StatusCodes } = require('http-status-codes');

const connectDB = require('./config/db');
const logger = require('./config/logger');
const errorHandler = require('./middleware/errorHandler');

// Routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const productRoutes = require('./routes/product.routes');
const clientRoutes = require('./routes/client.routes');
const supplierRoutes = require('./routes/supplier.routes');
const invoiceRoutes = require('./routes/invoice.routes');
const reportRoutes = require('./routes/report.routes');

const app = express();

// --- Sécurité & middlewares globaux ---
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" }}));

const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: function(origin, cb) {
    if (!origin || corsOrigins.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.query) mongoSanitize.sanitize(req.query);
  if (req.params) mongoSanitize.sanitize(req.params);
  next();
});
app.use(hpp());
app.use(compression());

// Logs http
app.use(morgan('combined', { stream: { write: (msg) => logger.http(msg.trim()) } }));

// Rate limits
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Trop de tentatives, réessayez plus tard.'
});
app.use('/api/v1/auth', authLimiter);

const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200
});
app.use(generalLimiter);

// --- Routes API ---
app.get('/health', (req, res) => res.status(StatusCodes.OK).json({ status: 'ok', ts: Date.now() }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/clients', clientRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/invoices', invoiceRoutes);
app.use('/api/v1/reports', reportRoutes);

// 404
app.use((req, res) => res.status(StatusCodes.NOT_FOUND).json({ message: 'Route non trouvée' }));

// Error handler centralisé
app.use(errorHandler);

// --- Démarrage ---
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => logger.info(`API Business GROWTH lancée sur le port ${PORT}`));
}).catch((err) => {
  logger.error('Impossible de démarrer le serveur', { err });
  process.exit(1);
});

