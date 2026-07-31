const express = require('express');
const router = express.Router();
const controller = require('../controllers/expenseController');
const validate = require('../middleware/validate');

// IMPORTANT: /stats and /export must come BEFORE /:id
// otherwise Express treats "stats"/"export" as an :id parameter
router.get('/stats', controller.getStats);
router.get('/export', controller.exportExpenses);

router.get('/', controller.getAllExpenses);
router.get('/:id', controller.getExpenseById);
router.post('/', validate('title', 'amount', 'category'), controller.createExpense);
router.put('/:id', controller.updateExpense);
router.delete('/:id', controller.deleteExpense);

module.exports = router;
