
CREATE TABLE delivery_request_status_history (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_request_ref_no VARCHAR(15) NOT NULL,
    status VARCHAR(30) NOT NULL,
    remarks TEXT,
    changed_by_type VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    changed_by_ref VARCHAR(100),
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_request_status_history_request
        FOREIGN KEY (delivery_request_ref_no)
        REFERENCES delivery_requests(ref_no),

    CONSTRAINT chk_delivery_request_history_status
        CHECK (
            status IN (
                'DRAFT',
                'PENDING',
                'PROCESSING',
                'QUOTED',
                'CONFIRMED',
                'CANCELLED',
                'EXPIRED'
            )
        ),

    CONSTRAINT chk_delivery_request_history_actor
        CHECK (
            changed_by_type IN (
                'SYSTEM',
                'MERCHANT',
                'BUYER',
                'ADMIN'
            )
        )
);
