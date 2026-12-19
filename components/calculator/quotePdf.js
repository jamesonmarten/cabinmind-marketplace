/**
 * components/calculator/quotePdf.js
 * Builds a branded, downloadable PDF summary of the customer's quote using jsPDF.
 * Pure DOM/browser-only helper — must only be called from a click handler.
 */
import jsPDF from 'jspdf';
import { formatPrice } from '../../lib/calculator/pricingEngine';

const FOREST = [47, 72, 35];   // matches tailwind forest-700
const EMBER  = [242, 113, 31]; // matches tailwind ember-500
const INK    = [40, 35, 28];

export function downloadQuotePdf(quote, lead) {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const marginX = 48;
  let y = 56;

  // Header
  doc.setFillColor(...FOREST);
  doc.rect(0, 0, 612, 90, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Dev Cabin Technologies', marginX, 45);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Pewaukee, WI · Project Cost Estimate', marginX, 65);

  const prepared = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  y = 120;
  doc.setTextColor(...INK);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`Prepared for: ${lead.business || lead.name || 'Your Business'}`, marginX, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  y += 16;
  doc.text(`Contact: ${lead.name || ''}${lead.email ? ` · ${lead.email}` : ''}`, marginX, y);
  y += 14;
  doc.setTextColor(...EMBER);
  doc.text(`Prepared ${prepared} from published starting prices`, marginX, y);
  doc.setTextColor(...INK);
  y += 28;

  // Line items table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Itemized Estimate', marginX, y);
  y += 16;
  doc.setFontSize(9);

  quote.lineItems.forEach(li => {
    if (y > 720) { doc.addPage(); y = 56; }
    doc.setFont('helvetica', 'bold');
    doc.text(`${li.label}${li.perUnit && li.quantity > 1 ? ` x ${li.quantity}` : ''}`, marginX, y);
    doc.setFont('helvetica', 'normal');
    const priceText = li.hourlyRate != null
      ? `$${li.hourlyRate}/hour, estimated on a call`
      : [
          li.oneTime ? `One-time: ${formatPrice(li.oneTime)}` : null,
          li.monthly ? `Monthly: ${formatPrice(li.monthly)}` : null,
        ].filter(Boolean).join('  ·  ');
    doc.text(priceText, 360, y);
    y += 13;
    if (li.description) {
      const lines = doc.splitTextToSize(li.description, 500);
      doc.setTextColor(110, 110, 110);
      doc.text(lines, marginX, y);
      doc.setTextColor(...INK);
      y += lines.length * 11 + 6;
    }
  });

  y += 10;
  doc.setDrawColor(...FOREST);
  doc.line(marginX, y, 564, y);
  y += 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  if (quote.oneTime) {
    doc.text('One-time total:', marginX, y);
    doc.setTextColor(...EMBER);
    doc.text(formatPrice(quote.oneTime), 260, y);
    doc.setTextColor(...INK);
    y += 20;
  }

  if (quote.monthly) {
    doc.text('Monthly total:', marginX, y);
    doc.setTextColor(...EMBER);
    doc.text(`${formatPrice(quote.monthly)}/mo${quote.minimumMonths ? ` (${quote.minimumMonths}-month minimum)` : ''}`, 260, y);
    doc.setTextColor(...INK);
    y += 20;
  }

  if (quote.scopedItems.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Hourly CRM work is estimated after a short scoping call.', marginX, y);
    y += 20;
  }

  y += 10;
  doc.setFontSize(8);
  doc.setTextColor(130, 130, 130);
  doc.text('Estimate from published starting prices, not a quote. Scope and a fixed price are agreed in writing before work starts.', marginX, 748);
  doc.text('Third-party costs (hosting, licenses, AWS usage, ad spend) are billed separately. · info@devcabin.tech · devcabin.tech/pricing', marginX, 760);

  doc.save(`dev-cabin-quote-${(lead.business || 'estimate').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}
