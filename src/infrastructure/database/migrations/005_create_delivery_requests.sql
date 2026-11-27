
CREATE TABLE delivery_requests (
    ref_no VARCHAR(15) PRIMARY KEY,
    merchant_ref_no VARCHAR(15) NOT NULL,
    merchant_order_ref_no VARCHAR(100),
    current_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    special_instructions TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_requests_merchant
        FOREIGN KEY (merchant_ref_no)
        REFERENCES merchants(ref_no),

    CONSTRAINT uq_delivery_request_merchant_order
        UNIQUE (merchant_ref_no, merchant_order_ref_no),

    CONSTRAINT chk_delivery_request_status
        CHECK (
            current_status IN (
                'DRAFT',
                'PENDING',
                'PROCESSING',
                'QUOTED',
                'CONFIRMED',
                'CANCELLED',
                'EXPIRED'
            )
        )
);
