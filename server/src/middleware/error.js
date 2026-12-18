export function notFound(req, res, next) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map(e => e.message).join(', '); }
  if (err.code === 11000) { status = 409; message = 'An account with this email already exists'; }
  if (err.name === 'CastError') { status = 400; message = 'Invalid resource identifier'; }
  if (err.name === 'MulterError') {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Attachment exceeds the 5 MB limit' : 'Invalid attachment upload';
  }
  if (process.env.NODE_ENV !== 'production') console.error(err);
  res.status(status).json({ success: false, message });
}
