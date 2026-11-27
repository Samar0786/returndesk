const { AppError } = require('../errors/AppError');

function notFoundHandler(req, _res, next) {
  next(
    AppError.notFound(
      `Route ${req.method} ${req.originalUrl} does not exist.`,
      'ROUTE_NOT_FOUND'
    )
  );
}

function errorHandler(err, _req, res, _next) {
  // 1. Operational domain errors thrown intentionally by our services/controllers
  if (err instanceof AppError) {
    const payload = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.details !== undefined) {
      payload.error.details = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  // 2. Malformed JSON request body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains malformed JSON.',
      },
    });
  }

  // 3. Zod validation errors (uses err.issues for Zod v3 & v4 compatibility)
  if (err && err.name === 'ZodError' && Array.isArray(err.issues)) {
    const details = err.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : 'body',
      message: issue.message,
    }));

    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: details[0]?.message || 'Request validation failed.',
        details,
      },
    });
  }

  // 4. PostgreSQL constraint fallbacks (defense-in-depth for race conditions)
  if (err && typeof err.code === 'string') {
    if (
      err.code === '23505' &&
      err.constraint === 'uq_live_request_per_order_item'
    ) {
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_LIVE_REQUEST',
          message:
            'A live return request already exists for this order and item. Close or reject it before creating another.',
        },
      });
    }

    if (err.code === '22P02') {
      return res.status(400).json({
        error: {
          code: 'INVALID_IDENTIFIER',
          message: 'One or more parameters have an invalid format.',
        },
      });
    }

    if (err.code === '23514') {
      return res.status(422).json({
        error: {
          code: 'CONSTRAINT_VIOLATION',
          message: 'The requested change violates a database integrity rule.',
        },
      });
    }
  }

  // 5. Unexpected server error (log internally, never leak stack traces)
  console.error('Unhandled server error:', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal error occurred.',
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};