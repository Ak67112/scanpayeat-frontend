import { Order } from '../types';

export type ThermalPaperWidth = '58mm' | '80mm';

export interface ThermalHotelHeader {
  name: string;
  branchName?: string | null;
  address?: string | null;
  phone?: string | null;
  gstNumber?: string | null;
  gstEnabled?: boolean;
}

function escapeHtml(text?: string | null): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildThermalReceiptHtml(
  order: Order,
  hotel: ThermalHotelHeader,
  paperWidth: ThermalPaperWidth = '58mm'
): string {
  const is58 = paperWidth === '58mm';
  const pageWidth = is58 ? '58mm' : '80mm';
  const contentWidth = is58 ? '48mm' : '72mm';
  const fontSize = is58 ? '11px' : '12px';

  const dateObj = order.createdAt ? new Date(order.createdAt) : new Date();
  const formattedDate = dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = dateObj.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const subtotal = Number(order.subtotal || 0);
  const discount = Number(order.discountAmount || 0) + Number((order as any).offerDiscount || 0);
  const packing = Number((order as any).packingCharge || 0);
  const cgst = Number(order.cgstAmount || 0);
  const sgst = Number(order.sgstAmount || 0);
  const tax = Number(order.tax || 0);
  const total = Number(order.totalAmount ?? order.total ?? 0);

  const itemsRows = (order.items || [])
    .map((item) => {
      const unitPrice = Number(item.unitPrice || 0);
      const lineTotal = Number(item.lineTotal || unitPrice * item.quantity);
      const customText =
        Array.isArray(item.customizations) && item.customizations.length > 0
          ? `<div class="sub-line">+ ${escapeHtml(item.customizations.map((c) => c.optionName).join(', '))}</div>`
          : '';
      const noteText = item.notes
        ? `<div class="sub-line">Note: ${escapeHtml(item.notes)}</div>`
        : '';

      return `
        <tr>
          <td class="col-item">
            <div class="item-name">${escapeHtml(item.productName)}</div>
            ${customText}
            ${noteText}
          </td>
          <td class="col-qty">${item.quantity}</td>
          <td class="col-rate">${unitPrice.toFixed(0)}</td>
          <td class="col-amt">${lineTotal.toFixed(2)}</td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeHtml(order.orderCode)}</title>
  <style>
    @page {
      size: ${pageWidth} auto;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      width: ${contentWidth};
      margin: 0 auto;
      padding: 6px 2px 14px;
      font-family: 'Courier New', Courier, monospace;
      font-size: ${fontSize};
      line-height: 1.3;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .hotel-name {
      font-size: ${is58 ? '14px' : '16px'};
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .small { font-size: ${is58 ? '9.5px' : '10.5px'}; }
    .divider {
      border-top: 1px dashed #000;
      margin: 5px 0;
    }
    .solid-divider {
      border-top: 1.5px solid #000;
      margin: 5px 0;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      gap: 4px;
      font-size: ${is58 ? '10px' : '11px'};
    }
    .token-box {
      border: 1.5px solid #000;
      padding: 3px 6px;
      margin: 5px 0;
      text-align: center;
      font-weight: 900;
      font-size: ${is58 ? '13px' : '15px'};
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      text-align: left;
      font-size: ${is58 ? '9.5px' : '10.5px'};
      border-bottom: 1px dashed #000;
      padding: 3px 0;
    }
    td {
      vertical-align: top;
      padding: 3px 0;
      font-size: ${is58 ? '10px' : '11px'};
    }
    .col-item { width: 48%; padding-right: 3px; }
    .col-qty { width: 12%; text-align: center; }
    .col-rate { width: 18%; text-align: right; }
    .col-amt { width: 22%; text-align: right; font-weight: 700; }
    th.col-qty { text-align: center; }
    th.col-rate, th.col-amt { text-align: right; }
    .item-name { font-weight: 700; word-break: break-word; }
    .sub-line { font-size: 9px; padding-left: 4px; }
    .sum-row {
      display: flex;
      justify-content: space-between;
      padding: 1.5px 0;
      font-size: ${is58 ? '10.5px' : '11.5px'};
    }
    .grand-total {
      display: flex;
      justify-content: space-between;
      font-size: ${is58 ? '14px' : '16px'};
      font-weight: 900;
      padding: 4px 0;
    }
    .powered {
      margin-top: 8px;
      padding-top: 5px;
      border-top: 1px dashed #000;
      text-align: center;
      font-size: 9.5px;
      font-weight: 700;
    }
    .powered-sub {
      font-size: 8.5px;
      font-weight: 400;
      margin-top: 1px;
    }
  </style>
</head>
<body>
  <!-- Hotel Header -->
  <div class="center">
    <div class="hotel-name">${escapeHtml(hotel.name)}</div>
    ${hotel.branchName ? `<div class="small bold">${escapeHtml(hotel.branchName)}</div>` : ''}
    ${hotel.address ? `<div class="small">${escapeHtml(hotel.address)}</div>` : ''}
    ${hotel.phone ? `<div class="small">Ph: ${escapeHtml(hotel.phone)}</div>` : ''}
    ${hotel.gstEnabled && hotel.gstNumber ? `<div class="small bold">GSTIN: ${escapeHtml(hotel.gstNumber)}</div>` : ''}
  </div>

  <div class="divider"></div>

  <!-- Token & Order Metadata -->
  ${order.tokenNumber ? `<div class="token-box">TOKEN #${escapeHtml(order.tokenNumber)}</div>` : ''}

  <div class="meta-row">
    <span>Bill: <strong>${escapeHtml(order.orderCode)}</strong></span>
    <span>${formattedDate}</span>
  </div>
  <div class="meta-row">
    <span>${order.orderType === 'DINE_IN' ? `Dine-In${order.tableNumber ? ` (T#${escapeHtml(order.tableNumber)})` : ''}` : 'Takeaway'}</span>
    <span>${formattedTime}</span>
  </div>
  ${order.customerName && order.customerName !== 'Walk-in Customer' ? `<div class="meta-row"><span>Guest: ${escapeHtml(order.customerName)}</span><span>${order.customerPhone ? escapeHtml(order.customerPhone) : ''}</span></div>` : ''}
  <div class="meta-row">
    <span>Pay: <strong>${escapeHtml(order.paymentMethod || 'CASH')}</strong></span>
    <span>Status: <strong>${escapeHtml(order.paymentStatus)}</strong></span>
  </div>

  <div class="divider"></div>

  <!-- Items -->
  <table>
    <thead>
      <tr>
        <th class="col-item">Item</th>
        <th class="col-qty">Qty</th>
        <th class="col-rate">Rate</th>
        <th class="col-amt">Amt</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <div class="divider"></div>

  <!-- Totals -->
  <div class="sum-row">
    <span>Subtotal</span>
    <span>Rs.${subtotal.toFixed(2)}</span>
  </div>
  ${discount > 0 ? `<div class="sum-row"><span>Discount</span><span>-Rs.${discount.toFixed(2)}</span></div>` : ''}
  ${packing > 0 ? `<div class="sum-row"><span>Packing Charge</span><span>Rs.${packing.toFixed(2)}</span></div>` : ''}
  ${cgst > 0 ? `<div class="sum-row"><span>CGST (${Number(order.cgstRate || 0)}%)</span><span>Rs.${cgst.toFixed(2)}</span></div>` : ''}
  ${sgst > 0 ? `<div class="sum-row"><span>SGST (${Number(order.sgstRate || 0)}%)</span><span>Rs.${sgst.toFixed(2)}</span></div>` : ''}
  ${tax > 0 && cgst === 0 && sgst === 0 ? `<div class="sum-row"><span>Tax</span><span>Rs.${tax.toFixed(2)}</span></div>` : ''}

  <div class="solid-divider"></div>
  <div class="grand-total">
    <span>TOTAL</span>
    <span>Rs.${total.toFixed(2)}</span>
  </div>
  <div class="solid-divider"></div>

  ${order.notes ? `<div class="small" style="margin-top:4px;"><strong>Note:</strong> ${escapeHtml(order.notes)}</div>` : ''}

  <div class="center small" style="margin-top:6px;">
    Thank you! Visit again.
  </div>

  <!-- Powered By Hotel Kada Footer -->
  <div class="powered">
    <div>Powered by Hotel Kada</div>
    <div class="powered-sub">www.hotelkada.com</div>
  </div>
</body>
</html>`;
}

export function printThermalReceipt(
  order: Order,
  hotel: ThermalHotelHeader,
  paperWidth: ThermalPaperWidth = '58mm'
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const html = buildThermalReceiptHtml(order, hotel, paperWidth);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  setTimeout(triggerPrint, 250);
}
