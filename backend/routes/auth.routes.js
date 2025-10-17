// backend/routes/auth.routes.js
const router = require('express').Router();
const validate = require('../middleware/validate');
const authMiddleware = require('../middleware/auth');
const ctrl = require('../controllers/auth.controller');

router.post('/register', ctrl.validateRegister, validate, ctrl.register);
router.post('/login', ctrl.validateLogin, validate, ctrl.login);
router.get('/me', authMiddleware, ctrl.me);

module.exports = router;
