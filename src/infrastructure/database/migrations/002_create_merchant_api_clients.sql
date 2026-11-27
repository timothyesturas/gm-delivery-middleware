
CREATE TABLE merchant_api_clients (
    ref_no VARCHAR(15) PRIMARY KEY,
    merchant_ref_no VARCHAR(15) NOT NULL,
    client_id VARCHAR(100) NOT NULL UNIQUE,
    client_secret_reference VARCHAR(255) NOT NULL,
    client_name VARCHAR(150) NOT NULL,
    environment VARCHAR(20) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_merchant_api_clients_merchant
        FOREIGN KEY (merchant_ref_no)
        REFERENCES merchants(ref_no),

    CONSTRAINT chk_merchant_api_client_environment
        CHECK (
            environment IN ('DEVELOPMENT', 'PRODUCTION')
        )
);
