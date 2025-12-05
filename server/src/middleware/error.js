function errorHandler(err, req, res, _next) {
  console.error(err);
  const status = err.status || 500;
  const msg = err.message || 'Internal Server Error';
  res.status(status).json({ message: msg });
}

module.exports = errorHandler;
  