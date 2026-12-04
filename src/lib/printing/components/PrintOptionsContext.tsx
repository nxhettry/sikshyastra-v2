'use client';
import { createContext, useContext } from 'react';
import type { PrintOptions, PrintPartKey } from '../types';
import { isPartShown } from '../options';

export const EMPTY_OPTIONS: PrintOptions = {};
export const PrintOptionsContext = createContext<PrintOptions>(EMPTY_OPTIONS);

/** Shared print parts ask this instead of receiving an options prop through every template. */
export function usePrintPart(part: PrintPartKey) {
  return isPartShown(useContext(PrintOptionsContext), part);
}
