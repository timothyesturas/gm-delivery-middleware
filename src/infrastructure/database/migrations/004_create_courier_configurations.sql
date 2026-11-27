
CREATE TABLE courier_configurations (
    ref_no VARCHAR(15) PRIMARY KEY,
    courier_provider_ref_no VARCHAR(15) NOT NULL,
    account_name VARCHAR(150) NOT NULL,
    environment VARCHAR(20) NOT NULL,
    base_url VARCHAR(500) NOT NULL,
    credential_reference VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_courier_configurations_provider
        FOREIGN KEY (courier_provider_ref_no)
        REFERENCES courier_providers(ref_no),

    CONSTRAINT chk_courier_configuration_environment
        CHECK (
            environment IN (
                'DEVELOPMENT',
                'STAGING',
                'PRODUCTION'
            )
        )
);
