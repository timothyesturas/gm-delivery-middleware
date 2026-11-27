--
-- PostgreSQL database dump
--

\restrict owEDGb5UyfpmsKXfOhsxIwAqdpWYwM0XdDWhqdK0xWjkEYgXyCg2oHoIYp6uGQo

-- Dumped from database version 16.16 (Debian 16.16-1.pgdg13+1)
-- Dumped by pg_dump version 16.16 (Debian 16.16-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: courier_configurations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.courier_configurations (
    ref_no character varying(15) NOT NULL,
    courier_provider_ref_no character varying(15) NOT NULL,
    account_name character varying(150) NOT NULL,
    environment character varying(20) NOT NULL,
    base_url character varying(500) NOT NULL,
    credential_reference character varying(255),
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_courier_configuration_environment CHECK (((environment)::text = ANY ((ARRAY['DEVELOPMENT'::character varying, 'STAGING'::character varying, 'PRODUCTION'::character varying])::text[])))
);


--
-- Name: courier_providers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.courier_providers (
    ref_no character varying(15) NOT NULL,
    code character varying(50) NOT NULL,
    name character varying(150) NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: delivery_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_items (
    ref_no character varying(15) NOT NULL,
    delivery_request_ref_no character varying(15) NOT NULL,
    external_product_ref_no character varying(100),
    item_description character varying(255) NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    weight numeric(10,3),
    length numeric(10,2),
    width numeric(10,2),
    height numeric(10,2),
    declared_value numeric(12,2),
    special_instructions text,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_item_declared_value CHECK (((declared_value IS NULL) OR (declared_value >= (0)::numeric))),
    CONSTRAINT chk_delivery_item_height CHECK (((height IS NULL) OR (height >= (0)::numeric))),
    CONSTRAINT chk_delivery_item_length CHECK (((length IS NULL) OR (length >= (0)::numeric))),
    CONSTRAINT chk_delivery_item_quantity CHECK ((quantity > 0)),
    CONSTRAINT chk_delivery_item_weight CHECK (((weight IS NULL) OR (weight >= (0)::numeric))),
    CONSTRAINT chk_delivery_item_width CHECK (((width IS NULL) OR (width >= (0)::numeric)))
);


--
-- Name: delivery_quotation_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_quotation_attempts (
    ref_no character varying(15) NOT NULL,
    delivery_request_ref_no character varying(15) NOT NULL,
    courier_configuration_ref_no character varying(15) NOT NULL,
    current_status character varying(30) DEFAULT 'PENDING'::character varying NOT NULL,
    requested_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_on timestamp with time zone,
    duration_ms integer,
    error_code character varying(100),
    error_message text,
    raw_response jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_quotation_attempt_dates CHECK (((completed_on IS NULL) OR (completed_on >= requested_on))),
    CONSTRAINT chk_delivery_quotation_attempt_duration CHECK (((duration_ms IS NULL) OR (duration_ms >= 0))),
    CONSTRAINT chk_delivery_quotation_attempt_status CHECK (((current_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SUCCESS'::character varying, 'NO_SERVICES'::character varying, 'FAILED'::character varying, 'TIMEOUT'::character varying])::text[])))
);


--
-- Name: delivery_quotation_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_quotation_status_history (
    ref_no character varying(15) NOT NULL,
    delivery_quotation_ref_no character varying(15) NOT NULL,
    status character varying(30) NOT NULL,
    remarks text,
    changed_by_type character varying(30) DEFAULT 'SYSTEM'::character varying NOT NULL,
    changed_by_ref character varying(100),
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_quotation_history_actor CHECK (((changed_by_type)::text = ANY ((ARRAY['SYSTEM'::character varying, 'BUYER'::character varying, 'ADMIN'::character varying])::text[]))),
    CONSTRAINT chk_delivery_quotation_history_status CHECK (((status)::text = ANY ((ARRAY['RECEIVED'::character varying, 'SELECTED'::character varying, 'REJECTED'::character varying, 'EXPIRED'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: delivery_quotations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_quotations (
    ref_no character varying(15) NOT NULL,
    delivery_request_ref_no character varying(15) NOT NULL,
    quotation_attempt_ref_no character varying(15) NOT NULL,
    courier_configuration_ref_no character varying(15) NOT NULL,
    service_code character varying(20) NOT NULL,
    service_name character varying(100) NOT NULL,
    external_service_code character varying(100),
    external_ref_no character varying(150),
    quoted_amount numeric(12,2),
    currency_code character varying(3) DEFAULT 'PHP'::character varying NOT NULL,
    estimated_pickup_on timestamp with time zone,
    estimated_delivery_on timestamp with time zone,
    current_status character varying(30) DEFAULT 'RECEIVED'::character varying NOT NULL,
    valid_until timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_quotation_amount CHECK (((quoted_amount IS NULL) OR (quoted_amount >= (0)::numeric))),
    CONSTRAINT chk_delivery_quotation_estimated_dates CHECK (((estimated_pickup_on IS NULL) OR (estimated_delivery_on IS NULL) OR (estimated_delivery_on >= estimated_pickup_on))),
    CONSTRAINT chk_delivery_quotation_service_code CHECK (((service_code)::text = ANY ((ARRAY['STANDARD'::character varying, 'EXPRESS'::character varying, 'SAME_DAY'::character varying])::text[]))),
    CONSTRAINT chk_delivery_quotation_status CHECK (((current_status)::text = ANY ((ARRAY['RECEIVED'::character varying, 'SELECTED'::character varying, 'REJECTED'::character varying, 'EXPIRED'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: delivery_request_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_request_status_history (
    ref_no character varying(15) NOT NULL,
    delivery_request_ref_no character varying(15) NOT NULL,
    status character varying(30) NOT NULL,
    remarks text,
    changed_by_type character varying(30) DEFAULT 'SYSTEM'::character varying NOT NULL,
    changed_by_ref character varying(100),
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_request_history_actor CHECK (((changed_by_type)::text = ANY ((ARRAY['SYSTEM'::character varying, 'MERCHANT'::character varying, 'BUYER'::character varying, 'ADMIN'::character varying])::text[]))),
    CONSTRAINT chk_delivery_request_history_status CHECK (((status)::text = ANY ((ARRAY['DRAFT'::character varying, 'PENDING'::character varying, 'PROCESSING'::character varying, 'QUOTED'::character varying, 'CONFIRMED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying])::text[])))
);


--
-- Name: delivery_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_requests (
    ref_no character varying(15) NOT NULL,
    merchant_ref_no character varying(15) NOT NULL,
    merchant_order_ref_no character varying(100),
    current_status character varying(30) DEFAULT 'DRAFT'::character varying NOT NULL,
    special_instructions text,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_request_status CHECK (((current_status)::text = ANY ((ARRAY['DRAFT'::character varying, 'PENDING'::character varying, 'PROCESSING'::character varying, 'QUOTED'::character varying, 'CONFIRMED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying])::text[])))
);


--
-- Name: delivery_stops; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.delivery_stops (
    ref_no character varying(15) NOT NULL,
    delivery_request_ref_no character varying(15) NOT NULL,
    stop_type character varying(20) NOT NULL,
    stop_sequence integer NOT NULL,
    contact_name character varying(150),
    contact_phone character varying(30),
    address_line character varying(500) NOT NULL,
    city character varying(100),
    province character varying(100),
    postal_code character varying(20),
    country_code character varying(2),
    latitude numeric(10,7),
    longitude numeric(10,7),
    special_instructions text,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_delivery_stop_latitude CHECK (((latitude IS NULL) OR ((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric)))),
    CONSTRAINT chk_delivery_stop_longitude CHECK (((longitude IS NULL) OR ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric)))),
    CONSTRAINT chk_delivery_stop_sequence CHECK ((stop_sequence > 0)),
    CONSTRAINT chk_delivery_stop_type CHECK (((stop_type)::text = ANY ((ARRAY['PICKUP'::character varying, 'DROPOFF'::character varying])::text[])))
);


--
-- Name: merchant_api_clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.merchant_api_clients (
    ref_no character varying(15) NOT NULL,
    merchant_ref_no character varying(15) NOT NULL,
    client_id character varying(100) NOT NULL,
    client_secret_reference character varying(255) NOT NULL,
    client_name character varying(150) NOT NULL,
    environment character varying(20) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_merchant_api_client_environment CHECK (((environment)::text = ANY ((ARRAY['DEVELOPMENT'::character varying, 'PRODUCTION'::character varying])::text[])))
);


--
-- Name: merchants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.merchants (
    ref_no character varying(15) NOT NULL,
    code character varying(50) NOT NULL,
    name character varying(150) NOT NULL,
    legal_name character varying(200),
    description text,
    email character varying(255),
    phone character varying(30),
    website_url character varying(500),
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: reference_number_sequences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reference_number_sequences (
    prefix character varying(2) NOT NULL,
    sequence_date date NOT NULL,
    last_number integer DEFAULT 0 NOT NULL,
    created_on timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_reference_number_sequences_last_number CHECK (((last_number >= 0) AND (last_number <= 99999))),
    CONSTRAINT chk_reference_number_sequences_prefix CHECK (((prefix)::text ~ '^[A-Z]{2}$'::text))
);


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_migrations (
    id bigint NOT NULL,
    migration_name character varying(255) NOT NULL,
    executed_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: schema_migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.schema_migrations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.schema_migrations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: shipment_status_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shipment_status_history (
    ref_no character varying(15) NOT NULL,
    shipment_ref_no character varying(15) NOT NULL,
    status character varying(30) NOT NULL,
    remarks text,
    changed_by_type character varying(30) DEFAULT 'SYSTEM'::character varying NOT NULL,
    changed_by_ref character varying(100),
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_shipment_history_actor CHECK (((changed_by_type)::text = ANY ((ARRAY['SYSTEM'::character varying, 'COURIER'::character varying, 'ADMIN'::character varying])::text[]))),
    CONSTRAINT chk_shipment_history_status CHECK (((status)::text = ANY ((ARRAY['PENDING_BOOKING'::character varying, 'BOOKED'::character varying, 'PICKUP_ASSIGNED'::character varying, 'PICKED_UP'::character varying, 'IN_TRANSIT'::character varying, 'OUT_FOR_DELIVERY'::character varying, 'DELIVERED'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'RETURNED'::character varying])::text[])))
);


--
-- Name: shipments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shipments (
    ref_no character varying(15) NOT NULL,
    delivery_request_ref_no character varying(15) NOT NULL,
    delivery_quotation_ref_no character varying(15) NOT NULL,
    external_ref_no character varying(150),
    tracking_no character varying(150),
    current_status character varying(30) DEFAULT 'PENDING_BOOKING'::character varying NOT NULL,
    booked_amount numeric(12,2),
    currency_code character varying(3) DEFAULT 'PHP'::character varying NOT NULL,
    booked_on timestamp with time zone,
    estimated_pickup_on timestamp with time zone,
    estimated_delivery_on timestamp with time zone,
    actual_pickup_on timestamp with time zone,
    actual_delivery_on timestamp with time zone,
    cancelled_on timestamp with time zone,
    cancellation_reason text,
    raw_response jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_shipment_booked_amount CHECK (((booked_amount IS NULL) OR (booked_amount >= (0)::numeric))),
    CONSTRAINT chk_shipment_status CHECK (((current_status)::text = ANY ((ARRAY['PENDING_BOOKING'::character varying, 'BOOKED'::character varying, 'PICKUP_ASSIGNED'::character varying, 'PICKED_UP'::character varying, 'IN_TRANSIT'::character varying, 'OUT_FOR_DELIVERY'::character varying, 'DELIVERED'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'RETURNED'::character varying])::text[])))
);


--
-- Data for Name: courier_configurations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.courier_configurations (ref_no, courier_provider_ref_no, account_name, environment, base_url, credential_reference, is_active, created_on, updated_on) FROM stdin;
CCF202611270001	CPR202611270001	J&T Development Account	DEVELOPMENT	https://sandbox.example.com/jnt	secret-manager/couriers/jnt/dev	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CCF202611270002	CPR202611270002	Ninja Van Development Account	DEVELOPMENT	https://sandbox.example.com/ninjavan	secret-manager/couriers/ninjavan/dev	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CCF202611270003	CPR202611270003	Lalamove Development Account	DEVELOPMENT	https://sandbox.example.com/lalamove	secret-manager/couriers/lalamove/dev	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CCF202611270004	CPR202611270004	GrabExpress Development Account	DEVELOPMENT	https://sandbox.example.com/grabexpress	secret-manager/couriers/grabexpress/dev	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CCF202611270005	CPR202611270005	2GO Development Account	DEVELOPMENT	https://sandbox.example.com/2go	secret-manager/couriers/2go/dev	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: courier_providers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.courier_providers (ref_no, code, name, description, is_active, created_on, updated_on) FROM stdin;
CPR202611270001	JNT	J&T Express	Sample J&T Express courier provider	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CPR202611270002	NINJA_VAN	Ninja Van	Sample Ninja Van courier provider	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CPR202611270003	LALAMOVE	Lalamove	Sample Lalamove courier provider	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CPR202611270004	GRAB_EXPRESS	GrabExpress	Sample GrabExpress courier provider	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
CPR202611270005	2GO	2GO Express	Sample 2GO courier provider	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_items (ref_no, delivery_request_ref_no, external_product_ref_no, item_description, quantity, weight, length, width, height, declared_value, special_instructions, is_active, created_on, updated_on) FROM stdin;
DITM20261127001	DREQ20261127001	PROD-1001	Wireless Headphones	1	0.500	20.00	15.00	10.00	2500.00	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DITM20261127002	DREQ20261127001	PROD-1002	Bluetooth Speaker	1	1.200	25.00	20.00	15.00	3500.00	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DITM20261127003	DREQ20261127002	PROD-2001	Laptop Computer	1	2.500	40.00	30.00	10.00	45000.00	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DITM20261127004	DREQ20261127003	PROD-3001	Cotton T-Shirt	2	0.400	25.00	20.00	5.00	800.00	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DITM20261127005	DREQ20261127003	PROD-3002	Denim Jeans	1	0.700	30.00	25.00	5.00	1200.00	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_quotation_attempts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_quotation_attempts (ref_no, delivery_request_ref_no, courier_configuration_ref_no, current_status, requested_on, completed_on, duration_ms, error_code, error_message, raw_response, is_active, created_on, updated_on) FROM stdin;
DQAT20261127001	DREQ20261127001	CCF202611270001	SUCCESS	2026-11-27 08:40:43.838183+00	2026-11-27 08:41:43.838183+00	1200	\N	\N	{"message": "Sample J&T quotation response"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQAT20261127002	DREQ20261127001	CCF202611270002	SUCCESS	2026-11-27 08:40:43.838183+00	2026-11-27 08:41:43.838183+00	1500	\N	\N	{"message": "Sample Ninja Van quotation response"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQAT20261127003	DREQ20261127001	CCF202611270003	NO_SERVICES	2026-11-27 08:40:43.838183+00	2026-11-27 08:41:43.838183+00	900	\N	\N	{"message": "No available services"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQAT20261127004	DREQ20261127002	CCF202611270004	SUCCESS	2026-11-27 08:42:43.838183+00	2026-11-27 08:43:43.838183+00	1100	\N	\N	{"message": "Sample GrabExpress quotation response"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQAT20261127005	DREQ20261127003	CCF202611270005	FAILED	2026-11-27 08:43:43.838183+00	2026-11-27 08:44:43.838183+00	1000	\N	\N	{"message": "Sample provider error"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_quotation_status_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_quotation_status_history (ref_no, delivery_quotation_ref_no, status, remarks, changed_by_type, changed_by_ref, created_on) FROM stdin;
DQSH20261127001	DQUO20261127001	RECEIVED	Quotation received from J&T.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DQSH20261127002	DQUO20261127001	SELECTED	Buyer selected this quotation.	BUYER	\N	2026-11-27 08:45:43.838183+00
DQSH20261127003	DQUO20261127002	RECEIVED	Quotation received from J&T.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DQSH20261127004	DQUO20261127003	RECEIVED	Quotation received from J&T.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DQSH20261127005	DQUO20261127004	RECEIVED	Quotation received from Ninja Van.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DQSH20261127006	DQUO20261127005	RECEIVED	Quotation received from Ninja Van.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DQSH20261127007	DQUO20261127006	RECEIVED	Quotation received from GrabExpress.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DQSH20261127008	DQUO20261127006	SELECTED	Buyer selected this quotation.	BUYER	\N	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_quotations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_quotations (ref_no, delivery_request_ref_no, quotation_attempt_ref_no, courier_configuration_ref_no, service_code, service_name, external_service_code, external_ref_no, quoted_amount, currency_code, estimated_pickup_on, estimated_delivery_on, current_status, valid_until, is_active, created_on, updated_on) FROM stdin;
DQUO20261127001	DREQ20261127001	DQAT20261127001	CCF202611270001	STANDARD	J&T Standard	JNT_STANDARD	JNT-QUOTE-1001	120.00	PHP	2026-11-27 09:45:43.838183+00	2026-11-29 08:45:43.838183+00	SELECTED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127002	DREQ20261127001	DQAT20261127001	CCF202611270001	EXPRESS	J&T Express	JNT_EXPRESS	JNT-QUOTE-1002	180.00	PHP	2026-11-27 09:15:43.838183+00	2026-11-28 08:45:43.838183+00	RECEIVED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127003	DREQ20261127001	DQAT20261127001	CCF202611270001	SAME_DAY	J&T Same Day	JNT_SAME_DAY	JNT-QUOTE-1003	250.00	PHP	2026-11-27 09:15:43.838183+00	2026-11-27 16:45:43.838183+00	RECEIVED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127004	DREQ20261127001	DQAT20261127002	CCF202611270002	STANDARD	Ninja Van Standard	NINJA_STANDARD	NV-QUOTE-1001	110.00	PHP	2026-11-27 10:45:43.838183+00	2026-11-30 08:45:43.838183+00	RECEIVED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127005	DREQ20261127001	DQAT20261127002	CCF202611270002	EXPRESS	Ninja Van Express	NINJA_EXPRESS	NV-QUOTE-1002	170.00	PHP	2026-11-27 09:45:43.838183+00	2026-11-28 08:45:43.838183+00	RECEIVED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127006	DREQ20261127002	DQAT20261127004	CCF202611270004	SAME_DAY	GrabExpress Same Day	GRAB_SAME_DAY	GRAB-QUOTE-2001	220.00	PHP	2026-11-27 09:15:43.838183+00	2026-11-27 13:45:43.838183+00	SELECTED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127007	DREQ20261127002	DQAT20261127004	CCF202611270004	EXPRESS	GrabExpress Express	GRAB_EXPRESS	GRAB-QUOTE-2002	180.00	PHP	2026-11-27 09:45:43.838183+00	2026-11-28 08:45:43.838183+00	RECEIVED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DQUO20261127008	DREQ20261127002	DQAT20261127004	CCF202611270004	STANDARD	GrabExpress Standard	GRAB_STANDARD	GRAB-QUOTE-2003	140.00	PHP	2026-11-27 10:45:43.838183+00	2026-11-29 08:45:43.838183+00	RECEIVED	2026-11-27 09:15:43.838183+00	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_request_status_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_request_status_history (ref_no, delivery_request_ref_no, status, remarks, changed_by_type, changed_by_ref, created_on) FROM stdin;
DRSH20261127001	DREQ20261127001	DRAFT	Delivery request created.	MERCHANT	\N	2026-11-27 08:45:43.838183+00
DRSH20261127002	DREQ20261127001	PENDING	Request submitted.	MERCHANT	\N	2026-11-27 08:45:43.838183+00
DRSH20261127003	DREQ20261127001	QUOTED	Courier quotations received.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
DRSH20261127004	DREQ20261127001	CONFIRMED	Buyer selected a courier quotation.	BUYER	\N	2026-11-27 08:45:43.838183+00
DRSH20261127005	DREQ20261127002	PENDING	Request submitted.	MERCHANT	\N	2026-11-27 08:45:43.838183+00
DRSH20261127006	DREQ20261127002	CONFIRMED	Courier quotation selected.	BUYER	\N	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_requests (ref_no, merchant_ref_no, merchant_order_ref_no, current_status, special_instructions, is_active, created_on, updated_on) FROM stdin;
DREQ20261127001	MRC202611270001	GM-ORDER-10001	CONFIRMED	Handle package with care.	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DREQ20261127002	MRC202611270002	TECH-ORDER-20001	CONFIRMED	Fragile electronic equipment.	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DREQ20261127003	MRC202611270003	FASH-ORDER-30001	PROCESSING	Standard apparel delivery.	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: delivery_stops; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.delivery_stops (ref_no, delivery_request_ref_no, stop_type, stop_sequence, contact_name, contact_phone, address_line, city, province, postal_code, country_code, latitude, longitude, special_instructions, is_active, created_on, updated_on) FROM stdin;
DSTP20261127001	DREQ20261127001	PICKUP	1	GM Store Warehouse	+639171111111	123 Warehouse Street	Quezon City	Metro Manila	1100	PH	14.6760000	121.0437000	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DSTP20261127002	DREQ20261127001	DROPOFF	2	Juan Dela Cruz	+639181111111	45 Customer Street	Makati	Metro Manila	1200	PH	14.5547000	121.0244000	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DSTP20261127003	DREQ20261127002	PICKUP	1	Tech Hub Warehouse	+639172222222	88 Electronics Avenue	Pasig	Metro Manila	1600	PH	14.5764000	121.0851000	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DSTP20261127004	DREQ20261127002	DROPOFF	2	Maria Santos	+639182222222	25 Customer Road	Taguig	Metro Manila	1630	PH	14.5176000	121.0509000	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DSTP20261127005	DREQ20261127003	PICKUP	1	Fashion Hub Warehouse	+639173333333	15 Fashion Street	Manila	Metro Manila	1000	PH	14.5995000	120.9842000	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
DSTP20261127006	DREQ20261127003	DROPOFF	2	Pedro Reyes	+639183333333	90 Customer Avenue	Mandaluyong	Metro Manila	1550	PH	14.5794000	121.0359000	\N	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: merchant_api_clients; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.merchant_api_clients (ref_no, merchant_ref_no, client_id, client_secret_reference, client_name, environment, is_active, created_on, updated_on) FROM stdin;
MAC202611270001	MRC202611270001	gm-store-dev	secret-manager/gm-store/dev	GM Store Development	DEVELOPMENT	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
MAC202611270002	MRC202611270002	tech-hub-dev	secret-manager/tech-hub/dev	Tech Hub Development	DEVELOPMENT	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
MAC202611270003	MRC202611270003	fashion-hub-dev	secret-manager/fashion-hub/dev	Fashion Hub Development	DEVELOPMENT	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: merchants; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.merchants (ref_no, code, name, legal_name, description, email, phone, website_url, is_active, created_on, updated_on) FROM stdin;
MRC202611270001	GM_STORE	GM Online Store	GM Online Retail Corporation	Main platform merchant	support@gmstore.example	+639171111111	https://gmstore.example	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
MRC202611270002	TECH_HUB	Tech Hub Philippines	Tech Hub Philippines Inc.	Electronics and gadgets merchant	support@techhub.example	+639172222222	https://techhub.example	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
MRC202611270003	FASHION_HUB	Fashion Hub	Fashion Hub Retail Inc.	Fashion and apparel merchant	support@fashionhub.example	+639173333333	https://fashionhub.example	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: reference_number_sequences; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reference_number_sequences (prefix, sequence_date, last_number, created_on, updated_on) FROM stdin;
\.


--
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.schema_migrations (id, migration_name, executed_on) FROM stdin;
1	001_create_merchants.sql	2026-11-27 08:44:31.328463+00
2	002_create_merchant_api_clients.sql	2026-11-27 08:44:31.338299+00
3	003_create_courier_providers.sql	2026-11-27 08:44:31.34902+00
4	004_create_courier_configurations.sql	2026-11-27 08:44:31.359448+00
5	005_create_delivery_requests.sql	2026-11-27 08:44:31.367278+00
6	006_create_delivery_stops.sql	2026-11-27 08:44:31.3775+00
7	007_create_delivery_items.sql	2026-11-27 08:44:31.38795+00
8	008_create_delivery_request_status_history.sql	2026-11-27 08:44:31.396872+00
9	009_create_delivery_quotation_attempts.sql	2026-11-27 08:44:31.407218+00
10	010_create_delivery_quotations.sql	2026-11-27 08:44:31.419677+00
11	011_create_delivery_quotation_status_history.sql	2026-11-27 08:44:31.433842+00
12	012_create_shipments.sql	2026-11-27 08:44:31.451745+00
13	013_create_shipment_status_history.sql	2026-11-27 08:44:31.468024+00
14	014_create_reference_number_sequences.sql	2026-11-27 08:44:31.480756+00
\.


--
-- Data for Name: shipment_status_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.shipment_status_history (ref_no, shipment_ref_no, status, remarks, changed_by_type, changed_by_ref, created_on) FROM stdin;
SHH202611270001	SHP202611270001	BOOKED	Courier booking confirmed.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
SHH202611270002	SHP202611270001	PICKUP_ASSIGNED	Courier rider assigned.	COURIER	\N	2026-11-27 08:45:43.838183+00
SHH202611270003	SHP202611270001	PICKED_UP	Package collected from merchant.	COURIER	\N	2026-11-27 08:45:43.838183+00
SHH202611270004	SHP202611270001	IN_TRANSIT	Package is in transit.	COURIER	\N	2026-11-27 08:45:43.838183+00
SHH202611270005	SHP202611270002	BOOKED	Courier booking confirmed.	SYSTEM	\N	2026-11-27 08:45:43.838183+00
\.


--
-- Data for Name: shipments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.shipments (ref_no, delivery_request_ref_no, delivery_quotation_ref_no, external_ref_no, tracking_no, current_status, booked_amount, currency_code, booked_on, estimated_pickup_on, estimated_delivery_on, actual_pickup_on, actual_delivery_on, cancelled_on, cancellation_reason, raw_response, is_active, created_on, updated_on) FROM stdin;
SHP202611270001	DREQ20261127001	DQUO20261127001	JNT-BOOKING-1001	JNT-TRACK-1001	IN_TRANSIT	120.00	PHP	2026-11-26 08:45:43.838183+00	2026-11-26 12:45:43.838183+00	2026-11-28 08:45:43.838183+00	\N	\N	\N	\N	{"message": "Sample J&T booking response"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
SHP202611270002	DREQ20261127002	DQUO20261127006	GRAB-BOOKING-2001	GRAB-TRACK-2001	BOOKED	220.00	PHP	2026-11-27 07:45:43.838183+00	2026-11-27 09:15:43.838183+00	2026-11-27 13:45:43.838183+00	\N	\N	\N	\N	{"message": "Sample GrabExpress booking response"}	t	2026-11-27 08:45:43.838183+00	2026-11-27 08:45:43.838183+00
\.


--
-- Name: schema_migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.schema_migrations_id_seq', 14, true);


--
-- Name: courier_configurations courier_configurations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courier_configurations
    ADD CONSTRAINT courier_configurations_pkey PRIMARY KEY (ref_no);


--
-- Name: courier_providers courier_providers_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courier_providers
    ADD CONSTRAINT courier_providers_code_key UNIQUE (code);


--
-- Name: courier_providers courier_providers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courier_providers
    ADD CONSTRAINT courier_providers_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_items delivery_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_items
    ADD CONSTRAINT delivery_items_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_quotation_attempts delivery_quotation_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotation_attempts
    ADD CONSTRAINT delivery_quotation_attempts_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_quotation_status_history delivery_quotation_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotation_status_history
    ADD CONSTRAINT delivery_quotation_status_history_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_quotations delivery_quotations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotations
    ADD CONSTRAINT delivery_quotations_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_request_status_history delivery_request_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_request_status_history
    ADD CONSTRAINT delivery_request_status_history_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_requests delivery_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_requests
    ADD CONSTRAINT delivery_requests_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_stops delivery_stops_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_stops
    ADD CONSTRAINT delivery_stops_pkey PRIMARY KEY (ref_no);


--
-- Name: merchant_api_clients merchant_api_clients_client_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchant_api_clients
    ADD CONSTRAINT merchant_api_clients_client_id_key UNIQUE (client_id);


--
-- Name: merchant_api_clients merchant_api_clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchant_api_clients
    ADD CONSTRAINT merchant_api_clients_pkey PRIMARY KEY (ref_no);


--
-- Name: merchants merchants_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchants
    ADD CONSTRAINT merchants_code_key UNIQUE (code);


--
-- Name: merchants merchants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchants
    ADD CONSTRAINT merchants_pkey PRIMARY KEY (ref_no);


--
-- Name: reference_number_sequences pk_reference_number_sequences; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reference_number_sequences
    ADD CONSTRAINT pk_reference_number_sequences PRIMARY KEY (prefix, sequence_date);


--
-- Name: schema_migrations schema_migrations_migration_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_migration_name_key UNIQUE (migration_name);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (id);


--
-- Name: shipment_status_history shipment_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shipment_status_history
    ADD CONSTRAINT shipment_status_history_pkey PRIMARY KEY (ref_no);


--
-- Name: shipments shipments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shipments
    ADD CONSTRAINT shipments_pkey PRIMARY KEY (ref_no);


--
-- Name: delivery_requests uq_delivery_request_merchant_order; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_requests
    ADD CONSTRAINT uq_delivery_request_merchant_order UNIQUE (merchant_ref_no, merchant_order_ref_no);


--
-- Name: delivery_stops uq_delivery_stop_sequence; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_stops
    ADD CONSTRAINT uq_delivery_stop_sequence UNIQUE (delivery_request_ref_no, stop_sequence);


--
-- Name: idx_delivery_quotation_attempts_configuration; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_delivery_quotation_attempts_configuration ON public.delivery_quotation_attempts USING btree (courier_configuration_ref_no);


--
-- Name: idx_delivery_quotation_attempts_request; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_delivery_quotation_attempts_request ON public.delivery_quotation_attempts USING btree (delivery_request_ref_no);


--
-- Name: idx_delivery_quotations_attempt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_delivery_quotations_attempt ON public.delivery_quotations USING btree (quotation_attempt_ref_no);


--
-- Name: idx_delivery_quotations_request_service; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_delivery_quotations_request_service ON public.delivery_quotations USING btree (delivery_request_ref_no, service_code);


--
-- Name: courier_configurations fk_courier_configurations_provider; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courier_configurations
    ADD CONSTRAINT fk_courier_configurations_provider FOREIGN KEY (courier_provider_ref_no) REFERENCES public.courier_providers(ref_no);


--
-- Name: delivery_items fk_delivery_items_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_items
    ADD CONSTRAINT fk_delivery_items_request FOREIGN KEY (delivery_request_ref_no) REFERENCES public.delivery_requests(ref_no);


--
-- Name: delivery_quotation_attempts fk_delivery_quotation_attempts_configuration; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotation_attempts
    ADD CONSTRAINT fk_delivery_quotation_attempts_configuration FOREIGN KEY (courier_configuration_ref_no) REFERENCES public.courier_configurations(ref_no);


--
-- Name: delivery_quotation_attempts fk_delivery_quotation_attempts_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotation_attempts
    ADD CONSTRAINT fk_delivery_quotation_attempts_request FOREIGN KEY (delivery_request_ref_no) REFERENCES public.delivery_requests(ref_no);


--
-- Name: delivery_quotation_status_history fk_delivery_quotation_status_history_quotation; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotation_status_history
    ADD CONSTRAINT fk_delivery_quotation_status_history_quotation FOREIGN KEY (delivery_quotation_ref_no) REFERENCES public.delivery_quotations(ref_no);


--
-- Name: delivery_quotations fk_delivery_quotations_attempt; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotations
    ADD CONSTRAINT fk_delivery_quotations_attempt FOREIGN KEY (quotation_attempt_ref_no) REFERENCES public.delivery_quotation_attempts(ref_no);


--
-- Name: delivery_quotations fk_delivery_quotations_configuration; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotations
    ADD CONSTRAINT fk_delivery_quotations_configuration FOREIGN KEY (courier_configuration_ref_no) REFERENCES public.courier_configurations(ref_no);


--
-- Name: delivery_quotations fk_delivery_quotations_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_quotations
    ADD CONSTRAINT fk_delivery_quotations_request FOREIGN KEY (delivery_request_ref_no) REFERENCES public.delivery_requests(ref_no);


--
-- Name: delivery_request_status_history fk_delivery_request_status_history_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_request_status_history
    ADD CONSTRAINT fk_delivery_request_status_history_request FOREIGN KEY (delivery_request_ref_no) REFERENCES public.delivery_requests(ref_no);


--
-- Name: delivery_requests fk_delivery_requests_merchant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_requests
    ADD CONSTRAINT fk_delivery_requests_merchant FOREIGN KEY (merchant_ref_no) REFERENCES public.merchants(ref_no);


--
-- Name: delivery_stops fk_delivery_stops_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.delivery_stops
    ADD CONSTRAINT fk_delivery_stops_request FOREIGN KEY (delivery_request_ref_no) REFERENCES public.delivery_requests(ref_no);


--
-- Name: merchant_api_clients fk_merchant_api_clients_merchant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchant_api_clients
    ADD CONSTRAINT fk_merchant_api_clients_merchant FOREIGN KEY (merchant_ref_no) REFERENCES public.merchants(ref_no);


--
-- Name: shipment_status_history fk_shipment_status_history_shipment; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shipment_status_history
    ADD CONSTRAINT fk_shipment_status_history_shipment FOREIGN KEY (shipment_ref_no) REFERENCES public.shipments(ref_no);


--
-- Name: shipments fk_shipments_quotation; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shipments
    ADD CONSTRAINT fk_shipments_quotation FOREIGN KEY (delivery_quotation_ref_no) REFERENCES public.delivery_quotations(ref_no);


--
-- Name: shipments fk_shipments_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shipments
    ADD CONSTRAINT fk_shipments_request FOREIGN KEY (delivery_request_ref_no) REFERENCES public.delivery_requests(ref_no);


--
-- PostgreSQL database dump complete
--

\unrestrict owEDGb5UyfpmsKXfOhsxIwAqdpWYwM0XdDWhqdK0xWjkEYgXyCg2oHoIYp6uGQo

