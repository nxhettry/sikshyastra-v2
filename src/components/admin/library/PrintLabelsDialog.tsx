"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Printer, Download, Eye, Settings, BarChart3 } from "lucide-react";
import jsPDF from "jspdf";

interface PrintLabelsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book?: any;
}

export function PrintLabelsDialog({
  open,
  onOpenChange,
  book,
}: PrintLabelsDialogProps) {
  const [selectedCopies, setSelectedCopies] = useState<string[]>([]);
  const [labelSize, setLabelSize] = useState("3x1");
  const [includeTitle, setIncludeTitle] = useState(true);
  const [includeAuthor, setIncludeAuthor] = useState(true);
  const [includeCategory, setIncludeCategory] = useState(false);
  const [includeLocation, setIncludeLocation] = useState(true);
  const [fontSize, setFontSize] = useState("12");
  const [showPreview, setShowPreview] = useState(false);

  const getDisplayValue = (value: unknown) => {
    if (value == null || value === "") return "";
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record.name === "string") return record.name;
      if (typeof record.title === "string") return record.title;
      if (typeof record.label === "string") return record.label;
    }
    return "";
  };

  const categoryLabel = getDisplayValue(book.category);

  useEffect(() => {
    if (!open) {
      return;
    }

    setSelectedCopies([]);
    setShowPreview(false);
  }, [book?._id, open]);

  if (!book) return null;

  const handleCopySelection = (barcode: string, checked: boolean) => {
    if (checked) {
      setSelectedCopies([...selectedCopies, barcode]);
    } else {
      setSelectedCopies(selectedCopies.filter((bc) => bc !== barcode));
    }
  };

  const selectAllCopies = () => {
    const availableCopies =
      book.copies?.filter((copy: any) => copy.status === "available") || [];
    setSelectedCopies(availableCopies.map((copy: any) => copy.barcode));
  };

  const clearSelection = () => {
    setSelectedCopies([]);
  };

  // Generates a Code-128 barcode as an SVG string. We render into a detached
  // SVG element using jsbarcode and serialise the result so we can embed it
  // inline both in print HTML and React previews.
  // `width` = X-dimension in mm (narrow bar width); narrower = more chars fit
  // but is harder for scanners. 0.33mm is at the lower end of "reliable for
  // most handheld scanners" for Code-128.
  const generateBarcodeSvg = (
    text: string,
    options: { widthMm?: number; heightMm?: number; displayValue?: boolean } = {}
  ) => {
    if (typeof window === "undefined") return "";
    const widthMm = options.widthMm ?? 0.33;
    const heightMm = options.heightMm ?? 10;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    try {
      JsBarcode(svg, text, {
        format: "CODE128",
        // jsbarcode width is in pixels per module; we treat 1px ≈ 1 module
        // and scale via SVG viewBox/CSS in the consumer.
        width: 2,
        height: 60,
        displayValue: options.displayValue ?? false,
        margin: 0,
        background: "#ffffff",
        lineColor: "#000000",
      });
      // Force the SVG to scale to physical mm — many scanners need at least
      // ~0.25mm narrow bars to read reliably.
      const modulesAttr = svg.getAttribute("width");
      const modules = modulesAttr ? Number.parseFloat(modulesAttr) : 0;
      // jsbarcode emits width = numberOfModules * options.width
      const numModules = modules > 0 ? modules / 2 : 0;
      const physicalWidthMm = numModules * widthMm;
      svg.setAttribute("width", `${physicalWidthMm}mm`);
      svg.setAttribute("height", `${heightMm}mm`);
      svg.removeAttribute("xmlns:xlink");
      return new XMLSerializer().serializeToString(svg);
    } catch (err) {
      // Fall back to the human-readable code if the input is invalid.
      console.error("Failed to render Code-128 barcode for", text, err);
      return `<text x="0" y="12">${text}</text>`;
    }
  };

  const handlePrint = () => {
    if (selectedCopies.length === 0) return;

    // Create printable content
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Book Labels - ${book.title}</title>
          <style>
            @media print {
              @page {
                margin: 0.5in;
                size: ${labelSize === "3x1" ? "3in 1in" : "2in 1in"};
              }
              body { margin: 0; }
            }
            
            body {
              font-family: Arial, sans-serif;
              font-size: ${fontSize}px;
            }
            
            .label {
              width: ${labelSize === "3x1" ? "3in" : "2in"};
              height: 1in;
              border: 1px solid #000;
              padding: 4px;
              margin: 2px;
              page-break-inside: avoid;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
            }
            
            .barcode {
              text-align: center;
              display: flex;
              justify-content: center;
            }

            .barcode svg {
              max-width: 100%;
              height: auto;
              display: block;
            }

            .barcode-text {
              text-align: center;
              font-family: 'Courier New', monospace;
              font-size: 8px;
              margin-top: 1px;
              letter-spacing: 1px;
            }
            
            .book-info {
              font-size: ${Math.max(6, parseInt(fontSize) - 2)}px;
              line-height: 1.1;
            }
            
            .title {
              font-weight: bold;
              margin-bottom: 1px;
            }
            
            .author {
              margin-bottom: 1px;
            }
            
            .category {
              font-style: italic;
              margin-bottom: 1px;
            }
            
            .location {
              font-size: ${Math.max(6, parseInt(fontSize) - 3)}px;
              color: #666;
            }
          </style>
        </head>
        <body>
          ${selectedCopies
            .map((barcode) => {
              const copy = book.copies?.find((c: any) => c.barcode === barcode);
              // Bar height auto-shrinks for the 2"×1" labels so the barcode
              // doesn't overflow vertically when extra info is shown.
              const barcodeSvg = generateBarcodeSvg(barcode, {
                widthMm: labelSize === "3x1" ? 0.36 : 0.28,
                heightMm: labelSize === "3x1" ? 11 : 8,
              });
              return `
              <div class="label">
                <div class="book-info">
                  ${includeTitle ? `<div class="title">${book.title}</div>` : ""}
                  ${includeAuthor ? `<div class="author">by ${book.author}</div>` : ""}
                  ${includeCategory && categoryLabel ? `<div class="category">${categoryLabel}</div>` : ""}
                  ${includeLocation && copy?.location ? `<div class="location">${copy.location}</div>` : ""}
                </div>
                <div>
                  <div class="barcode">${barcodeSvg}</div>
                  <div class="barcode-text">${barcode}</div>
                </div>
              </div>
            `;
            })
            .join("")}
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  // Renders a barcode to a Base64 PNG dataURL via an off-DOM canvas. jsPDF can
  // embed PNG images at arbitrary sizes without losing scan-line fidelity.
  const renderBarcodeDataUrl = (text: string): string => {
    if (typeof document === "undefined") return "";
    const canvas = document.createElement("canvas");
    try {
      JsBarcode(canvas, text, {
        format: "CODE128",
        // Higher pixel density → sharper bars in PDF. We keep width = 3 so
        // a 12-char barcode is ~400-500 px wide which scales nicely in print.
        width: 3,
        height: 80,
        displayValue: false,
        margin: 0,
        background: "#ffffff",
        lineColor: "#000000",
      });
      return canvas.toDataURL("image/png");
    } catch (err) {
      console.error("Failed to render barcode for PDF:", text, err);
      return "";
    }
  };

  const handleDownloadPDF = () => {
    if (selectedCopies.length === 0) return;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 10;
    const gutterX = 6;
    const gutterY = 6;
    const columns = 2;
    const rowsPerPage = 4;
    const cellWidth = (pageWidth - margin * 2 - gutterX) / columns;
    const cellHeight = (pageHeight - margin * 2 - gutterY * (rowsPerPage - 1)) / rowsPerPage;
    const fontSizeMm = Number.parseInt(fontSize, 10);

    selectedCopies.forEach((barcode, index) => {
      if (index > 0 && index % (columns * rowsPerPage) === 0) {
        doc.addPage("a4", "portrait");
      }

      const pageIndex = index % (columns * rowsPerPage);
      const row = Math.floor(pageIndex / columns);
      const column = pageIndex % columns;
      const x = margin + column * (cellWidth + gutterX);
      const y = margin + row * (cellHeight + gutterY);
      const copy = book.copies?.find((item: any) => item.barcode === barcode);

      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.3);
      doc.rect(x, y, cellWidth, cellHeight);

      const centerX = x + cellWidth / 2;
      let textY = y + 10;

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(Math.max(10, fontSizeMm + 2));
      if (includeTitle) {
        doc.text(String(book.title ?? ""), centerX, textY, { align: "center", maxWidth: cellWidth - 6 });
        textY += 8;
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(Math.max(8, fontSizeMm));
      if (includeAuthor) {
        doc.text(`by ${String(book.author ?? "")}`, centerX, textY, { align: "center", maxWidth: cellWidth - 6 });
        textY += 6;
      }

      if (includeCategory && categoryLabel) {
        doc.text(categoryLabel, centerX, textY, { align: "center", maxWidth: cellWidth - 6 });
        textY += 6;
      }

      if (includeLocation && copy?.location) {
        doc.setTextColor(90, 90, 90);
        doc.text(String(copy.location), centerX, textY, { align: "center", maxWidth: cellWidth - 6 });
        doc.setTextColor(0, 0, 0);
      }

      // Real scannable Code-128 barcode image. We position it bottom-centered
      // inside the label cell and reserve ~14mm of vertical space below for
      // the barcode + human-readable code text.
      const barcodeDataUrl = renderBarcodeDataUrl(String(barcode));
      if (barcodeDataUrl) {
        const barcodeHeightMm = 10;
        const barcodeMarginMm = 2;
        const barcodeWidthMm = Math.min(cellWidth - 4, cellWidth - 4);
        const barcodeX = x + (cellWidth - barcodeWidthMm) / 2;
        const barcodeY = y + cellHeight - barcodeHeightMm - 6;
        doc.addImage(
          barcodeDataUrl,
          "PNG",
          barcodeX,
          barcodeY,
          barcodeWidthMm,
          barcodeHeightMm
        );
        void barcodeMarginMm;
      }
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.text(String(barcode), centerX, y + cellHeight - 2, {
        align: "center",
        maxWidth: cellWidth - 6,
      });
    });

    doc.save(`book-labels-${String(book.title ?? "book").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf`);
  };

  const LabelPreview = ({ barcode }: { barcode: string }) => {
    const copy = book.copies?.find((c: any) => c.barcode === barcode);
    const barcodeRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
      if (!barcodeRef.current) return;
      try {
        JsBarcode(barcodeRef.current, barcode, {
          format: "CODE128",
          width: 1.4,
          height: 28,
          displayValue: false,
          margin: 0,
          background: "#ffffff",
          lineColor: "#000000",
        });
      } catch (err) {
        // Ignore render errors in preview; print path has its own fallback.
      }
    }, [barcode]);

    return (
      <div
        className="border border-gray-300 p-2 bg-white"
        style={{
          width: labelSize === "3x1" ? "180px" : "120px",
          height: "60px",
          fontSize: `${parseInt(fontSize) - 2}px`,
        }}
      >
        <div className="flex flex-col justify-between h-full">
          <div className="space-y-0.5">
            {includeTitle && (
              <div className="font-bold text-xs leading-tight truncate">
                {book.title}
              </div>
            )}
            {includeAuthor && (
              <div className="text-xs leading-tight truncate">
                by {book.author}
              </div>
            )}
            {includeCategory && (
              <div className="text-xs italic truncate">{categoryLabel}</div>
            )}
            {includeLocation && copy?.location && (
              <div className="text-xs text-gray-600 truncate">
                {copy.location}
              </div>
            )}
          </div>
          <div className="text-center flex flex-col items-center">
            <svg ref={barcodeRef} className="max-w-full h-7" />
            <div className="text-[10px] font-mono tracking-wider">
              {barcode}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-5 w-5" />
            Print Book Labels - {book.title}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-180px)] pr-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Settings Panel */}
            <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Label Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Label Size</Label>
                  <Select value={labelSize} onValueChange={setLabelSize}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3x1">3" × 1" (Standard)</SelectItem>
                      <SelectItem value="2x1">2" × 1" (Small)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Font Size</Label>
                  <Select value={fontSize} onValueChange={setFontSize}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="8">8px (Extra Small)</SelectItem>
                      <SelectItem value="10">10px (Small)</SelectItem>
                      <SelectItem value="12">12px (Medium)</SelectItem>
                      <SelectItem value="14">14px (Large)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="space-y-3">
                  <Label>Include Information</Label>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="title"
                      checked={includeTitle}
                      onCheckedChange={(checked) => setIncludeTitle(checked === true)}
                    />
                    <Label htmlFor="title" className="text-sm">
                      Book Title
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="author"
                      checked={includeAuthor}
                      onCheckedChange={(checked) => setIncludeAuthor(checked === true)}
                    />
                    <Label htmlFor="author" className="text-sm">
                      Author
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="category"
                      checked={includeCategory}
                      onCheckedChange={(checked) => setIncludeCategory(checked === true)}
                    />
                    <Label htmlFor="category" className="text-sm">
                      Category
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="location"
                      checked={includeLocation}
                      onCheckedChange={(checked) => setIncludeLocation(checked === true)}
                    />
                    <Label htmlFor="location" className="text-sm">
                      Shelf Location
                    </Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Select Copies
                  </span>
                  <Badge variant="secondary">
                    {selectedCopies.length} selected
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllCopies}
                    className="flex-1"
                  >
                    Select All Available
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearSelection}
                    className="flex-1"
                  >
                    Clear
                  </Button>
                </div>

                <ScrollArea className="h-48">
                  <div className="space-y-2">
                    {book.copies?.map((copy: any, index: number) => (
                      <div
                        key={copy.barcode}
                        className={`p-2 border rounded ${copy.status !== "available" ? "opacity-50" : ""}`}
                      >
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={copy.barcode}
                            checked={selectedCopies.includes(copy.barcode)}
                            onCheckedChange={(checked) =>
                              handleCopySelection(
                                copy.barcode,
                                checked as boolean,
                              )
                            }
                            disabled={copy.status !== "available"}
                          />
                          <div className="flex-1">
                            <Label
                              htmlFor={copy.barcode}
                              className="text-sm font-mono"
                            >
                              {copy.barcode}
                            </Label>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge
                                className="text-xs"
                                variant={
                                  copy.status === "available"
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {copy.status}
                              </Badge>
                              {copy.location && (
                                <span className="text-xs text-gray-500">
                                  {copy.location}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Preview Panel */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-sm flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Eye className="h-4 w-4" />
                    Label Preview
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPreview(!showPreview)}
                  >
                    {showPreview ? "Hide" : "Show"} Preview
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {showPreview && selectedCopies.length > 0 ? (
                  <ScrollArea className="h-96">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-gray-50">
                      {selectedCopies.map((barcode) => (
                        <LabelPreview key={barcode} barcode={barcode} />
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="h-96 flex items-center justify-center text-center text-gray-500">
                    <div>
                      <Printer className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                      <p className="mb-2">
                        Select copies and enable preview to see labels
                      </p>
                      <p className="text-sm">
                        {selectedCopies.length === 0
                          ? "No copies selected for printing"
                          : `${selectedCopies.length} copies selected`}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            </div>
          </div>
        </ScrollArea>

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-4 border-t shrink-0">
          <div className="text-sm text-gray-500">
            {selectedCopies.length} labels ready to print
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              onClick={handleDownloadPDF}
              disabled={selectedCopies.length === 0}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            <Button
              onClick={handlePrint}
              disabled={selectedCopies.length === 0}
              className="gap-2"
            >
              <Printer className="h-4 w-4" />
              Print Labels ({selectedCopies.length})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
