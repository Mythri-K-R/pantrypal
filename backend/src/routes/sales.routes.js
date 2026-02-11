const express = require('express');
const router = express.Router();

const { createSale } = require('../controllers/sales.controller');
const { authenticate } = require('../middlewares/auth.middleware');

console.log('DEBUG createSale type:', typeof createSale);
console.log('DEBUG authenticate type:', typeof authenticate);

router.post('/', authenticate, createSale);

module.exports = router;
