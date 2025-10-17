const router = require('express').Router();
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/client.controller');

router.use(auth);

router.get('/', roles('admin','accountant','sales'), ctrl.list);
router.post('/', roles('admin','accountant','sales'), ctrl.validateCreate, validate, ctrl.create);
router.get('/:id', roles('admin','accountant','sales'), ctrl.validateId, validate, ctrl.get);
router.put('/:id', roles('admin','accountant','sales'), ctrl.validateId, validate, ctrl.update);
router.delete('/:id', roles('admin'), ctrl.validateId, validate, ctrl.remove);

module.exports = router;
