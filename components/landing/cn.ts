import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind class merge, for the landing page only (the app itself uses Mantine). */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
