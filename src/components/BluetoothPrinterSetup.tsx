import React, { useState, useEffect, useCallback } from 'react';
import { Bluetooth, Search, Printer, Check, X, Loader2, Wifi, WifiOff, TestTube } from 'lucide-react';
import { bluetoothPrintService, type BluetoothDevice, type BTConfig } from '@/services/bluetoothPrintService';

const BluetoothPrinterSetup: React.FC = () => {
  const [connected, setConnected] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);
  const [savedConfig, setSavedConfig] = useState<BTConfig | null>(null);
  const [paperWidth, setPaperWidth] = useState<58 | 80>(80);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const init = async () => {
      const ok = await bluetoothPrintService.initialize();
      if (!ok) return;

      const config = bluetoothPrintService.getSavedConfig();
      setSavedConfig(config);
      if (config) setPaperWidth(config.paperWidth);

      setConnected(bluetoothPrintService.isConnected());
    };
    init();

    const unsub1 = bluetoothPrintService.onConnectionChange((conn) => {
      setConnected(conn);
      setConnecting(null);
      if (conn) setSavedConfig(bluetoothPrintService.getSavedConfig());
    });

    const unsub2 = bluetoothPrintService.onDevicesDiscovered((devs) => {
      setDevices(devs);
    });

    return () => { unsub1(); unsub2(); };
  }, []);

  const handleScan = useCallback(async () => {
    setScanning(true);
    setDevices([]);
    await bluetoothPrintService.startScan();
    setTimeout(() => {
      bluetoothPrintService.stopScan();
      setScanning(false);
    }, 10000);
  }, []);

  const handleConnect = useCallback(async (address: string) => {
    setConnecting(address);
    const ok = await bluetoothPrintService.connect(address);
    if (!ok) {
      setConnecting(null);
      setTestResult('Connection failed. Make sure the printer is on and in range.');
    }
  }, []);

  const handleDisconnect = useCallback(async () => {
    await bluetoothPrintService.disconnect();
    setConnected(false);
  }, []);

  const handleAutoConnect = useCallback(async () => {
    if (!savedConfig) return;
    setConnecting(savedConfig.address);
    const ok = await bluetoothPrintService.autoConnect();
    if (!ok) {
      setConnecting(null);
      setTestResult('Auto-connect failed. Try scanning again.');
    }
  }, [savedConfig]);

  const handlePaperWidth = useCallback((width: 58 | 80) => {
    setPaperWidth(width);
    bluetoothPrintService.setPaperWidth(width);
  }, []);

  const handleTestPrint = useCallback(async () => {
    setTesting(true);
    setTestResult(null);
    const result = await bluetoothPrintService.printTestPage();
    setTestResult(result.success ? 'Test page printed!' : `Failed: ${result.error}`);
    setTesting(false);
  }, []);

  const handleForget = useCallback(() => {
    bluetoothPrintService.clearConfig();
    bluetoothPrintService.disconnect();
    setSavedConfig(null);
    setConnected(false);
  }, []);

  const connectedDevice = bluetoothPrintService.getConnectedDevice();

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bluetooth className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-gray-900">Bluetooth Printer</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {connected ? (
            <span className="flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full">
              <Wifi className="w-3 h-3" /> Connected
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              <WifiOff className="w-3 h-3" /> Disconnected
            </span>
          )}
        </div>
      </div>

      {/* Connected State */}
      {connected && connectedDevice && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">{connectedDevice.name || 'Unknown Printer'}</p>
              <p className="text-xs text-green-700 font-mono">{connectedDevice.address}</p>
            </div>
            <button
              onClick={handleDisconnect}
              className="text-xs text-red-600 hover:text-red-800 font-medium px-2 py-1 rounded hover:bg-red-50"
            >
              Disconnect
            </button>
          </div>

          {/* Paper Width */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-green-800">Paper:</span>
            <div className="flex gap-1">
              {([58, 80] as const).map((w) => (
                <button
                  key={w}
                  onClick={() => handlePaperWidth(w)}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                    paperWidth === w
                      ? 'bg-green-600 text-white'
                      : 'bg-white text-green-800 border border-green-300 hover:bg-green-100'
                  }`}
                >
                  {w}mm
                </button>
              ))}
            </div>
          </div>

          {/* Test Print */}
          <button
            onClick={handleTestPrint}
            disabled={testing}
            className="flex items-center gap-1.5 text-xs font-medium text-green-800 bg-white border border-green-300 px-3 py-1.5 rounded-lg hover:bg-green-100 disabled:opacity-50 w-full justify-center"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <TestTube className="w-3.5 h-3.5" />}
            {testing ? 'Printing...' : 'Test Print'}
          </button>
        </div>
      )}

      {/* Saved but not connected */}
      {!connected && savedConfig && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-900">{savedConfig.name || 'Saved Printer'}</p>
              <p className="text-xs text-yellow-700 font-mono">{savedConfig.address}</p>
            </div>
            <div className="flex gap-1">
              <button
                onClick={handleAutoConnect}
                disabled={connecting !== null}
                className="flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100 disabled:opacity-50"
              >
                {connecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wifi className="w-3 h-3" />}
                Reconnect
              </button>
              <button
                onClick={handleForget}
                className="text-xs text-red-500 hover:text-red-700 px-1.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scan Section */}
      {!connected && (
        <div className="space-y-2">
          <button
            onClick={handleScan}
            disabled={scanning}
            className="flex items-center gap-2 w-full justify-center text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-lg hover:bg-blue-100 disabled:opacity-50"
          >
            {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {scanning ? 'Scanning for printers...' : 'Scan for Printers'}
          </button>

          {/* Discovered Devices */}
          {devices.length > 0 && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {devices.map((device) => (
                <div
                  key={device.address}
                  className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <Printer className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{device.name || 'Unknown Device'}</p>
                      <p className="text-xs text-gray-500 font-mono">{device.address}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleConnect(device.address)}
                    disabled={connecting !== null}
                    className="flex items-center gap-1 text-xs font-medium text-white bg-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {connecting === device.address ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    {connecting === device.address ? 'Connecting' : 'Connect'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {scanning && devices.length === 0 && (
            <p className="text-xs text-gray-500 text-center py-2">
              Looking for nearby Bluetooth printers...
            </p>
          )}
        </div>
      )}

      {/* Status Messages */}
      {testResult && (
        <div className={`text-xs p-2 rounded-lg ${
          testResult.startsWith('Test') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          {testResult}
        </div>
      )}
    </div>
  );
};

export default BluetoothPrinterSetup;
