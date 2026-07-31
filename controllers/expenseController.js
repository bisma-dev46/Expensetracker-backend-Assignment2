const { readExpenses, writeExpenses } = require('../utils/fileHelper');

const VALID_CATEGORIES = ['food', 'transport', 'shopping', 'utilities', 'health', 'other'];

// GET /api/expenses — all expenses, with optional filters
// Supports: category, search, minAmount, maxAmount (combinable)
exports.getAllExpenses = (req, res) => {
  let expenses = readExpenses();
  const { category, search, minAmount, maxAmount } = req.query;

  if (category) {
    expenses = expenses.filter(expense => expense.category === category);
  }

  if (search) {
    const searchTerm = search.toLowerCase();
    expenses = expenses.filter(expense =>
      expense.title.toLowerCase().includes(searchTerm)
    );
  }

  if (minAmount) {
    expenses = expenses.filter(expense => expense.amount >= Number(minAmount));
  }

  if (maxAmount) {
    expenses = expenses.filter(expense => expense.amount <= Number(maxAmount));
  }

  res.json({
    success: true,
    count: expenses.length,
    data: expenses
  });
};

// GET /api/expenses/stats — spending summary
// IMPORTANT: this route must be registered BEFORE /:id in expenseRoutes.js
exports.getStats = (req, res) => {
  const expenses = readExpenses();

  const totalExpenses = expenses.length;
  const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  const byCategory = {};
  expenses.forEach(expense => {
    if (!byCategory[expense.category]) {
      byCategory[expense.category] = { count: 0, total: 0 };
    }
    byCategory[expense.category].count += 1;
    byCategory[expense.category].total += expense.amount;
  });

  let highestExpense = null;
  let lowestExpense = null;

  if (expenses.length > 0) {
    highestExpense = expenses.reduce((max, expense) =>
      expense.amount > max.amount ? expense : max
    );
    lowestExpense = expenses.reduce((min, expense) =>
      expense.amount < min.amount ? expense : min
    );
  }

  res.json({
    success: true,
    data: {
      totalExpenses,
      totalAmount,
      byCategory,
      highestExpense: highestExpense
        ? { title: highestExpense.title, amount: highestExpense.amount }
        : null,
      lowestExpense: lowestExpense
        ? { title: lowestExpense.title, amount: lowestExpense.amount }
        : null
    }
  });
};

// GET /api/expenses/export — downloadable CSV of all expenses
// IMPORTANT: this route must be registered BEFORE /:id in expenseRoutes.js
exports.exportExpenses = (req, res) => {
  const expenses = readExpenses();

  const headers = ['id', 'title', 'amount', 'category', 'date', 'description', 'createdAt'];

  // Escapes a value for safe CSV output (wraps in quotes if it contains a comma, quote, or newline)
  const escapeCsvValue = (value) => {
    const stringValue = String(value ?? '');
    if (/[",\n]/.test(stringValue)) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  const rows = expenses.map(expense =>
    headers.map(header => escapeCsvValue(expense[header])).join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="expenses.csv"');
  res.status(200).send(csvContent);
};

// GET /api/expenses/:id
exports.getExpenseById = (req, res) => {
  const id = parseInt(req.params.id);
  const expenses = readExpenses();
  const expense = expenses.find(item => item.id === id);

  if (!expense) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }

  res.json({ success: true, data: expense });
};

// POST /api/expenses
exports.createExpense = (req, res) => {
  const { title, amount, category, description, date } = req.body;

  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({
      success: false,
      message: `Category must be one of: ${VALID_CATEGORIES.join(', ')}`
    });
  }

  const expenses = readExpenses();

  const newExpense = {
    id: Date.now(),
    title,
    amount: Number(amount),
    category,
    date: date || new Date().toISOString().split('T')[0],
    description: description || '',
    createdAt: new Date().toISOString()
  };

  expenses.push(newExpense);
  writeExpenses(expenses);

  res.status(201).json({ success: true, data: newExpense });
};

// PUT /api/expenses/:id
exports.updateExpense = (req, res) => {
  const id = parseInt(req.params.id);
  const expenses = readExpenses();
  const index = expenses.findIndex(item => item.id === id);

  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }

  // id and createdAt must never be overwritten
  const { id: ignoredId, createdAt: ignoredCreatedAt, ...updates } = req.body;

  expenses[index] = { ...expenses[index], ...updates };
  writeExpenses(expenses);

  res.json({ success: true, data: expenses[index] });
};

// DELETE /api/expenses/:id
exports.deleteExpense = (req, res) => {
  const id = parseInt(req.params.id);
  const expenses = readExpenses();
  const exists = expenses.find(item => item.id === id);

  if (!exists) {
    return res.status(404).json({ success: false, message: 'Expense not found' });
  }

  const remaining = expenses.filter(item => item.id !== id);
  writeExpenses(remaining);

  res.json({ success: true, message: 'Expense deleted successfully' });
};
