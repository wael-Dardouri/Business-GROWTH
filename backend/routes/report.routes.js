// backend/routes/report.routes.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/report.controller');

router.use(auth, roles('admin','accountant'));

router.get('/summary', ctrl.validateRange, validate, ctrl.salesSummary);
router.get('/monthly', ctrl.validateRange, validate, ctrl.salesMonthly);
router.get('/by-product', ctrl.validateRange, validate, ctrl.salesByProduct);

module.exports = router;
