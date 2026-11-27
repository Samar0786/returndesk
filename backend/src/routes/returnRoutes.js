const express = require('express');
const returnController = require('../controllers/returnController');
const {
  validateParams,
  validateQuery,
  validateBody,
  asyncHandler,
} = require('../middleware/validate');
const {
  uuidParamSchema,
  listReturnsQuerySchema,
  createReturnSchema,
  updateReturnSchema,
} = require('../validators/returnValidators');

const router = express.Router();

router.get(
  '/',
  validateQuery(listReturnsQuerySchema),
  asyncHandler(returnController.listReturns)
);

router.post(
  '/',
  validateBody(createReturnSchema),
  asyncHandler(returnController.createReturn)
);

router.get(
  '/:id',
  validateParams(uuidParamSchema),
  asyncHandler(returnController.getReturnById)
);

router.patch(
  '/:id',
  validateParams(uuidParamSchema),
  validateBody(updateReturnSchema),
  asyncHandler(returnController.updateReturn)
);

module.exports = { returnRoutes: router };