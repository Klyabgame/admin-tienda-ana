import { Pipe, PipeTransform } from '@angular/core';
import { formatDateTime, formatPen } from '../utils/format';

@Pipe({ name: 'penCurrency' })
export class PenCurrencyPipe implements PipeTransform {
  transform(value: number): string {
    return formatPen(value);
  }
}

@Pipe({ name: 'localeDateTime' })
export class LocaleDateTimePipe implements PipeTransform {
  transform(value: string): string {
    return formatDateTime(value);
  }
}
