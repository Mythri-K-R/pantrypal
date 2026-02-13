const router = require('express').Router();
const controller = require('../controllers/retailer.controller');
const discountController = require('../controllers/discount.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

/**
 * 📦 Add stock (existing)
 */
router.post(
  '/add-stock',
  authenticate,
  authorize('RETAILER'),
  controller.addStock
);

/**
 * 💸 Get smart discount suggestion for a batch
 */
router.get(
  '/discount/:batchId',
  authenticate,
  authorize('RETAILER'),
  discountController.getDiscountSuggestion
);

/**
 * 💸 Get discount suggestions for all batches of a product (by barcode)
 */
router.get(
  '/discounts-by-barcode/:barcode',
  authenticate,
  authorize('RETAILER'),
  discountController.getDiscountsByBarcode
);

module.exports = router;
