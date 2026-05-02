import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Brzycki Formula for 1RM: 1RM = Weight / (1.0278 - (0.0278 * reps))
 * Only accurate for reps <= 10.
 * For reps > 10, Epley formula: 1RM = Weight * (1 + (reps / 30))
 */
export function calculate1RM(weight: number, reps: number): number {
  if (reps === 1) return weight;
  if (reps <= 10) {
    return weight / (1.0278 - (0.0278 * reps));
  }
  return weight * (1 + (reps / 30));
}

export function calculateVolume(weight: number, reps: number, sets: number): number {
  return weight * reps * sets;
}
