export { cn } from "cn"

export const formatCompactNumber = (value: number, locale = 'pt-br') => {
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
};