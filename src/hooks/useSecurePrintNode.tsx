import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ReceiptData } from '@/components/ReceiptGenerator';

interface PrintNodePrinter {
  id: number;
  name: string;
  state?: string;
  default?: boolean;
  computer?: { name?: string };
}

interface PrintJobResult {
  success: boolean;
  error?: string;
  id?: string | number;
  jobId?: string | number;
}

interface UseSecurePrintNodeReturn {
  isAvailable: boolean;
  isConnected: boolean;
  printers: PrintNodePrinter[];
  isPrinting: boolean;
  printReceipt: (receiptData: ReceiptData, printerId?: number) => Promise<PrintJobResult>;
  printKOT: (receiptData: ReceiptData, printerId?: number) => Promise<PrintJobResult>;
  printOrderReceipt: (receiptData: ReceiptData, printerId?: number) => Promise<PrintJobResult>;
  testPrint: (printerId?: number) => Promise<PrintJobResult>;
  refreshPrinters: () => Promise<void>;
  accountInfo: Record<string, unknown> | null;
  error: string | null;
  isConfigured: boolean;
}

function buildPrintText(receiptData: ReceiptData, title: string): string {
  const lines = [
    title,
    `Order: ${receiptData.order_number || 'N/A'}`,
    `Customer: ${receiptData.customer_name || 'N/A'}`,
    `Phone: ${receiptData.customer_phone || 'N/A'}`,
    '------------------------------',
  ];

  for (const item of receiptData.items || []) {
    lines.push(`${item.quantity} x ${item.name} - INR ${item.total_price}`);
    if (item.special_instructions) {
      lines.push(`  Note: ${item.special_instructions}`);
    }
  }

  lines.push('------------------------------');
  lines.push(`Total: INR ${receiptData.final_amount || 0}`);
  lines.push(`Payment: ${receiptData.payment_method || 'N/A'}`);
  lines.push('Thank you');

  return lines.join('\n');
}

export const useSecurePrintNode = (cafeId?: string): UseSecurePrintNodeReturn => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [printers, setPrinters] = useState<PrintNodePrinter[]>([]);
  const [isPrinting, setIsPrinting] = useState(false);
  const [accountInfo, setAccountInfo] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const invokePrintnode = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      if (!cafeId) {
        return { success: false, error: 'Cafe ID missing for secure print action' };
      }

      const { data, error: invokeError } = await supabase.functions.invoke('printnode-secure', {
        body: { action, cafe_id: cafeId, ...payload },
      });

      if (invokeError) {
        return { success: false, error: invokeError.message };
      }

      return (data || { success: false, error: 'Empty response from printnode-secure' }) as PrintJobResult & {
        data?: unknown;
      };
    },
    [cafeId],
  );

  const refreshPrinters = useCallback(async () => {
    setError(null);
    const result = await invokePrintnode('list_printers', {});
    if (!result.success) {
      setPrinters([]);
      setIsAvailable(false);
      setIsConnected(false);
      setError(result.error || 'Failed to fetch printers');
      return;
    }

    const maybeData = (result as any).data;
    const printerList = Array.isArray(maybeData) ? maybeData : [];
    setPrinters(printerList);
    setIsAvailable(true);
    setIsConnected(printerList.length > 0);
    setAccountInfo(null);
  }, [invokePrintnode]);

  useEffect(() => {
    if (!cafeId) {
      setPrinters([]);
      setIsAvailable(false);
      setIsConnected(false);
      setError('Cafe ID required for secure printing');
      return;
    }
    refreshPrinters();
  }, [cafeId, refreshPrinters]);

  const printPayload = useCallback(
    async (action: 'print_receipt' | 'print_kot', receiptData: ReceiptData, printerId?: number): Promise<PrintJobResult> => {
      setIsPrinting(true);
      setError(null);
      try {
        const chosenPrinterId = printerId || printers[0]?.id;
        if (!chosenPrinterId) {
          return { success: false, error: 'No printer configured for this cafe' };
        }

        const content = buildPrintText(
          receiptData,
          action === 'print_kot' ? 'Kitchen Order Ticket' : 'Customer Receipt',
        );

        const payload: Record<string, unknown> = { printer_id: chosenPrinterId };
        if (action === 'print_kot') payload.kot_data = content;
        if (action === 'print_receipt') payload.receipt_data = content;

        const result = await invokePrintnode(action, payload);
        if (!result.success) {
          setError(result.error || 'Print failed');
        }
        return result;
      } finally {
        setIsPrinting(false);
      }
    },
    [invokePrintnode, printers],
  );

  const printReceipt = useCallback(
    (receiptData: ReceiptData, printerId?: number) => printPayload('print_receipt', receiptData, printerId),
    [printPayload],
  );

  const printKOT = useCallback(
    (receiptData: ReceiptData, printerId?: number) => printPayload('print_kot', receiptData, printerId),
    [printPayload],
  );

  const printOrderReceipt = useCallback(
    (receiptData: ReceiptData, printerId?: number) => printPayload('print_receipt', receiptData, printerId),
    [printPayload],
  );

  const testPrint = useCallback(async (printerId?: number): Promise<PrintJobResult> => {
    return printPayload(
      'print_receipt',
      {
        order_id: 'test',
        order_number: 'TEST-PRINT',
        cafe_name: 'Test',
        customer_name: 'Test User',
        customer_phone: 'N/A',
        delivery_block: 'N/A',
        items: [{ id: '1', name: 'Test Item', quantity: 1, unit_price: 0, total_price: 0 }],
        subtotal: 0,
        tax_amount: 0,
        discount_amount: 0,
        final_amount: 0,
        payment_method: 'test',
        order_date: new Date().toISOString(),
        estimated_delivery: 'N/A',
        points_earned: 0,
        points_redeemed: 0,
      } as ReceiptData,
      printerId,
    );
  }, [printPayload]);

  return {
    isAvailable,
    isConnected,
    printers,
    isPrinting,
    printReceipt,
    printKOT,
    printOrderReceipt,
    testPrint,
    refreshPrinters,
    accountInfo,
    error,
    isConfigured: !!cafeId,
  };
};
