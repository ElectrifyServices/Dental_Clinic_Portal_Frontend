import JsBarcode from "jsbarcode";

/**
 * Generates a Code128 barcode locally and returns it as an SVG data URL.
 * Replaces the earlier call to an external barcode web service, so patient codes
 * are no longer sent to a third party (audit finding 5 / DPDP).
 */
export function code128DataUrl(text: string): string {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(svg, text, { format: "CODE128", displayValue: false, height: 60, margin: 0, width: 2.5 });
  const xml = new XMLSerializer().serializeToString(svg);
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(xml)))}`;
}
