const router = require('express').Router();
const productController = require('../controllers/product.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.post('/barcode', authenticate, productController.addOrGetProductByBarcode);

module.exports = router;
