const router = require('express').Router();
const inventoryController = require('../controllers/inventory.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.post(
  '/batch',
  authenticate,
  authorize('RETAILER'),
  inventoryController.addBatch
);

module.exports = router;
