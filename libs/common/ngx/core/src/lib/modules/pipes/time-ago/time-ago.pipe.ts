import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'timeAgo',
    pure: false,
    standalone: false
})
export class TimeAgoPipe implements PipeTransform {
  public transform(value: string | Date, now: string | number | Date = Date.now()): string {
    if (value == null || value === '') {
      throw new Error('Heartbeat timestamp is required');
    }

    const then = value instanceof Date ? value.getTime() : Date.parse(String(value));

    if (Number.isNaN(then)) {
      throw new Error('Heartbeat timestamp is invalid');
    }

    const current = now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(String(now));
    const ageMs = Math.max(0, current - then);

    if (ageMs < 10_000) {
      return 'Now';
    }

    const seconds = Math.floor(ageMs / 1000);

    if (seconds < 60) {
      return this.formatAge(seconds, 'second');
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
      return this.formatAge(minutes, 'minute');
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
      return this.formatAge(hours, 'hour');
    }

    return this.formatAge(Math.floor(hours / 24), 'day');
  }

  private formatAge(amount: number, unit: string): string {
    const titledUnit = `${unit.charAt(0).toUpperCase()}${unit.slice(1)}`;

    return `${amount} ${amount === 1 ? titledUnit : `${titledUnit}s`} Ago`;
  }
}
