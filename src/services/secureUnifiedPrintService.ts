import { supabase } from '@/integrations/supabase/client';

interface PrintResult {
  success: boolean;
  error?: string;
  method?: string;
  jobId?: string | number;
}

class SecureUnifiedPrintService {
  private async getDefaultPrinterId(cafeId: string): Promise<number | null> {
    const { data } = await supabase
      .from('cafe_printer_configs')
      .select('printnode_printer_id')
      .eq('cafe_id', cafeId)
      .eq('is_active', true)
      .eq('is_default', true)
      .maybeSingle();

    return data?.printnode_printer_id || null;
  }

  private buildPrintableText(receiptData: any, title: string): string {
    const items = Array.isArray(receiptData?.items) ? receiptData.items : [];
    const lines: string[] = [
      title,
      `Order: ${receiptData?.order_number || 'N/A'}`,
      `Customer: ${receiptData?.customer_name || 'N/A'}`,
      `Phone: ${receiptData?.customer_phone || 'N/A'}`,
      '------------------------------',
    ];

    for (const item of items) {
      lines.push(`${item.quantity} x ${item.name} - INR ${item.total_price}`);
      if (item.special_instructions) lines.push(`  Note: ${item.special_instructions}`);
    }

    lines.push('------------------------------');
    lines.push(`Total: INR ${receiptData?.final_amount ?? 0}`);
    lines.push(`Payment: ${receiptData?.payment_method || 'N/A'}`);
    lines.push('Thank you');

    return lines.join('\n');
  }

  private async callSecurePrint(
    cafeId: string,
    action: 'print_receipt' | 'print_kot',
    receiptData: any,
    printerId?: number,
  ): Promise<PrintResult> {
    const targetPrinterId = printerId || (await this.getDefaultPrinterId(cafeId));
    if (!targetPrinterId) {
      return { success: false, error: 'No default printer configured for this cafe' };
    }

    const payload: Record<string, unknown> = {
      action,
      cafe_id: cafeId,
      printer_id: targetPrinterId,
    };

    const text = this.buildPrintableText(
      receiptData,
      action === 'print_kot' ? 'Kitchen Order Ticket' : 'Customer Receipt',
    );
    if (action === 'print_kot') payload.kot_data = text;
    if (action === 'print_receipt') payload.receipt_data = text;

    const { data, error } = await supabase.functions.invoke('printnode-secure', { body: payload });
    if (error) return { success: false, error: error.message };
    return (data || { success: false, error: 'Empty response from printnode-secure' }) as PrintResult;
  }

  async printKOT(receiptData: any, cafeId: string): Promise<PrintResult> {
    const result = await this.callSecurePrint(cafeId, 'print_kot', receiptData);
    return { ...result, method: result.success ? 'secure_printnode_kot' : result.method };
  }

  async printReceipt(receiptData: any, cafeId: string): Promise<PrintResult> {
    const result = await this.callSecurePrint(cafeId, 'print_receipt', receiptData);
    return { ...result, method: result.success ? 'secure_printnode_receipt' : result.method };
  }

  async printBoth(receiptData: any, cafeId: string): Promise<PrintResult> {
    const kotResult = await this.printKOT(receiptData, cafeId);
    if (!kotResult.success) return kotResult;

    const receiptResult = await this.printReceipt(receiptData, cafeId);
    if (!receiptResult.success) return receiptResult;

    return { success: true, method: 'secure_printnode_both', jobId: receiptResult.jobId || kotResult.jobId };
  }
}

export const secureUnifiedPrintService = new SecureUnifiedPrintService();
