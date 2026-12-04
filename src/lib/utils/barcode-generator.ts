/**
 * Client-side barcode utilities (no database access)
 * For server-side operations with database access, use API endpoints
 */

/**
 * Generates fallback barcodes using timestamp (client-side only)
 * For production use, prefer API-generated barcodes with database validation
 */
export function generateFallbackBarcodes(quantity: number): string[] {
    const year = new Date().getFullYear();
    const prefix = `LIB-${year}-`;
    const timestamp = Date.now();
    const barcodes: string[] = [];
    
    for (let i = 0; i < quantity; i++) {
        const number = (timestamp + i).toString().slice(-3).padStart(3, '0');
        barcodes.push(`${prefix}${number}`);
    }
    
    return barcodes;
}

/**
 * Validates that a barcode follows the correct format
 */
export function isValidBarcodeFormat(barcode: string): boolean {
    return /^LIB-\d{4}-\d{3}$/.test(barcode);
}

/**
 * Generates a sample barcode format for preview purposes
 */
export function generateSampleBarcode(): string {
    const year = new Date().getFullYear();
    return `LIB-${year}-001`;
}

/**
 * Gets the current year for barcode prefix
 */
export function getCurrentBarcodePrefix(): string {
    const year = new Date().getFullYear();
    return `LIB-${year}-`;
}