
ALTER TABLE courier_configurations
ADD COLUMN webhook_secret_reference VARCHAR(255);

CREATE TABLE courier_webhook_events (
    ref_no VARCHAR(15) PRIMARY KEY,
    courier_configuration_ref_no VARCHAR(15) NOT NULL,
    external_event_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    shipment_ref_no VARCHAR(15),
    processing_status VARCHAR(20) NOT NULL DEFAULT 'RECEIVED',
    payload JSONB NOT NULL,
    error_message TEXT,
    received_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_on TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_courier_webhook_events_configuration
        FOREIGN KEY (courier_configuration_ref_no)
        REFERENCES courier_configurations(ref_no),

    CONSTRAINT fk_courier_webhook_events_shipment
        FOREIGN KEY (shipment_ref_no)
        REFERENCES shipments(ref_no),

    CONSTRAINT uq_courier_webhook_events_external_id
        UNIQUE (courier_configuration_ref_no, external_event_id),

    CONSTRAINT chk_courier_webhook_events_status
        CHECK (processing_status IN ('RECEIVED', 'PROCESSED', 'FAILED'))
);

CREATE INDEX idx_courier_webhook_events_shipment
ON courier_webhook_events(shipment_ref_no);

CREATE INDEX idx_courier_webhook_events_received_on
ON courier_webhook_events(received_on);
