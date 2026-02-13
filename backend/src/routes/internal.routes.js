const express = require('express');
const router = express.Router();
const { dbSchemaCheck } = require('../controllers/internal.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.get('/db-check', authenticate, dbSchemaCheck);

module.exports = router;
