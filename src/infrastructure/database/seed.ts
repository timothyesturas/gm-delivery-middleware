
import { database } from "../../config/database.js";

async function seedDatabase(): Promise<void> {
    const client = await database.connect();

    try {
        await client.query("BEGIN");

        // --------------------------------------------------
        // 1. MERCHANTS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO merchants (
        ref_no, code, name, legal_name, description,
        email, phone, website_url
      )
      VALUES
        (
          'MRC202611270001',
          'GM_STORE',
          'GM Online Store',
          'GM Online Retail Corporation',
          'Main platform merchant',
          'support@gmstore.example',
          '+639171111111',
          'https://gmstore.example'
        ),
        (
          'MRC202611270002',
          'TECH_HUB',
          'Tech Hub Philippines',
          'Tech Hub Philippines Inc.',
          'Electronics and gadgets merchant',
          'support@techhub.example',
          '+639172222222',
          'https://techhub.example'
        ),
        (
          'MRC202611270003',
          'FASHION_HUB',
          'Fashion Hub',
          'Fashion Hub Retail Inc.',
          'Fashion and apparel merchant',
          'support@fashionhub.example',
          '+639173333333',
          'https://fashionhub.example'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 2. MERCHANT API CLIENTS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO merchant_api_clients (
        ref_no,
        merchant_ref_no,
        client_id,
        client_secret_reference,
        client_name,
        environment
      )
      VALUES
        (
          'MAC202611270001',
          'MRC202611270001',
          'gm-store-dev',
          'secret-manager/gm-store/dev',
          'GM Store Development',
          'DEVELOPMENT'
        ),
        (
          'MAC202611270002',
          'MRC202611270002',
          'tech-hub-dev',
          'secret-manager/tech-hub/dev',
          'Tech Hub Development',
          'DEVELOPMENT'
        ),
        (
          'MAC202611270003',
          'MRC202611270003',
          'fashion-hub-dev',
          'secret-manager/fashion-hub/dev',
          'Fashion Hub Development',
          'DEVELOPMENT'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 3. COURIER PROVIDERS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO courier_providers (
        ref_no, code, name, description
      )
      VALUES
        (
          'CPR202611270001',
          'JNT',
          'J&T Express',
          'Sample J&T Express courier provider'
        ),
        (
          'CPR202611270002',
          'NINJA_VAN',
          'Ninja Van',
          'Sample Ninja Van courier provider'
        ),
        (
          'CPR202611270003',
          'LALAMOVE',
          'Lalamove',
          'Sample Lalamove courier provider'
        ),
        (
          'CPR202611270004',
          'GRAB_EXPRESS',
          'GrabExpress',
          'Sample GrabExpress courier provider'
        ),
        (
          'CPR202611270005',
          '2GO',
          '2GO Express',
          'Sample 2GO courier provider'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 4. COURIER CONFIGURATIONS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO courier_configurations (
        ref_no,
        courier_provider_ref_no,
        account_name,
        environment,
        base_url,
        credential_reference
      )
      VALUES
        (
          'CCF202611270001',
          'CPR202611270001',
          'J&T Development Account',
          'DEVELOPMENT',
          'https://sandbox.example.com/jnt',
          'secret-manager/couriers/jnt/dev'
        ),
        (
          'CCF202611270002',
          'CPR202611270002',
          'Ninja Van Development Account',
          'DEVELOPMENT',
          'https://sandbox.example.com/ninjavan',
          'secret-manager/couriers/ninjavan/dev'
        ),
        (
          'CCF202611270003',
          'CPR202611270003',
          'Lalamove Development Account',
          'DEVELOPMENT',
          'https://sandbox.example.com/lalamove',
          'secret-manager/couriers/lalamove/dev'
        ),
        (
          'CCF202611270004',
          'CPR202611270004',
          'GrabExpress Development Account',
          'DEVELOPMENT',
          'https://sandbox.example.com/grabexpress',
          'secret-manager/couriers/grabexpress/dev'
        ),
        (
          'CCF202611270005',
          'CPR202611270005',
          '2GO Development Account',
          'DEVELOPMENT',
          'https://sandbox.example.com/2go',
          'secret-manager/couriers/2go/dev'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 5. DELIVERY REQUESTS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_requests (
        ref_no,
        merchant_ref_no,
        merchant_order_ref_no,
        current_status,
        special_instructions
      )
      VALUES
        (
          'DREQ20261127001',
          'MRC202611270001',
          'GM-ORDER-10001',
          'CONFIRMED',
          'Handle package with care.'
        ),
        (
          'DREQ20261127002',
          'MRC202611270002',
          'TECH-ORDER-20001',
          'CONFIRMED',
          'Fragile electronic equipment.'
        ),
        (
          'DREQ20261127003',
          'MRC202611270003',
          'FASH-ORDER-30001',
          'PROCESSING',
          'Standard apparel delivery.'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 6. DELIVERY STOPS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_stops (
        ref_no,
        delivery_request_ref_no,
        stop_type,
        stop_sequence,
        contact_name,
        contact_phone,
        address_line,
        city,
        province,
        postal_code,
        country_code,
        latitude,
        longitude
      )
      VALUES
        (
          'DSTP20261127001',
          'DREQ20261127001',
          'PICKUP',
          1,
          'GM Store Warehouse',
          '+639171111111',
          '123 Warehouse Street',
          'Quezon City',
          'Metro Manila',
          '1100',
          'PH',
          14.6760000,
          121.0437000
        ),
        (
          'DSTP20261127002',
          'DREQ20261127001',
          'DROPOFF',
          2,
          'Juan Dela Cruz',
          '+639181111111',
          '45 Customer Street',
          'Makati',
          'Metro Manila',
          '1200',
          'PH',
          14.5547000,
          121.0244000
        ),
        (
          'DSTP20261127003',
          'DREQ20261127002',
          'PICKUP',
          1,
          'Tech Hub Warehouse',
          '+639172222222',
          '88 Electronics Avenue',
          'Pasig',
          'Metro Manila',
          '1600',
          'PH',
          14.5764000,
          121.0851000
        ),
        (
          'DSTP20261127004',
          'DREQ20261127002',
          'DROPOFF',
          2,
          'Maria Santos',
          '+639182222222',
          '25 Customer Road',
          'Taguig',
          'Metro Manila',
          '1630',
          'PH',
          14.5176000,
          121.0509000
        ),
        (
          'DSTP20261127005',
          'DREQ20261127003',
          'PICKUP',
          1,
          'Fashion Hub Warehouse',
          '+639173333333',
          '15 Fashion Street',
          'Manila',
          'Metro Manila',
          '1000',
          'PH',
          14.5995000,
          120.9842000
        ),
        (
          'DSTP20261127006',
          'DREQ20261127003',
          'DROPOFF',
          2,
          'Pedro Reyes',
          '+639183333333',
          '90 Customer Avenue',
          'Mandaluyong',
          'Metro Manila',
          '1550',
          'PH',
          14.5794000,
          121.0359000
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 7. DELIVERY ITEMS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_items (
        ref_no,
        delivery_request_ref_no,
        external_product_ref_no,
        item_description,
        quantity,
        weight,
        length,
        width,
        height,
        declared_value
      )
      VALUES
        (
          'DITM20261127001',
          'DREQ20261127001',
          'PROD-1001',
          'Wireless Headphones',
          1,
          0.500,
          20,
          15,
          10,
          2500.00
        ),
        (
          'DITM20261127002',
          'DREQ20261127001',
          'PROD-1002',
          'Bluetooth Speaker',
          1,
          1.200,
          25,
          20,
          15,
          3500.00
        ),
        (
          'DITM20261127003',
          'DREQ20261127002',
          'PROD-2001',
          'Laptop Computer',
          1,
          2.500,
          40,
          30,
          10,
          45000.00
        ),
        (
          'DITM20261127004',
          'DREQ20261127003',
          'PROD-3001',
          'Cotton T-Shirt',
          2,
          0.400,
          25,
          20,
          5,
          800.00
        ),
        (
          'DITM20261127005',
          'DREQ20261127003',
          'PROD-3002',
          'Denim Jeans',
          1,
          0.700,
          30,
          25,
          5,
          1200.00
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 8. DELIVERY REQUEST STATUS HISTORY
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_request_status_history (
        ref_no,
        delivery_request_ref_no,
        status,
        remarks,
        changed_by_type
      )
      VALUES
        (
          'DRSH20261127001',
          'DREQ20261127001',
          'DRAFT',
          'Delivery request created.',
          'MERCHANT'
        ),
        (
          'DRSH20261127002',
          'DREQ20261127001',
          'PENDING',
          'Request submitted.',
          'MERCHANT'
        ),
        (
          'DRSH20261127003',
          'DREQ20261127001',
          'QUOTED',
          'Courier quotations received.',
          'SYSTEM'
        ),
        (
          'DRSH20261127004',
          'DREQ20261127001',
          'CONFIRMED',
          'Buyer selected a courier quotation.',
          'BUYER'
        ),
        (
          'DRSH20261127005',
          'DREQ20261127002',
          'PENDING',
          'Request submitted.',
          'MERCHANT'
        ),
        (
          'DRSH20261127006',
          'DREQ20261127002',
          'CONFIRMED',
          'Courier quotation selected.',
          'BUYER'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 9. DELIVERY QUOTATION ATTEMPTS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_quotation_attempts (
        ref_no,
        delivery_request_ref_no,
        courier_configuration_ref_no,
        current_status,
        requested_on,
        completed_on,
        duration_ms,
        raw_response
      )
      VALUES
        (
          'DQAT20261127001',
          'DREQ20261127001',
          'CCF202611270001',
          'SUCCESS',
          CURRENT_TIMESTAMP - INTERVAL '5 minutes',
          CURRENT_TIMESTAMP - INTERVAL '4 minutes',
          1200,
          '{"message":"Sample J&T quotation response"}'::jsonb
        ),
        (
          'DQAT20261127002',
          'DREQ20261127001',
          'CCF202611270002',
          'SUCCESS',
          CURRENT_TIMESTAMP - INTERVAL '5 minutes',
          CURRENT_TIMESTAMP - INTERVAL '4 minutes',
          1500,
          '{"message":"Sample Ninja Van quotation response"}'::jsonb
        ),
        (
          'DQAT20261127003',
          'DREQ20261127001',
          'CCF202611270003',
          'NO_SERVICES',
          CURRENT_TIMESTAMP - INTERVAL '5 minutes',
          CURRENT_TIMESTAMP - INTERVAL '4 minutes',
          900,
          '{"message":"No available services"}'::jsonb
        ),
        (
          'DQAT20261127004',
          'DREQ20261127002',
          'CCF202611270004',
          'SUCCESS',
          CURRENT_TIMESTAMP - INTERVAL '3 minutes',
          CURRENT_TIMESTAMP - INTERVAL '2 minutes',
          1100,
          '{"message":"Sample GrabExpress quotation response"}'::jsonb
        ),
        (
          'DQAT20261127005',
          'DREQ20261127003',
          'CCF202611270005',
          'FAILED',
          CURRENT_TIMESTAMP - INTERVAL '2 minutes',
          CURRENT_TIMESTAMP - INTERVAL '1 minute',
          1000,
          '{"message":"Sample provider error"}'::jsonb
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 10. DELIVERY QUOTATIONS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_quotations (
        ref_no,
        delivery_request_ref_no,
        quotation_attempt_ref_no,
        courier_configuration_ref_no,
        service_code,
        service_name,
        external_service_code,
        external_ref_no,
        quoted_amount,
        currency_code,
        estimated_pickup_on,
        estimated_delivery_on,
        current_status,
        valid_until
      )
      VALUES
        (
          'DQUO20261127001',
          'DREQ20261127001',
          'DQAT20261127001',
          'CCF202611270001',
          'STANDARD',
          'J&T Standard',
          'JNT_STANDARD',
          'JNT-QUOTE-1001',
          120.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '1 hour',
          CURRENT_TIMESTAMP + INTERVAL '2 days',
          'SELECTED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127002',
          'DREQ20261127001',
          'DQAT20261127001',
          'CCF202611270001',
          'EXPRESS',
          'J&T Express',
          'JNT_EXPRESS',
          'JNT-QUOTE-1002',
          180.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes',
          CURRENT_TIMESTAMP + INTERVAL '1 day',
          'RECEIVED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127003',
          'DREQ20261127001',
          'DQAT20261127001',
          'CCF202611270001',
          'SAME_DAY',
          'J&T Same Day',
          'JNT_SAME_DAY',
          'JNT-QUOTE-1003',
          250.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes',
          CURRENT_TIMESTAMP + INTERVAL '8 hours',
          'RECEIVED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127004',
          'DREQ20261127001',
          'DQAT20261127002',
          'CCF202611270002',
          'STANDARD',
          'Ninja Van Standard',
          'NINJA_STANDARD',
          'NV-QUOTE-1001',
          110.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '2 hours',
          CURRENT_TIMESTAMP + INTERVAL '3 days',
          'RECEIVED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127005',
          'DREQ20261127001',
          'DQAT20261127002',
          'CCF202611270002',
          'EXPRESS',
          'Ninja Van Express',
          'NINJA_EXPRESS',
          'NV-QUOTE-1002',
          170.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '1 hour',
          CURRENT_TIMESTAMP + INTERVAL '1 day',
          'RECEIVED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127006',
          'DREQ20261127002',
          'DQAT20261127004',
          'CCF202611270004',
          'SAME_DAY',
          'GrabExpress Same Day',
          'GRAB_SAME_DAY',
          'GRAB-QUOTE-2001',
          220.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes',
          CURRENT_TIMESTAMP + INTERVAL '5 hours',
          'SELECTED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127007',
          'DREQ20261127002',
          'DQAT20261127004',
          'CCF202611270004',
          'EXPRESS',
          'GrabExpress Express',
          'GRAB_EXPRESS',
          'GRAB-QUOTE-2002',
          180.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '1 hour',
          CURRENT_TIMESTAMP + INTERVAL '1 day',
          'RECEIVED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        ),
        (
          'DQUO20261127008',
          'DREQ20261127002',
          'DQAT20261127004',
          'CCF202611270004',
          'STANDARD',
          'GrabExpress Standard',
          'GRAB_STANDARD',
          'GRAB-QUOTE-2003',
          140.00,
          'PHP',
          CURRENT_TIMESTAMP + INTERVAL '2 hours',
          CURRENT_TIMESTAMP + INTERVAL '2 days',
          'RECEIVED',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 11. DELIVERY QUOTATION STATUS HISTORY
        // --------------------------------------------------

        await client.query(`
      INSERT INTO delivery_quotation_status_history (
        ref_no,
        delivery_quotation_ref_no,
        status,
        remarks,
        changed_by_type
      )
      VALUES
        (
          'DQSH20261127001',
          'DQUO20261127001',
          'RECEIVED',
          'Quotation received from J&T.',
          'SYSTEM'
        ),
        (
          'DQSH20261127002',
          'DQUO20261127001',
          'SELECTED',
          'Buyer selected this quotation.',
          'BUYER'
        ),
        (
          'DQSH20261127003',
          'DQUO20261127002',
          'RECEIVED',
          'Quotation received from J&T.',
          'SYSTEM'
        ),
        (
          'DQSH20261127004',
          'DQUO20261127003',
          'RECEIVED',
          'Quotation received from J&T.',
          'SYSTEM'
        ),
        (
          'DQSH20261127005',
          'DQUO20261127004',
          'RECEIVED',
          'Quotation received from Ninja Van.',
          'SYSTEM'
        ),
        (
          'DQSH20261127006',
          'DQUO20261127005',
          'RECEIVED',
          'Quotation received from Ninja Van.',
          'SYSTEM'
        ),
        (
          'DQSH20261127007',
          'DQUO20261127006',
          'RECEIVED',
          'Quotation received from GrabExpress.',
          'SYSTEM'
        ),
        (
          'DQSH20261127008',
          'DQUO20261127006',
          'SELECTED',
          'Buyer selected this quotation.',
          'BUYER'
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 12. SHIPMENTS
        // --------------------------------------------------

        await client.query(`
      INSERT INTO shipments (
        ref_no,
        delivery_request_ref_no,
        delivery_quotation_ref_no,
        external_ref_no,
        tracking_no,
        current_status,
        booked_amount,
        currency_code,
        booked_on,
        estimated_pickup_on,
        estimated_delivery_on,
        raw_response
      )
      VALUES
        (
          'SHP202611270001',
          'DREQ20261127001',
          'DQUO20261127001',
          'JNT-BOOKING-1001',
          'JNT-TRACK-1001',
          'IN_TRANSIT',
          120.00,
          'PHP',
          CURRENT_TIMESTAMP - INTERVAL '1 day',
          CURRENT_TIMESTAMP - INTERVAL '20 hours',
          CURRENT_TIMESTAMP + INTERVAL '1 day',
          '{"message":"Sample J&T booking response"}'::jsonb
        ),
        (
          'SHP202611270002',
          'DREQ20261127002',
          'DQUO20261127006',
          'GRAB-BOOKING-2001',
          'GRAB-TRACK-2001',
          'BOOKED',
          220.00,
          'PHP',
          CURRENT_TIMESTAMP - INTERVAL '1 hour',
          CURRENT_TIMESTAMP + INTERVAL '30 minutes',
          CURRENT_TIMESTAMP + INTERVAL '5 hours',
          '{"message":"Sample GrabExpress booking response"}'::jsonb
        )
      ON CONFLICT DO NOTHING;
    `);

        // --------------------------------------------------
        // 13. SHIPMENT STATUS HISTORY
        // --------------------------------------------------

        await client.query(`
      INSERT INTO shipment_status_history (
        ref_no,
        shipment_ref_no,
        status,
        remarks,
        changed_by_type
      )
      VALUES
        (
          'SHH202611270001',
          'SHP202611270001',
          'BOOKED',
          'Courier booking confirmed.',
          'SYSTEM'
        ),
        (
          'SHH202611270002',
          'SHP202611270001',
          'PICKUP_ASSIGNED',
          'Courier rider assigned.',
          'COURIER'
        ),
        (
          'SHH202611270003',
          'SHP202611270001',
          'PICKED_UP',
          'Package collected from merchant.',
          'COURIER'
        ),
        (
          'SHH202611270004',
          'SHP202611270001',
          'IN_TRANSIT',
          'Package is in transit.',
          'COURIER'
        ),
        (
          'SHH202611270005',
          'SHP202611270002',
          'BOOKED',
          'Courier booking confirmed.',
          'SYSTEM'
        )
      ON CONFLICT DO NOTHING;
    `);

        await client.query("COMMIT");

        console.log("Database seed completed successfully.");
        console.log("Sample records inserted into all 13 business tables.");
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Database seed failed. All seed changes rolled back.");
        throw error;
    } finally {
        client.release();
    }
}

seedDatabase()
    .catch((error: unknown) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await database.end();
    });
