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
  transitionStatusSchema,
  createNoteSchema,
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

router.patch(
  '/:id/status',
  validateParams(uuidParamSchema),
  validateBody(transitionStatusSchema),
  asyncHandler(returnController.transitionStatus)
);

router.delete(
  '/:id',
  validateParams(uuidParamSchema),
  asyncHandler(returnController.removeReturn)
);

router.post(
  '/:id/notes',
  validateParams(uuidParamSchema),
  validateBody(createNoteSchema),
  asyncHandler(returnController.addNote)
);

module.exports = { returnRoutes: router };