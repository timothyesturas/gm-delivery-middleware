import { CourierOperationRepository } from "../../domain/interfaces/courier-operation-repository.interface.js";

export class CourierOperationRecoveryWorker {
  private interval: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;

  constructor(
    private readonly courierOperationRepository: CourierOperationRepository,
    private readonly intervalMilliseconds = 60_000,
    private readonly staleAfterMilliseconds = 15 * 60_000
  ) {}

  start(): void {
    if (this.interval) {
      return;
    }

    void this.recover();

    this.interval = setInterval(() => {
      void this.recover();
    }, this.intervalMilliseconds);

    console.log("Courier operation recovery worker started.");
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    console.log("Courier operation recovery worker stopped.");
  }

  private async recover(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;

    try {
      const staleBefore = new Date(
        Date.now() - this.staleAfterMilliseconds
      );

      const recoveredCount =
        await this.courierOperationRepository.recoverInterrupted(
          staleBefore
        );

      if (recoveredCount > 0) {
        console.log(
          `Courier operation recovery updated ${recoveredCount} interrupted operation(s).`
        );
      }
    } catch (error) {
      console.error("Courier operation recovery failed:", error);
    } finally {
      this.isRunning = false;
    }
  }
}