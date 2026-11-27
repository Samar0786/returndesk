-- Migration tracking table is managed by migrate.js.
-- This migration builds the core ReturnDesk schema from an empty database.

CREATE SEQUENCE IF NOT EXISTS return_ref_seq START WITH 1001 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS return_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference       VARCHAR(32) NOT NULL UNIQUE DEFAULT ('RET-' || nextval('return_ref_seq')),

  -- Customer & contact details
  customer_name   VARCHAR(120) NOT NULL CHECK (LENGTH(TRIM(customer_name)) > 0),
  customer_email  VARCHAR(255) NOT NULL CHECK (LENGTH(TRIM(customer_email)) > 0),
  customer_phone  VARCHAR(40),

  -- Order & item details
  order_number    VARCHAR(80) NOT NULL CHECK (LENGTH(TRIM(order_number)) > 0),
  item_name       VARCHAR(200) NOT NULL CHECK (LENGTH(TRIM(item_name)) > 0),
  quantity        INTEGER NOT NULL CHECK (quantity > 0),

  -- Return classification & lifecycle
  reason          VARCHAR(40) NOT NULL CHECK (
                    reason IN (
                      'Damaged',
                      'Wrong Item',
                      'Size Issue',
                      'Not As Described',
                      'Changed Mind'
                    )
                  ),
  status          VARCHAR(20) NOT NULL DEFAULT 'Open' CHECK (
                    status IN (
                      'Open',
                      'In Review',
                      'Approved',
                      'Rejected',
                      'Completed'
                    )
                  ),

  -- Approval resolution (Business Rule #2)
  resolution      VARCHAR(20) DEFAULT NULL CHECK (
                    resolution IS NULL OR resolution IN (
                      'Refund',
                      'Replacement',
                      'Store Credit'
                    )
                  ),
  refund_amount   NUMERIC(10, 2) DEFAULT NULL CHECK (
                    refund_amount IS NULL OR refund_amount > 0
                  ),

  -- Timestamps & soft delete (Business Rule #5)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ DEFAULT NULL,

  -- Rule #2: Approved/Completed require a resolution; earlier/Rejected states must not have one
  CONSTRAINT chk_resolution_by_status CHECK (
    (status IN ('Approved', 'Completed') AND resolution IS NOT NULL)
    OR
    (status IN ('Open', 'In Review', 'Rejected') AND resolution IS NULL AND refund_amount IS NULL)
  ),

  -- Rule #2: Refund requires amount > 0; non-Refund must have NULL refund_amount
  CONSTRAINT chk_refund_amount_by_resolution CHECK (
    (resolution = 'Refund' AND refund_amount IS NOT NULL AND refund_amount > 0)
    OR
    (resolution IS DISTINCT FROM 'Refund' AND refund_amount IS NULL)
  ),

  -- Rule #5: Only Open or Rejected requests may be soft-deleted
  CONSTRAINT chk_soft_delete_allowed_status CHECK (
    deleted_at IS NULL OR status IN ('Open', 'Rejected')
  )
);

-- Rule #3: One live request per order + item (case/whitespace normalized)
CREATE UNIQUE INDEX IF NOT EXISTS uq_live_request_per_order_item
  ON return_requests (LOWER(TRIM(order_number)), LOWER(TRIM(item_name)))
  WHERE status NOT IN ('Rejected', 'Completed') AND deleted_at IS NULL;

-- Partial indexes on active (non-deleted) rows for fast server-side filter/sort/page queries
CREATE INDEX IF NOT EXISTS idx_returns_active_status
  ON return_requests (status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_returns_active_reason
  ON return_requests (reason)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_returns_active_created_at
  ON return_requests (created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_returns_active_updated_at
  ON return_requests (updated_at DESC)
  WHERE deleted_at IS NULL;

-- Append-only chronological notes table
CREATE TABLE IF NOT EXISTS request_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  UUID NOT NULL REFERENCES return_requests(id) ON DELETE RESTRICT,
  author_name VARCHAR(120) NOT NULL DEFAULT 'Support Agent' CHECK (LENGTH(TRIM(author_name)) > 0),
  body        TEXT NOT NULL CHECK (LENGTH(TRIM(body)) > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_request_notes_request_created
  ON request_notes (request_id, created_at ASC);