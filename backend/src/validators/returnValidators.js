const { z } = require('zod');
const { STATUSES, REASONS, RESOLUTIONS } = require('../constants/returnDesk');

const emptyToUndefined = (value) => {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
};

const optionalPhoneSchema = z.preprocess(
  (value) => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    return value;
  },
  z
    .string()
    .trim()
    .max(40, 'Customer phone must be at most 40 characters.')
    .nullable()
);

const uuidParamSchema = z.object({
  id: z.string().uuid('Return request ID must be a valid UUID.'),
});

const createReturnSchema = z
  .object({
    customer_name: z
      .string()
      .trim()
      .min(1, 'Customer name is required.')
      .max(120, 'Customer name must be at most 120 characters.'),
    customer_email: z
      .string()
      .trim()
      .email('Customer email must be a valid email address.')
      .max(255, 'Customer email must be at most 255 characters.'),
    customer_phone: optionalPhoneSchema.optional().default(null),
    order_number: z
      .string()
      .trim()
      .min(1, 'Order number is required.')
      .max(80, 'Order number must be at most 80 characters.'),
    item_name: z
      .string()
      .trim()
      .min(1, 'Item name is required.')
      .max(200, 'Item name must be at most 200 characters.'),
    quantity: z
      .number()
      .int('Quantity must be a whole number.')
      .min(1, 'Quantity must be at least 1.')
      .max(10000, 'Quantity cannot exceed 10,000.'),
    reason: z.enum(REASONS),
  })
  .strict();

const updateReturnSchema = z
  .object({
    customer_name: z
      .string()
      .trim()
      .min(1, 'Customer name cannot be empty.')
      .max(120, 'Customer name must be at most 120 characters.')
      .optional(),
    customer_email: z
      .string()
      .trim()
      .email('Customer email must be a valid email address.')
      .max(255, 'Customer email must be at most 255 characters.')
      .optional(),
    customer_phone: optionalPhoneSchema.optional(),
    order_number: z
      .string()
      .trim()
      .min(1, 'Order number cannot be empty.')
      .max(80, 'Order number must be at most 80 characters.')
      .optional(),
    item_name: z
      .string()
      .trim()
      .min(1, 'Item name cannot be empty.')
      .max(200, 'Item name must be at most 200 characters.')
      .optional(),
    quantity: z
      .number()
      .int('Quantity must be a whole number.')
      .min(1, 'Quantity must be at least 1.')
      .max(10000, 'Quantity cannot exceed 10,000.')
      .optional(),
    reason: z.enum(REASONS).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one editable field must be provided.',
  });

const transitionStatusSchema = z
  .object({
    status: z.enum(STATUSES),
    resolution: z.enum(RESOLUTIONS).nullable().optional(),
    refund_amount: z
      .number()
      .finite('Refund amount must be a valid number.')
      .refine(
        (val) => Math.abs(val * 100 - Math.round(val * 100)) < 1e-9,
        'Refund amount can have at most 2 decimal places.'
      )
      .nullable()
      .optional(),
  })
  .strict();

const createNoteSchema = z
  .object({
    author_name: z
      .preprocess(
        emptyToUndefined,
        z
          .string()
          .trim()
          .min(1, 'Author name cannot be empty.')
          .max(120, 'Author name must be at most 120 characters.')
          .optional()
      )
      .default('Support Agent'),
    body: z
      .string()
      .trim()
      .min(1, 'Note body is required.')
      .max(2000, 'Note body must be at most 2,000 characters.'),
  })
  .strict();

const SORTABLE_FIELDS = [
  'created_at',
  'updated_at',
  'reference',
  'customer_name',
  'order_number',
  'status',
];

const listReturnsQuerySchema = z.object({
  q: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120, 'Search query is too long.').optional()
  ),
  status: z.preprocess(emptyToUndefined, z.enum(STATUSES).optional()),
  reason: z.preprocess(emptyToUndefined, z.enum(REASONS).optional()),
  sortBy: z.preprocess(
    emptyToUndefined,
    z.enum(SORTABLE_FIELDS).default('created_at')
  ),
  sortOrder: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : undefined),
    z.enum(['asc', 'desc']).default('desc')
  ),
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1, 'Page must be at least 1.').default(1)
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int()
      .min(1, 'Limit must be at least 1.')
      .max(100, 'Limit cannot exceed 100.')
      .default(10)
  ),
});

module.exports = {
  SORTABLE_FIELDS,
  uuidParamSchema,
  createReturnSchema,
  updateReturnSchema,
  transitionStatusSchema,
  createNoteSchema,
  listReturnsQuerySchema,
};