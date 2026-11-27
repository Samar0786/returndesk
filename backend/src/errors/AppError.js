class AppError extends Error {
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, details, code = 'BAD_REQUEST') {
    return new AppError(400, code, message, details);
  }

  static notFound(message = 'Resource not found.', code = 'NOT_FOUND') {
    return new AppError(404, code, message);
  }

  static conflict(message, details, code = 'CONFLICT') {
    return new AppError(409, code, message, details);
  }

  static unprocessable(message, details, code = 'UNPROCESSABLE_ENTITY') {
    return new AppError(422, code, message, details);
  }
}

module.exports = { AppError };