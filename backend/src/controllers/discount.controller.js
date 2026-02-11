/**
 * 🎯 SMART DISCOUNT CONTROLLER
 */

const discountService = require('../services/discount.service');

exports.getDiscountSuggestion = async (req, res) => {
  try {
    const { batchId } = req.params;

    const suggestion =
      await discountService.getDiscountSuggestionForBatch(batchId);

    res.json({
      success: true,
      suggestion
    });

  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};
