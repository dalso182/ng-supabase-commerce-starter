/** Error codes returned by the validate_coupon RPC. */
export type CouponErrorCode = 'NOT_FOUND' | 'EXPIRED' | 'MIN_NOT_MET';

/** User-facing (Spanish) message for a validate_coupon error. */
export function couponErrorMessage(code: string, gap?: number): string {
  switch (code) {
    case 'NOT_FOUND':
      return 'Cupón no válido.';
    case 'EXPIRED':
      return 'Este cupón ha expirado.';
    case 'MIN_NOT_MET':
      return gap && gap > 0
        ? `Te faltan ${gap.toFixed(2)} para usar este cupón.`
        : 'No alcanzas el monto mínimo de compra.';
    default:
      return 'No se pudo aplicar el cupón.';
  }
}
