const router = require('express').Router();
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/user.controller');

router.use(auth);

router.get('/', roles('admin'), ctrl.list);
router.post('/', roles('admin'), ctrl.validateCreate, validate, ctrl.create);
router.get('/:id', roles('admin'), ctrl.validateId, validate, ctrl.get);
router.delete('/:id', roles('admin'), ctrl.validateId, validate, ctrl.remove);

module.exports = router;
