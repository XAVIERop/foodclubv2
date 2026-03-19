import React from 'react';
import { Order, OrderItem } from './EnhancedOrderGrid';
import { shouldShowGST, calculateGST } from '@/utils/gstUtils';


interface SimpleReceiptProps {
  order: Order;
  orderItems: OrderItem[];
  onClose?: () => void;
  onPrint?: () => void;
}

const SimpleReceipt: React.FC<SimpleReceiptProps> = ({ order, orderItems, onClose }) => {
  
  const printBothReceipts = () => {
    // Print KOT Receipt first
    const kotHTML = generateKOTReceipt();
    const kotWindow = window.open('', '_blank', 'width=300,height=400');
    if (kotWindow) {
      kotWindow.document.write(kotHTML);
      kotWindow.document.close();
      
      // Wait for content to load, then print
      kotWindow.onload = () => {
        setTimeout(() => {
          kotWindow.print();
          
          // Print Customer Receipt after KOT is done
          setTimeout(() => {
            kotWindow.close();
            const customerHTML = generateCustomerReceipt();
            const customerWindow = window.open('', '_blank', 'width=300,height=400');
            if (customerWindow) {
              customerWindow.document.write(customerHTML);
              customerWindow.document.close();
              customerWindow.onload = () => {
                setTimeout(() => {
                  customerWindow.print();
                  setTimeout(() => customerWindow.close(), 1000);
                }, 500);
              };
            }
          }, 2000);
        }, 1000);
      };
    }
  };

  const generateKOTReceipt = () => {
    const currentDate = new Date();
    const dateStr = currentDate.toLocaleDateString('en-GB', { 
      day: '2-digit', 
      month: '2-digit', 
      year: '2-digit' 
    });
    const timeStr = currentDate.toLocaleTimeString('en-GB', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>KOT Receipt</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { margin: 0; padding: 0; font-family: 'Courier New', monospace; }
          @media print {
            body { margin: 0; padding: 0; }
            .receipt { width: 80mm !important; font-family: 'Courier New', monospace !important; font-size: 11px !important; font-weight: bold !important; }
            @page { margin: 0; size: 80mm auto; }
          }
          .receipt { width: 80mm; font-family: 'Courier New', monospace; font-size: 11px; font-weight: bold; padding: 2px; }
          .center { text-align: center; font-weight: bold; }
          .right { text-align: right; font-weight: bold; }
          .separator { border-top: 1px dashed #000; margin: 2px 0; }
          .item-row { display: flex; justify-content: space-between; margin: 1px 0; font-weight: bold; }
          .item-name { flex: 1; font-weight: bold; font-size: 14px; }
          .item-qty { width: 20px; text-align: right; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center">${dateStr} ${timeStr}</div>
          <div class="center">KOT - ${order.order_number.slice(-2)}</div>
          <div class="center">Pick Up</div>
          <div class="separator"></div>
          <div class="item-row">
            <span class="item-name">Item</span>
            <span class="item-qty">Qty.</span>
          </div>
          <div class="separator"></div>
          ${orderItems.map(item => `
            <div class="item-row">
              <span class="item-name">${item.menu_item.name}</span>
              <span class="item-qty">${item.quantity}</span>
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `;
  };

  const generateCustomerReceipt = () => {
    const currentDate = new Date();
    const dateStr = currentDate.toLocaleDateString('en-GB', { 
      day: '2-digit', 
      month: '2-digit', 
      year: '2-digit' 
    });
    const timeStr = currentDate.toLocaleTimeString('en-GB', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });

    // Calculate subtotal from items
    const itemsSubtotal = orderItems.reduce((sum, item) => sum + (item.total_price || 0), 0);
    const subtotal = order.original_total_amount || itemsSubtotal || order.total_amount;
    
    // Calculate GST only if cafe should show GST
    const cafeName = order.cafes?.name || '';
    const showGST = shouldShowGST(cafeName, order.cafes?.enable_gst, order.order_type);
    const cafeGstRate = order.cafes?.gst_rate;
    const { cgst: cgstAmount, sgst: sgstAmount } = showGST ? calculateGST(subtotal, cafeGstRate) : { cgst: 0, sgst: 0 };
    const cgst = cgstAmount.toFixed(2);
    const sgst = sgstAmount.toFixed(2);
    
    // Calculate grand total
    const grandTotal = (subtotal + cgstAmount + sgstAmount).toFixed(2);
    const roundOff = (parseFloat(grandTotal) - (subtotal + cgstAmount + sgstAmount)).toFixed(2);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Customer Receipt</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { margin: 0; padding: 0; font-family: 'Courier New', monospace; }
          @media print {
            body { margin: 0; padding: 0; }
            .receipt { width: 80mm !important; font-family: 'Courier New', monospace !important; font-size: 10px !important; font-weight: bold !important; }
            @page { margin: 0; size: 80mm auto; }
          }
          .receipt { width: 80mm; font-family: 'Courier New', monospace; font-size: 10px; font-weight: bold; padding: 2px; }
          .center { text-align: center; font-weight: bold; }
          .right { text-align: right; font-weight: bold; }
          .separator { border-top: 1px solid #000; margin: 2px 0; }
          .item-row { display: flex; justify-content: space-between; margin: 1px 0; font-weight: bold; }
          .item-name { flex: 1; font-weight: bold; font-size: 14px; }
          .item-qty { width: 20px; text-align: center; font-weight: bold; }
          .item-price { width: 35px; text-align: right; font-weight: bold; }
          .item-amount { width: 45px; text-align: right; font-weight: bold; }
          .total-row { display: flex; justify-content: space-between; margin: 1px 0; font-weight: bold; }
          .grand-total { font-weight: bold; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center">The Food Court Co</div>
          <div class="center">(MOMO STREET, GOBBLERS, KRISPP, TATA MYBRISTO)</div>
          <div class="center">GSTIN: 08ADNPG4024A1Z2</div>
          <div class="separator"></div>
          <div>Name: ${order.customer_name || order.delivery_block}</div>
          <div>M: ${order.phone_number || 'N/A'}</div>
          <div class="separator"></div>
          <div class="item-row">
            <span>${dateStr} ${timeStr}</span>
            <span class="right">Pick Up</span>
          </div>
          <div class="item-row">
            <span>Cashier: biller</span>
            <span class="right">Bill No.: ${order.order_number}</span>
          </div>
          <div class="center">Token No.: ${order.order_number.slice(-1)}</div>
          <div class="separator"></div>
          <div class="item-row">
            <span class="item-name">Item</span>
            <span class="item-qty">Qty.</span>
            <span class="item-price">Price</span>
            <span class="item-amount">Amount</span>
          </div>
          <div class="separator"></div>
          ${orderItems.map(item => `
            <div class="item-row">
              <span class="item-name">${item.menu_item.name}</span>
              <span class="item-qty">${item.quantity}</span>
              <span class="item-price">rs${item.unit_price.toFixed(2)}</span>
              <span class="item-amount">rs${item.total_price.toFixed(2)}</span>
            </div>
          `).join('')}
          <div class="separator"></div>
          <div class="total-row">
            <span>Total Qty: ${orderItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
          </div>
          <div class="total-row">
            <span>Sub Total:</span>
            <span>rs${subtotal.toFixed(2)}</span>
          </div>
          ${showGST && (parseFloat(cgst) > 0 || parseFloat(sgst) > 0) ? `
          <div class="total-row">
            <span>Govt. Taxes:</span>
            <span>rs${(parseFloat(cgst) + parseFloat(sgst)).toFixed(2)}</span>
          </div>
          <div class="total-row" style="font-size: 9px; color: #666;">
            <span>&nbsp;CGST @2.5%: rs${cgst} | SGST @2.5%: rs${sgst}</span>
          </div>
          ` : ''}
          ${showGST && parseFloat(roundOff) !== 0 ? `
          <div class="total-row">
            <span>Round off:</span>
            <span>+rs${roundOff}</span>
          </div>
          ` : ''}
          <div class="separator"></div>
          <div class="total-row grand-total">
            <span>Grand Total:</span>
            <span>rs${grandTotal}</span>
          </div>
          <div class="separator"></div>
          <div>Paid via: Other [UPI]</div>
          <div class="separator"></div>
          <div class="center">Thanks For Visit!!</div>
        </div>
      </body>
      </html>
    `;
  };

  // Auto-print both receipts when component mounts
  React.useEffect(() => {
    printBothReceipts();
    
    // Close the component after printing
    setTimeout(() => {
      if (onClose) {
        onClose();
      }
    }, 3000);
  }, [onClose]);

  return null; // This component doesn't render anything, it just prints
};

export default SimpleReceipt;
