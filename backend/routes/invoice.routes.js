const router = require('express').Router();
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/invoice.controller');

router.use(auth);

router.get('/', roles('admin','accountant','sales'), ctrl.list);
router.post('/', roles('admin','accountant','sales'), ctrl.validateCreate, validate, ctrl.create);
router.get('/:id', roles('admin','accountant','sales'), ctrl.validateId, validate, ctrl.get);
router.put('/:id', roles('admin','accountant'), ctrl.validateId, validate, ctrl.update);

// Nouveau
router.post('/:id/pay', roles('admin','accountant'), ctrl.validatePay, validate, ctrl.pay);
router.put('/:id/status', roles('admin','accountant'), ctrl.validateStatus, validate, ctrl.setStatus);
router.post('/:id/remind', roles('admin','accountant','sales'), ctrl.validateRemind, validate, ctrl.remind);

module.exports = router;
