
CREATE TABLE courier_operations (
    ref_no VARCHAR(15) PRIMARY KEY,
    shipment_ref_no VARCHAR(15) NOT NULL,
    operation_type VARCHAR(20) NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL,
    processing_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    attempt_count INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    next_attempt_on TIMESTAMPTZ,
    request_payload JSONB NOT NULL,
    response_payload JSONB,
    error_message TEXT,
    started_on TIMESTAMPTZ,
    completed_on TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_courier_operations_shipment
        FOREIGN KEY (shipment_ref_no)
        REFERENCES shipments(ref_no),

    CONSTRAINT uq_courier_operations_idempotency
        UNIQUE (idempotency_key),

    CONSTRAINT uq_courier_operations_shipment_type
        UNIQUE (shipment_ref_no, operation_type),

    CONSTRAINT chk_courier_operations_type
        CHECK (operation_type IN ('BOOK', 'CANCEL')),

    CONSTRAINT chk_courier_operations_status
        CHECK (
            processing_status IN (
                'PENDING',
                'PROCESSING',
                'RETRYABLE',
                'SUCCEEDED',
                'FAILED',
                'RECONCILIATION_REQUIRED'
            )
        ),

    CONSTRAINT chk_courier_operations_attempt_count
        CHECK (attempt_count >= 0),

    CONSTRAINT chk_courier_operations_max_attempts
        CHECK (max_attempts > 0)
);

CREATE INDEX idx_courier_operations_status_next_attempt
ON courier_operations(processing_status, next_attempt_on);

CREATE INDEX idx_courier_operations_shipment
ON courier_operations(shipment_ref_no);

CREATE INDEX idx_courier_operations_created_on
ON courier_operations(created_on);
