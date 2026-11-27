
CREATE TABLE shipments (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_request_ref_no VARCHAR(15) NOT NULL,
    delivery_quotation_ref_no VARCHAR(15) NOT NULL,
    external_ref_no VARCHAR(150),
    tracking_no VARCHAR(150),
    current_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_BOOKING',
    booked_amount NUMERIC(12,2),
    currency_code VARCHAR(3) NOT NULL DEFAULT 'PHP',
    booked_on TIMESTAMPTZ,
    estimated_pickup_on TIMESTAMPTZ,
    estimated_delivery_on TIMESTAMPTZ,
    actual_pickup_on TIMESTAMPTZ,
    actual_delivery_on TIMESTAMPTZ,
    cancelled_on TIMESTAMPTZ,
    cancellation_reason TEXT,
    raw_response JSONB,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_shipments_request
        FOREIGN KEY (delivery_request_ref_no)
        REFERENCES delivery_requests(ref_no),

    CONSTRAINT fk_shipments_quotation
        FOREIGN KEY (delivery_quotation_ref_no)
        REFERENCES delivery_quotations(ref_no),

    CONSTRAINT chk_shipment_booked_amount
        CHECK (booked_amount IS NULL OR booked_amount >= 0),

    CONSTRAINT chk_shipment_status
        CHECK (
            current_status IN (
                'PENDING_BOOKING',
                'BOOKED',
                'PICKUP_ASSIGNED',
                'PICKED_UP',
                'IN_TRANSIT',
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'FAILED',
                'CANCELLED',
                'RETURNED'
            )
        )
);
