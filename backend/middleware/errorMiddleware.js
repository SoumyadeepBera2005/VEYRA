function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'File is too large. Maximum allowed size is 5 MB.' });
  }
  const status = err.statusCode || 500;
  // Avoid leaking internal database hostnames/SQL errors to clients
  const safeMessage =
    status >= 500 ? 'Something went wrong on the server. Please try again.' : err.message;
  return res.status(status).json({
    message: safeMessage,
  });
}

module.exports = { notFoundHandler, errorHandler };
