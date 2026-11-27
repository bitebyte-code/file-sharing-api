module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.statusCode || (err.name === "MulterError" ? 400 : 500);
  if (err.code === 11000) return res.status(409).json({ success: false, message: "Duplicate value already exists" });
  if (err.name === "ValidationError" || err.name === "CastError" || err.name === "MulterError") {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, message: status === 500 ? "Internal server error" : err.message });
};
