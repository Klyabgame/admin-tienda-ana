import { CURRENCY, LOCALE } from '../../core/config/app.constants';

const currencyFormatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });
const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });

export function formatPen(value: number): string {
  return currencyFormatter.format(value);
}

export function formatDateTime(iso: string): string {
  return dateFormatter.format(new Date(iso));
}
