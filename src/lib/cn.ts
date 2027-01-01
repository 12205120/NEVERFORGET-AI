import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merges Tailwind class lists deterministically while respecting specificity. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
