import type {
  CaptureConfig,
  EffectInfo,
  LedHardwareConfig,
  LogEntry,
  NetworkConfig,
  PerformanceCounters,
  ProcessingConfig,
  RgbColor,
  ServerInfo,
  SysInfo,
  TokenEntry,
} from './types';

export function isMockEnabled(): boolean {
  if (import.meta.env.VITE_MOCK_BACKEND === '1') return true;
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('mock') === '1';
}

export function initialMockState(): 'populated' | 'empty' | 'loading' | 'error' {
  if (typeof window === 'undefined') return 'populated';
  const s = new URLSearchParams(window.location.search).get('state');
  if (s === 'empty' || s === 'loading' || s === 'error') return s;
  return 'populated';
}

export function createMockServerInfo(): ServerInfo {
  const effects: EffectInfo[] = [
    { name: 'Warm Sunset' },
    { name: 'Rainbow Swirl' },
    { name: 'Cinema Ember' },
    { name: 'Arctic Drift' },
    { name: 'Night Candle' },
    { name: 'Breath Blue' },
    { name: 'Atomic Swirl' },
    { name: 'Sea Waves' },
  ];

  return {
    components: [
      { name: 'ALL', enabled: true },
      { name: 'SMOOTHING', enabled: true },
      { name: 'BLACKBORDER', enabled: true },
      { name: 'FORWARDER', enabled: false },
      { name: 'VIDEOGRABBER', enabled: false },
      { name: 'SYSTEMGRABBER', enabled: true },
      { name: 'LEDDEVICE', enabled: true },
    ],
    priorities: [
      {
        priority: 245,
        componentId: 'SYSTEMGRABBER',
        owner: 'DX11_SYSTEM:auto',
        origin: 'System',
        active: true,
        visible: true,
      },
      {
        priority: 254,
        componentId: 'EFFECT',
        owner: 'Warm Sunset',
        origin: 'Background',
        active: true,
        visible: false,
      },
    ],
    priorities_autoselect: true,
    instance: [
      { instance: 0, friendly_name: 'First LED instance', running: true },
      { instance: 1, friendly_name: 'Desk Monitor', running: false },
    ],
    effects,
    adjustment: [
      {
        id: 'default',
        gammaRed: 2.2,
        gammaGreen: 2.2,
        gammaBlue: 2.1,
        luminanceGain: 1.0,
        luminanceMinimum: 0.0,
        backlightThreshold: 0.0,
        backlightColored: false,
        brightness: 100,
        brightnessCompensation: 0,
      },
    ],
    videomode: '1920x1080@60 NV12',
    videomodehdr: 0,
    ledMapppingType: 'multicolor_mean',
    systemGrabbers: {
      device: 'DirectX11',
      modes: ['\\\\.\\DISPLAY1|Simulated GPU'],
    },
    grabbers: {
      available: [],
      active: [],
      lut_for_hdr_exists: 0,
    },
    lastError: '',
  };
}

export function createMockSysInfo(): SysInfo {
  return {
    hyperhdr: {
      version: '24.0.0-beta.0 (LumaHDR)',
      build: 'local-source',
      readOnlyMode: false,
    },
    system: {
      architecture: 'x86_64',
      hostName: 'lumahdr-host',
      prettyName: 'Simulated Environment',
      kernelType: 'windows',
    },
  };
}

export function createMockPerf(): PerformanceCounters {
  return {
    cpuUsage: 4.2,
    ramUsageMB: 48,
    undervoltage: false,
    grabberFps: 59.8,
    ledFps: 59.6,
  };
}

export function createMockHardwareConfig(): LedHardwareConfig {
  return {
    controllerType: 'adalight',
    host: '192.168.1.45',
    port: 21324,
    serialPath: 'COM3',
    baudRate: 115200,
    rgbOrder: 'RGB',
    refreshTimeMs: 0,
    maxRetry: 60,
    awaMode: false,
    espHandshake: false,
    layout: {
      top: 16,
      bottom: 16,
      left: 8,
      right: 8,
      gap: 0,
      startPosition: 'top-left',
      direction: 'clockwise',
    },
  };
}

export function createMockProcessingConfig(): ProcessingConfig {
  return {
    smoothingEnabled: true,
    smoothingTimeMs: 45,
    smoothingUpdateHz: 60,
    continuousOutput: true,
    antiFlickeringFilter: false,
    blackbarEnabled: false,
    blackbarThreshold: 12,
    blackbarMode: 'default',
    gammaRed: 2.2,
    gammaGreen: 2.2,
    gammaBlue: 2.1,
    luminanceGain: 1.0,
  };
}

export function createMockCaptureConfig(): CaptureConfig {
  return {
    screenEnabled: true,
    screenDevice: 'auto',
    screenFps: 60,
    screenHardware: true,
    hdrEnabled: false,
    usbDevice: '',
    videoMode: '1920x1080@60 NV12',
  };
}

export function createMockNetworkConfig(): NetworkConfig {
  return {
    webPort: 8090,
    jsonPort: 19444,
    flatbufPort: 19400,
    protoPort: 19445,
    localAdminAuth: true,
  };
}

export function createMockTokens(): TokenEntry[] {
  return [
    { id: 'tok-living', comment: 'Home Assistant', lastUse: '2026-12-26 06:10' },
  ];
}

export function createMockLogs(): LogEntry[] {
  return [
    { id: 1, timestamp: '22:00:01', level: 'INFO', logger: 'MAIN', message: 'LumaHDR core initialized (simulated mode).' },
    { id: 2, timestamp: '22:00:02', level: 'INFO', logger: 'DX11_SYSTEM', message: 'Started screen capture @ 60 fps.' },
    { id: 3, timestamp: '22:00:02', level: 'INFO', logger: 'LEDDEVICE0_ADALIGHT', message: 'Opened UART: COM3 (115200 bps).' },
    { id: 4, timestamp: '22:00:05', level: 'DEBUG', logger: 'SMOOTHING0', message: 'Continuous output enabled at 60 Hz.' },
  ];
}

export function generateMockLedFrame(count: number, phase: number, overrideColor?: RgbColor | null): RgbColor[] {
  const out: RgbColor[] = [];
  for (let i = 0; i < count; i++) {
    if (overrideColor) {
      out.push(overrideColor);
      continue;
    }
    const t = (i / Math.max(count, 1)) * Math.PI * 2 + phase;
    const r = Math.round(130 + 110 * Math.sin(t));
    const g = Math.round(115 + 90 * Math.sin(t + 2.1));
    const b = Math.round(125 + 100 * Math.sin(t + 4.2));
    out.push({ r, g, b });
  }
  return out;
}
