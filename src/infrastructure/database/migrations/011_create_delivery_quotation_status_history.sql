
CREATE TABLE delivery_quotation_status_history (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_quotation_ref_no VARCHAR(15) NOT NULL,
    status VARCHAR(30) NOT NULL,
    remarks TEXT,
    changed_by_type VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    changed_by_ref VARCHAR(100),
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_quotation_status_history_quotation
        FOREIGN KEY (delivery_quotation_ref_no)
        REFERENCES delivery_quotations(ref_no),

    CONSTRAINT chk_delivery_quotation_history_status
        CHECK (
            status IN (
                'RECEIVED',
                'SELECTED',
                'REJECTED',
                'EXPIRED',
                'FAILED'
            )
        ),

    CONSTRAINT chk_delivery_quotation_history_actor
        CHECK (
            changed_by_type IN (
                'SYSTEM',
                'BUYER',
                'ADMIN'
            )
        )
);
