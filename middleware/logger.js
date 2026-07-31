const logger = (req, res, next) => {
  const time = new Date().toISOString();
  const method = req.method.padEnd(6);
  console.log(`[${time}] ${method} ${req.url}`);
  next();
};

module.exports = logger;
