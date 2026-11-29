
import { DeliveryRequestStatus } from "../../domain/enums/delivery-request-status.enum.js";
import { QuotationStatus } from "../../domain/enums/quotation-status.enum.js";
import { QuotationStatusChangeActorType } from "../../domain/enums/quotation-status-change-actor-type.enum.js";
import { StatusChangeActorType } from "../../domain/enums/status-change-actor-type.enum.js";

import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";
import { QuotationSelectionUnitOfWork } from "../../domain/interfaces/quotation-selection-unit-of-work.interface.js";

import { DeliveryQuotationStatusHistory } from "../../domain/entities/delivery-quotation-status-history.entity.js";
import { DeliveryRequestStatusHistory } from "../../domain/entities/delivery-request-status-history.entity.js";

export class SelectDeliveryQuotationUseCase {
  constructor(
    private readonly quotationSelectionUnitOfWork: QuotationSelectionUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) {}

  async execute(
    deliveryRequestRefNo: string,
    deliveryQuotationRefNo: string,
    merchantRefNo: string
  ): Promise<void> {
    await this.quotationSelectionUnitOfWork.execute(async (repositories) => {
      // 1. Lock the delivery request to prevent concurrent selections.
      const deliveryRequest =
        await repositories.deliveryRequests.findByRefNoForUpdate(
          deliveryRequestRefNo
        );

      if (!deliveryRequest || !deliveryRequest.isActive) {
        throw new Error("Delivery request not found.");
      }

      // 2. Verify merchant ownership.
      if (deliveryRequest.merchantRefNo !== merchantRefNo) {
        throw new Error("Delivery request not found.");
      }

      // 3. Only quoted requests can proceed.
      if (deliveryRequest.currentStatus !== DeliveryRequestStatus.QUOTED) {
        throw new Error(
          "This delivery request is not available for quotation selection."
        );
      }

      // 4. Find and validate the selected quotation.
      const quotations =
        await repositories.quotations.findAllByDeliveryRequestRefNo(
          deliveryRequestRefNo
        );

      const selectedQuotation = quotations.find(
        (quotation) => quotation.refNo === deliveryQuotationRefNo
      );

      if (!selectedQuotation || !selectedQuotation.isActive) {
        throw new Error("Delivery quotation not found.");
      }

      if (selectedQuotation.currentStatus !== QuotationStatus.RECEIVED) {
        throw new Error("This quotation is no longer available for selection.");
      }

      const now = new Date();

      if (
        selectedQuotation.validUntil !== null &&
        selectedQuotation.validUntil.getTime() <= now.getTime()
      ) {
        throw new Error("This quotation has expired.");
      }

      // 5. Update all received quotations and record their histories.
      for (const quotation of quotations) {
        if (
          !quotation.isActive ||
          quotation.currentStatus !== QuotationStatus.RECEIVED
        ) {
          continue;
        }

        let newStatus: QuotationStatus;

        if (quotation.refNo === selectedQuotation.refNo) {
          newStatus = QuotationStatus.SELECTED;
        } else if (
          quotation.validUntil !== null &&
          quotation.validUntil.getTime() <= now.getTime()
        ) {
          newStatus = QuotationStatus.EXPIRED;
        } else {
          newStatus = QuotationStatus.REJECTED;
        }

        const updatedQuotation = {
          ...quotation,
          currentStatus: newStatus,
          updatedOn: now
        };

        const savedQuotation =
          await repositories.quotations.update(updatedQuotation);

        if (!savedQuotation) {
          throw new Error(
            `Failed to update quotation ${quotation.refNo}.`
          );
        }

        const quotationHistory: DeliveryQuotationStatusHistory = {
          refNo: await this.referenceNumberGenerator.generate("QH"),
          deliveryQuotationRefNo: quotation.refNo,
          status: newStatus,
          remarks:
            newStatus === QuotationStatus.SELECTED
              ? "Quotation selected by buyer."
              : newStatus === QuotationStatus.EXPIRED
                ? "Quotation expired before selection."
                : "Quotation rejected because another quotation was selected.",
          changedByType: QuotationStatusChangeActorType.BUYER,
          changedByRef: null,
          createdOn: now
        };

        await repositories.quotationStatusHistory.create(quotationHistory);
      }

      // 6. Confirm the delivery request.
      const updatedRequest = {
        ...deliveryRequest,
        currentStatus: DeliveryRequestStatus.CONFIRMED,
        updatedOn: now
      };

      const savedRequest =
        await repositories.deliveryRequests.update(updatedRequest);

      if (!savedRequest) {
        throw new Error("Failed to confirm delivery request.");
      }

      // 7. Record delivery request status history.
      const requestHistory: DeliveryRequestStatusHistory = {
        refNo: await this.referenceNumberGenerator.generate("RH"),
        deliveryRequestRefNo,
        status: DeliveryRequestStatus.CONFIRMED,
        remarks: "Delivery quotation selected by buyer.",
        changedByType: StatusChangeActorType.BUYER,
        changedByRef: null,
        createdOn: now
      };

      await repositories.deliveryRequestStatusHistory.create(requestHistory);
    });
  }
}
