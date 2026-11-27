
CREATE TABLE shipment_status_history (
    ref_no VARCHAR(15) PRIMARY KEY,
    shipment_ref_no VARCHAR(15) NOT NULL,
    status VARCHAR(30) NOT NULL,
    remarks TEXT,
    changed_by_type VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    changed_by_ref VARCHAR(100),
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_shipment_status_history_shipment
        FOREIGN KEY (shipment_ref_no)
        REFERENCES shipments(ref_no),

    CONSTRAINT chk_shipment_history_status
        CHECK (
            status IN (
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
        ),

    CONSTRAINT chk_shipment_history_actor
        CHECK (
            changed_by_type IN (
                'SYSTEM',
                'COURIER',
                'ADMIN'
            )
        )
);
