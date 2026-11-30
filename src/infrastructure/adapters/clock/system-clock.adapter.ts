import type { ClockPort } from '../../../domain/ports/outbound/clock.port';

export class SystemClockAdapter implements ClockPort {
  public now(): Date {
    return new Date();
  }
}

export class FixedClockAdapter implements ClockPort {
  private currentTime: Date;

  constructor(initialTime: Date = new Date('2026-11-30T15:00:00.000Z')) {
    this.currentTime = new Date(initialTime.getTime());
  }

  public now(): Date {
    return new Date(this.currentTime.getTime());
  }

  public advanceMinutes(minutes: number): void {
    this.currentTime = new Date(
      this.currentTime.getTime() + minutes * 60 * 1000
    );
  }
}
