import { PostgresReferenceNumberGenerator } from "./database/postgres-reference-number-generator.js";
import { PostgresDeliveryRequestUnitOfWork } from "./database/postgres-delivery-request-unit-of-work.js";
import { PostgresQuotationResultUnitOfWork } from "./database/postgres-quotation-result-unit-of-work.js";
import { PostgresQuotationSelectionUnitOfWork } from "./database/postgres-quotation-selection-unit-of-work.js";
import { PostgresShipmentBookingUnitOfWork } from "./database/postgres-shipment-booking-unit-of-work.js";
import { PostgresShipmentTrackingUnitOfWork } from "./database/postgres-shipment-tracking-unit-of-work.js";

import { PostgresMerchantApiClientRepository } from "./database/repositories/merchant-api-client.repository.js";
import { PostgresDeliveryRequestRepository } from "./database/repositories/delivery-request.repository.js";
import { PostgresDeliveryStopRepository } from "./database/repositories/delivery-stop.repository.js";
import { PostgresDeliveryItemRepository } from "./database/repositories/delivery-item.repository.js";
import { PostgresCourierConfigurationRepository } from "./database/repositories/courier-configuration.repository.js";
import { PostgresCourierProviderRepository } from "./database/repositories/courier-provider.repository.js";
import { PostgresDeliveryQuotationAttemptRepository } from "./database/repositories/delivery-quotation-attempt.repository.js";
import { PostgresDeliveryQuotationRepository } from "./database/repositories/delivery-quotation.repository.js";
import { PostgresShipmentRepository } from "./database/repositories/shipment.repository.js";

import { LocalEnvironmentSecretResolver } from "./security/local-environment-secret-resolver.js";

import { MockCourierProvider } from "./courier-providers/mock/mock-courier.provider.js";
import { InMemoryCourierProviderRegistry } from "./courier-providers/in-memory-courier-provider-registry.js";

import { CreateDeliveryRequestUseCase } from "../application/use-cases/create-delivery-request.use-case.js";
import { GetDeliveryQuotationsUseCase } from "../application/use-cases/get-delivery-quotations.use-case.js";
import { SelectDeliveryQuotationUseCase } from "../application/use-cases/select-delivery-quotation.use-case.js";
import { CreateShipmentUseCase } from "../application/use-cases/create-shipment.use-case.js";
import { TrackShipmentUseCase } from "../application/use-cases/track-shipment.use-case.js";

import { MerchantAuthenticationService } from "../application/services/merchant-authentication.service.js";
import { ShippingShipmentRequestMapper } from "../application/mappers/shipping-shipment-request.mapper.js";

import { DeliveryRequestController } from "../presentation/http/controllers/delivery-request.controller.js";
import { DeliveryQuotationController } from "../presentation/http/controllers/delivery-quotation.controller.js";
import { DeliveryQuotationSelectionController } from "../presentation/http/controllers/delivery-quotation-selection.controller.js";
import { ShipmentController } from "../presentation/http/controllers/shipment.controller.js";
import { ShipmentTrackingController } from "../presentation/http/controllers/shipment-tracking.controller.js";

import { createDeliveryRequestRouter } from "../presentation/http/routes/delivery-request.routes.js";
import { createDeliveryQuotationRouter } from "../presentation/http/routes/delivery-quotation.routes.js";
import { createDeliveryQuotationSelectionRouter } from "../presentation/http/routes/delivery-quotation-selection.routes.js";
import { createShipmentRouter } from "../presentation/http/routes/shipment.routes.js";
import { createShipmentTrackingRouter } from "../presentation/http/routes/shipment-tracking.routes.js";

import { createMerchantAuthenticationMiddleware } from "../presentation/http/middlewares/merchant-authentication.middleware.js";
import { CancelShipmentUseCase } from "../application/use-cases/cancel-shipment.use-case.js";
import { ShipmentCancellationController } from "../presentation/http/controllers/shipment-cancellation.controller.js";
import { createShipmentCancellationRouter } from "../presentation/http/routes/shipment-cancellation.routes.js";

import { PostgresCourierWebhookUnitOfWork } from "./database/postgres-courier-webhook-unit-of-work.js";
import { ProcessCourierWebhookUseCase } from "../application/use-cases/process-courier-webhook.use-case.js";
import { CourierWebhookController } from "../presentation/http/controllers/courier-webhook.controller.js";
import { createCourierWebhookRouter } from "../presentation/http/routes/courier-webhook.routes.js";

import { LalamoveCourierProvider } from "./courier-providers/lalamove/lalamove-courier.provider.js";


// Infrastructure dependencies
const referenceNumberGenerator =
  new PostgresReferenceNumberGenerator();

const deliveryRequestUnitOfWork =
  new PostgresDeliveryRequestUnitOfWork();

const quotationResultUnitOfWork =
  new PostgresQuotationResultUnitOfWork();

const quotationSelectionUnitOfWork =
  new PostgresQuotationSelectionUnitOfWork();

const shipmentBookingUnitOfWork =
  new PostgresShipmentBookingUnitOfWork();

const shipmentTrackingUnitOfWork =
  new PostgresShipmentTrackingUnitOfWork();
const courierWebhookUnitOfWork =
  new PostgresCourierWebhookUnitOfWork();
const merchantApiClientRepository =
  new PostgresMerchantApiClientRepository();

const deliveryRequestRepository =
  new PostgresDeliveryRequestRepository();

const deliveryStopRepository =
  new PostgresDeliveryStopRepository();

const deliveryItemRepository =
  new PostgresDeliveryItemRepository();

const courierConfigurationRepository =
  new PostgresCourierConfigurationRepository();

const courierProviderRepository =
  new PostgresCourierProviderRepository();

const quotationAttemptRepository =
  new PostgresDeliveryQuotationAttemptRepository();

const deliveryQuotationRepository =
  new PostgresDeliveryQuotationRepository();

const shipmentRepository =
  new PostgresShipmentRepository();

const secretResolver =
  new LocalEnvironmentSecretResolver();

// Courier provider registry
const mockCourierProvider =
  new MockCourierProvider();

const lalamoveCourierProvider =
  new LalamoveCourierProvider(secretResolver);

const courierProviderRegistry =
  new InMemoryCourierProviderRegistry([
    mockCourierProvider,
    lalamoveCourierProvider
  ]);

// Application services
const merchantAuthenticationService =
  new MerchantAuthenticationService(
    merchantApiClientRepository,
    secretResolver
  );

// Authentication middleware
const authenticateMerchant =
  createMerchantAuthenticationMiddleware(
    merchantAuthenticationService
  );

// Application use cases
const createDeliveryRequestUseCase =
  new CreateDeliveryRequestUseCase(
    deliveryRequestUnitOfWork,
    referenceNumberGenerator
  );

const getDeliveryQuotationsUseCase =
  new GetDeliveryQuotationsUseCase(
    deliveryRequestRepository,
    deliveryStopRepository,
    deliveryItemRepository,
    courierConfigurationRepository,
    courierProviderRepository,
    quotationAttemptRepository,
    courierProviderRegistry,
    quotationResultUnitOfWork,
    referenceNumberGenerator
  );

const selectDeliveryQuotationUseCase =
  new SelectDeliveryQuotationUseCase(
    quotationSelectionUnitOfWork,
    referenceNumberGenerator
  );

const shipmentRequestMapper =
  new ShippingShipmentRequestMapper();

const createShipmentUseCase =
  new CreateShipmentUseCase(
    deliveryStopRepository,
    deliveryItemRepository,
    quotationAttemptRepository,
    courierConfigurationRepository,
    courierProviderRepository,
    courierProviderRegistry,
    shipmentBookingUnitOfWork,
    referenceNumberGenerator,
    shipmentRequestMapper
  );

const trackShipmentUseCase =
  new TrackShipmentUseCase(
    shipmentRepository,
    deliveryRequestRepository,
    deliveryQuotationRepository,
    courierConfigurationRepository,
    courierProviderRepository,
    courierProviderRegistry,
    shipmentTrackingUnitOfWork,
    referenceNumberGenerator
  );
const processCourierWebhookUseCase =
  new ProcessCourierWebhookUseCase(
    courierConfigurationRepository,
    courierProviderRepository,
    secretResolver,
    courierWebhookUnitOfWork,
    referenceNumberGenerator
  );
// HTTP controllers
const deliveryRequestController =
  new DeliveryRequestController(createDeliveryRequestUseCase);

const deliveryQuotationController =
  new DeliveryQuotationController(getDeliveryQuotationsUseCase);

const deliveryQuotationSelectionController =
  new DeliveryQuotationSelectionController(
    selectDeliveryQuotationUseCase
  );

const shipmentController =
  new ShipmentController(createShipmentUseCase);

const shipmentTrackingController =
  new ShipmentTrackingController(trackShipmentUseCase);

  const courierWebhookController =
  new CourierWebhookController(processCourierWebhookUseCase);

// HTTP routes
export const deliveryRequestRouter =
  createDeliveryRequestRouter(
    deliveryRequestController,
    authenticateMerchant
  );

export const deliveryQuotationRouter =
  createDeliveryQuotationRouter(
    deliveryQuotationController,
    authenticateMerchant
  );

export const deliveryQuotationSelectionRouter =
  createDeliveryQuotationSelectionRouter(
    deliveryQuotationSelectionController,
    authenticateMerchant
  );

export const shipmentRouter =
  createShipmentRouter(
    shipmentController,
    authenticateMerchant
  );

export const shipmentTrackingRouter =
  createShipmentTrackingRouter(
    shipmentTrackingController,
    authenticateMerchant
  );

const cancelShipmentUseCase = new CancelShipmentUseCase(
  deliveryQuotationRepository,
  courierConfigurationRepository,
  courierProviderRepository,
  courierProviderRegistry,
  shipmentBookingUnitOfWork,
  referenceNumberGenerator
);

const shipmentCancellationController =
  new ShipmentCancellationController(cancelShipmentUseCase);

export const shipmentCancellationRouter =
  createShipmentCancellationRouter(
    shipmentCancellationController,
    authenticateMerchant
  );

  export const courierWebhookRouter =
  createCourierWebhookRouter(courierWebhookController);