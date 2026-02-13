const express = require('express');
const router = require('express').Router();
const { authenticate } = require('../middlewares/auth.middleware');

const {
  claimByPasscode,
  claimPurchase,
  getCustomerItems,
  markItemAsUsed,
  getCustomerAlerts,
  setItemReminder
} = require('../controllers/customer.controller');


/* ⏰ Set reminder for item */
router.patch(
  '/items/:id/reminder',
  authenticate,
  setItemReminder
);

/* 🔐 Test / profile route */
router.get('/profile', authenticate, (req, res) => {
  res.json({
    message: 'Protected route accessed',
    user: req.user
  });
});

/* 🧾 Claim purchase using claim code */
router.post('/claim', authenticate, claimPurchase);

/* 🎟️ Claim purchase by 6-digit passcode */
router.post('/claim-by-passcode', authenticate, claimByPasscode);

/* 📦 Get all customer items */
router.get('/items', authenticate, getCustomerItems);

/* ✅ Mark item as USED */
router.patch('/items/:id/use', authenticate, markItemAsUsed);

/* 🔔 Customer alerts */
router.get('/alerts', authenticate, getCustomerAlerts);

module.exports = router;
