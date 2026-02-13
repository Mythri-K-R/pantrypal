const express = require('express');
const router = express.Router();

const { createSale, getSalesHistory, getSaleDetails } = require('../controllers/sales.controller');
const { authenticate } = require('../middlewares/auth.middleware');

console.log('DEBUG createSale type:', typeof createSale);
console.log('DEBUG authenticate type:', typeof authenticate);

router.post('/', authenticate, createSale);
router.get('/history', authenticate, getSalesHistory);
router.get('/:saleId', authenticate, getSaleDetails);

module.exports = router;
