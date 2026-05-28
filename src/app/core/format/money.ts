export interface MoneyOptions {
  /** ISO 4217 code, e.g. 'USD', 'EUR', 'CRC'. */
  currency?: string;
  /** BCP 47 locale, e.g. 'en-US', 'es-CR'. */
  locale?: string;
}

// Defaults — override per store (or wire to ConfigService).
const DEFAULTS: Required<MoneyOptions> = { currency: 'USD', locale: 'en-US' };

/**
 * Format a monetary amount via `Intl.NumberFormat`. `amount` is in major units
 * (e.g. 9.99). If you store integer cents, divide by 100 before calling.
 */
export function formatMoney(amount: number, opts: MoneyOptions = {}): string {
  const { currency, locale } = { ...DEFAULTS, ...opts };
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}
