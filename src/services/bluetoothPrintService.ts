import { Capacitor } from '@capacitor/core';

let CapacitorThermalPrinter: any = null;

const STORAGE_KEY = 'bt_printer_config';
const PRINT_WIDTH_58 = 32; // chars per line for 58mm
const PRINT_WIDTH_80 = 48; // chars per line for 80mm

interface BluetoothDevice {
  name: string;
  address: string;
}

interface BTConfig {
  address: string;
  name: string;
  paperWidth: 58 | 80;
}

interface ReceiptData {
  order_id: string;
  order_number: string;
  cafe_name: string;
  customer_name: string;
  customer_phone: string;
  delivery_block: string;
  table_number?: string;
  delivery_address?: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    special_instructions?: string;
    is_vegetarian?: boolean;
  }>;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  offer_discounts?: Array<{ name: string; amount: number }>;
  final_amount: number;
  payment_method: string;
  order_date: string;
  estimated_delivery: string;
  points_earned: number;
  points_redeemed: number;
  delivery_charge?: number;
}

interface PrintResult {
  success: boolean;
  error?: string;
  method?: string;
}

type ConnectionListener = (connected: boolean) => void;
type ScanListener = (devices: BluetoothDevice[]) => void;

class BluetoothPrintService {
  private connected = false;
  private currentDevice: BluetoothDevice | null = null;
  private connectionListeners: ConnectionListener[] = [];
  private scanListeners: ScanListener[] = [];
  private discoveredDevices: BluetoothDevice[] = [];
  private initialized = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  async initialize(): Promise<boolean> {
    if (this.initialized) return true;
    if (!Capacitor.isNativePlatform()) {
      console.log('BT Print: Not a native platform, Bluetooth unavailable');
      return false;
    }

    try {
      const module = await import('@aybinv7/capacitor-thermal-printer');
      CapacitorThermalPrinter = module.CapacitorThermalPrinter;

      CapacitorThermalPrinter.addListener('discoverDevices', (data: { devices: BluetoothDevice[] }) => {
        this.discoveredDevices = data.devices || [];
        this.scanListeners.forEach(l => l(this.discoveredDevices));
      });

      CapacitorThermalPrinter.addListener('connected', (device: BluetoothDevice) => {
        this.connected = true;
        this.currentDevice = device;
        this.connectionListeners.forEach(l => l(true));
      });

      CapacitorThermalPrinter.addListener('disconnected', () => {
        this.connected = false;
        this.connectionListeners.forEach(l => l(false));
        this.scheduleReconnect();
      });

      this.initialized = true;
      return true;
    } catch (err) {
      console.error('BT Print: Failed to load plugin', err);
      return false;
    }
  }

  isAvailable(): boolean {
    return Capacitor.isNativePlatform() && this.initialized;
  }

  isConnected(): boolean {
    return this.connected;
  }

  getConnectedDevice(): BluetoothDevice | null {
    return this.currentDevice;
  }

  onConnectionChange(listener: ConnectionListener): () => void {
    this.connectionListeners.push(listener);
    return () => {
      this.connectionListeners = this.connectionListeners.filter(l => l !== listener);
    };
  }

  onDevicesDiscovered(listener: ScanListener): () => void {
    this.scanListeners.push(listener);
    return () => {
      this.scanListeners = this.scanListeners.filter(l => l !== listener);
    };
  }

  async startScan(): Promise<void> {
    if (!this.initialized) await this.initialize();
    if (!CapacitorThermalPrinter) return;
    this.discoveredDevices = [];
    await CapacitorThermalPrinter.startScan();
  }

  async stopScan(): Promise<void> {
    if (!CapacitorThermalPrinter) return;
    await CapacitorThermalPrinter.stopScan();
  }

  async connect(address: string): Promise<boolean> {
    if (!this.initialized) await this.initialize();
    if (!CapacitorThermalPrinter) return false;

    try {
      const device = await CapacitorThermalPrinter.connect({ address });
      if (device) {
        this.connected = true;
        this.currentDevice = device;
        this.saveConfig({ address: device.address, name: device.name, paperWidth: this.getSavedConfig()?.paperWidth || 80 });
        this.connectionListeners.forEach(l => l(true));
        return true;
      }
      return false;
    } catch (err) {
      console.error('BT Print: Connect failed', err);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (!CapacitorThermalPrinter) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      await CapacitorThermalPrinter.disconnect();
    } catch (_) { /* ignore */ }
    this.connected = false;
    this.currentDevice = null;
    this.connectionListeners.forEach(l => l(false));
  }

  async autoConnect(): Promise<boolean> {
    const config = this.getSavedConfig();
    if (!config) return false;
    return this.connect(config.address);
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    const config = this.getSavedConfig();
    if (!config) return;

    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      if (!this.connected) {
        console.log('BT Print: Attempting reconnect...');
        const ok = await this.connect(config.address);
        if (!ok) this.scheduleReconnect();
      }
    }, 5000);
  }

  setPaperWidth(width: 58 | 80) {
    const config = this.getSavedConfig();
    if (config) {
      config.paperWidth = width;
      this.saveConfig(config);
    }
  }

  getPaperWidth(): 58 | 80 {
    return this.getSavedConfig()?.paperWidth || 80;
  }

  private getLineWidth(): number {
    return this.getPaperWidth() === 58 ? PRINT_WIDTH_58 : PRINT_WIDTH_80;
  }

  // --- Receipt Printing ---

  async printKOT(data: ReceiptData): Promise<PrintResult> {
    if (!this.connected || !CapacitorThermalPrinter) {
      return { success: false, error: 'Printer not connected' };
    }
    try {
      const w = this.getLineWidth();
      const sep = '-'.repeat(w);
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

      const location = this.getLocationDisplay(data, true);

      const p = CapacitorThermalPrinter.begin();
      p.align('center').bold().doubleWidth().doubleHeight()
        .text(`KOT - ${data.order_number}\n`)
        .clearFormatting();

      p.align('left').text(`${sep}\n`);
      p.text(`${dateStr}  ${timeStr}\n`);
      p.bold().text(`Location: ${location}\n`).bold(false);
      p.text(`${sep}\n`);

      p.bold().text(this.padRight('ITEM', w - 5) + '  QTY\n').bold(false);
      p.text(`${sep}\n`);

      let hasInstructions = '';
      for (const item of data.items) {
        const name = item.name.length > w - 6 ? item.name.substring(0, w - 9) + '...' : item.name;
        p.text(this.padRight(name, w - 5) + this.padLeft(String(item.quantity), 4) + '\n');
        if (item.special_instructions) {
          hasInstructions += `${item.name}: ${item.special_instructions}\n`;
        }
      }

      if (hasInstructions) {
        p.text(`${sep}\n`);
        p.bold().text('NOTE:\n').bold(false);
        p.text(hasInstructions);
      }

      p.text(`${sep}\n`);
      p.align('center').bold().text('MUJFOODCLUB\n').bold(false);
      p.text(`${sep}\n`);
      p.feedCutPaper();

      await p.write();
      return { success: true, method: 'bluetooth' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('BT Print KOT failed:', msg);
      return { success: false, error: msg };
    }
  }

  async printReceipt(data: ReceiptData): Promise<PrintResult> {
    if (!this.connected || !CapacitorThermalPrinter) {
      return { success: false, error: 'Printer not connected' };
    }
    try {
      const w = this.getLineWidth();
      const sep = '-'.repeat(w);
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

      const location = this.getLocationDisplay(data, false);
      const totalQty = data.items.reduce((s, i) => s + i.quantity, 0);

      const p = CapacitorThermalPrinter.begin();

      // Header
      p.align('center').bold().doubleWidth().doubleHeight()
        .text(`${data.cafe_name}\n`)
        .clearFormatting();
      p.align('center').text('Powered by MUJ Food Club\n');
      p.text(`${sep}\n`);

      // Customer info
      p.align('left');
      p.text(`Phone: ${data.customer_phone}\n`);
      p.text(`Location: ${location}\n`);
      p.bold().text(`Token: ${data.order_number}\n`).bold(false);
      if (data.customer_name && data.customer_name !== 'Customer') {
        p.text(`Name: ${data.customer_name}\n`);
      }
      p.text(`${sep}\n`);

      // Order details
      p.text(`Date: ${dateStr}    Time: ${timeStr}\n`);
      p.text(`Payment: ${data.payment_method}\n`);
      p.text(`${sep}\n`);

      // Items header
      if (w >= 48) {
        // 80mm: ITEM | QTY | RATE | AMT
        p.bold().text(
          this.padRight('ITEM', w - 18) +
          this.padLeft('QTY', 4) +
          this.padLeft('RATE', 7) +
          this.padLeft('AMT', 7) + '\n'
        ).bold(false);
      } else {
        // 58mm: ITEM | QTY | AMT
        p.bold().text(
          this.padRight('ITEM', w - 11) +
          this.padLeft('QTY', 4) +
          this.padLeft('AMT', 7) + '\n'
        ).bold(false);
      }
      p.text(`${sep}\n`);

      // Items
      for (const item of data.items) {
        const maxNameLen = w >= 48 ? w - 18 : w - 11;
        const name = item.name.length > maxNameLen ? item.name.substring(0, maxNameLen - 3) + '...' : item.name;
        if (w >= 48) {
          p.text(
            this.padRight(name, w - 18) +
            this.padLeft(String(item.quantity), 4) +
            this.padLeft(String(Math.round(item.unit_price)), 7) +
            this.padLeft(String(Math.round(item.total_price)), 7) + '\n'
          );
        } else {
          p.text(
            this.padRight(name, w - 11) +
            this.padLeft(String(item.quantity), 4) +
            this.padLeft(String(Math.round(item.total_price)), 7) + '\n'
          );
        }
      }

      p.text(`${sep}\n`);

      // Totals
      p.text(this.padRight('Total Qty:', w - 7) + this.padLeft(String(totalQty), 7) + '\n');
      p.text(this.padRight('Subtotal:', w - 7) + this.padLeft(`${Math.round(data.subtotal)}`, 7) + '\n');

      if (data.delivery_charge && data.delivery_charge > 0) {
        p.text(this.padRight('Delivery Charge:', w - 7) + this.padLeft(`${Math.round(data.delivery_charge)}`, 7) + '\n');
      }

      if (data.offer_discounts && data.offer_discounts.length > 0) {
        for (const offer of data.offer_discounts) {
          const label = offer.name.length > w - 10 ? offer.name.substring(0, w - 13) + '...' : offer.name;
          p.text(this.padRight(`${label}:`, w - 7) + this.padLeft(`-${Math.round(offer.amount)}`, 7) + '\n');
        }
      } else if (data.discount_amount > 0) {
        p.text(this.padRight('Discount:', w - 7) + this.padLeft(`-${Math.round(data.discount_amount)}`, 7) + '\n');
      }

      p.text(`${sep}\n`);

      // Grand total
      p.bold().doubleWidth().doubleHeight();
      p.text(this.padRight('TOTAL:', Math.floor(w / 2) - 4) + this.padLeft(`Rs.${Math.round(data.final_amount)}`, Math.floor(w / 2) - 2) + '\n');
      p.clearFormatting();

      p.text(`${sep}\n`);

      // Footer
      p.align('center');
      p.text('Thanks! Order Again\n');
      p.text('mujfoodclub.in\n');
      p.text(`${sep}\n`);
      p.feedCutPaper();

      await p.write();
      return { success: true, method: 'bluetooth' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('BT Print Receipt failed:', msg);
      return { success: false, error: msg };
    }
  }

  async printBoth(data: ReceiptData): Promise<PrintResult> {
    const kotResult = await this.printKOT(data);
    if (!kotResult.success) return kotResult;

    // Small delay between KOT and receipt
    await new Promise(r => setTimeout(r, 1000));

    const receiptResult = await this.printReceipt(data);
    return receiptResult.success
      ? { success: true, method: 'bluetooth' }
      : receiptResult;
  }

  async printTestPage(): Promise<PrintResult> {
    if (!this.connected || !CapacitorThermalPrinter) {
      return { success: false, error: 'Printer not connected' };
    }
    try {
      const w = this.getLineWidth();
      const sep = '-'.repeat(w);

      const p = CapacitorThermalPrinter.begin();
      p.align('center').bold().doubleWidth().doubleHeight()
        .text('MUJ FOOD CLUB\n')
        .clearFormatting();
      p.text(`${sep}\n`);
      p.text('Bluetooth Printer Test\n');
      p.text(`Paper: ${this.getPaperWidth()}mm\n`);
      p.text(`Width: ${w} chars\n`);
      p.text(`${sep}\n`);
      p.bold().text('Bold Text\n').bold(false);
      p.text('Normal Text\n');
      p.doubleWidth().text('Double Width\n').doubleWidth(false);
      p.text(`${sep}\n`);
      p.text('Printer is working!\n');
      p.text(`${sep}\n`);
      p.feedCutPaper();

      await p.write();
      return { success: true, method: 'bluetooth' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return { success: false, error: msg };
    }
  }

  // --- Helpers ---

  private getLocationDisplay(data: ReceiptData, short: boolean): string {
    const tableNum = data.table_number?.toString().trim();
    if (tableNum) return short ? `T${tableNum}` : `Table ${tableNum}`;
    if (data.delivery_address?.trim()) {
      const max = short ? 20 : 30;
      return data.delivery_address.length > max
        ? data.delivery_address.substring(0, max - 3) + '...'
        : data.delivery_address;
    }
    if (data.delivery_block === 'TAKEAWAY') return 'TAKEAWAY';
    if (data.delivery_block === 'OFF_CAMPUS') return 'DELIVERY';
    return data.delivery_block || 'N/A';
  }

  private padRight(str: string, len: number): string {
    return str.length >= len ? str.substring(0, len) : str + ' '.repeat(len - str.length);
  }

  private padLeft(str: string, len: number): string {
    return str.length >= len ? str : ' '.repeat(len - str.length) + str;
  }

  private saveConfig(config: BTConfig) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch (_) { /* ignore */ }
  }

  getSavedConfig(): BTConfig | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  clearConfig() {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export const bluetoothPrintService = new BluetoothPrintService();
export type { BluetoothDevice, ReceiptData as BTReceiptData, PrintResult as BTPrintResult, BTConfig };
