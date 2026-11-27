
import { PostgresReferenceNumberGenerator } from "./database/postgres-reference-number-generator.js";
import { PostgresDeliveryRequestUnitOfWork } from "./database/postgres-delivery-request-unit-of-work.js";
import { PostgresMerchantApiClientRepository } from "./database/repositories/merchant-api-client.repository.js";

import { LocalEnvironmentSecretResolver } from "./security/local-environment-secret-resolver.js";

import { CreateDeliveryRequestUseCase } from "../application/use-cases/create-delivery-request.use-case.js";
import { MerchantAuthenticationService } from "../application/services/merchant-authentication.service.js";

import { DeliveryRequestController } from "../presentation/http/controllers/delivery-request.controller.js";
import { createDeliveryRequestRouter } from "../presentation/http/routes/delivery-request.routes.js";
import { createMerchantAuthenticationMiddleware } from "../presentation/http/middlewares/merchant-authentication.middleware.js";

// Infrastructure dependencies
const referenceNumberGenerator =
  new PostgresReferenceNumberGenerator();

const deliveryRequestUnitOfWork =
  new PostgresDeliveryRequestUnitOfWork();

const merchantApiClientRepository =
  new PostgresMerchantApiClientRepository();

const secretResolver =
  new LocalEnvironmentSecretResolver();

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

// HTTP controllers
const deliveryRequestController =
  new DeliveryRequestController(createDeliveryRequestUseCase);

// HTTP routes
export const deliveryRequestRouter =
  createDeliveryRequestRouter(
    deliveryRequestController,
    authenticateMerchant
  );
