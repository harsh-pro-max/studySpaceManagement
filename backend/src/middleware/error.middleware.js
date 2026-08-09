import ApiError from "../utils/ApiError.js";

// Catches all errors thrown/passed via next(err) and sends consistent JSON response
const errorMiddleware = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    // Multer errors (e.g. file too large, unexpected field) are client mistakes → 400, not 500
    const isMulterError = error?.name === "MulterError";
    const statusCode = error.statusCode || (isMulterError ? 400 : 500);
    const message = error.message || "Internal Server Error";
    error = new ApiError(statusCode, message, error.errors || []);
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    errors: error.errors,
    ...(process.env.NODE_ENV === "development" ? { stack: error.stack } : {}),
  });
};

export default errorMiddleware;