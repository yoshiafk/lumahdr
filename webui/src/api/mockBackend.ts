import type {
  CaptureConfig,
  EffectInfo,
  LedHardwareConfig,
  LogEntry,
  LutEntry,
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
      { name: 'VIDEOGRABBER', enabled: true },
      { name: 'SYSTEMGRABBER', enabled: false },
      { name: 'LEDDEVICE', enabled: true },
    ],
    priorities: [
      {
        priority: 240,
        componentId: 'VIDEOGRABBER',
        owner: 'USB Grabber MS2130',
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
      { instance: 0, friendly_name: 'Living Room TV', running: true },
      { instance: 1, friendly_name: 'Desk Monitor', running: true },
      { instance: 2, friendly_name: 'Shelf Accent', running: false },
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
    videomodehdr: 1,
    ledMapppingType: 'multicolor_mean',
    grabbers: {
      available: ['USB Grabber MS2130 (Video capturing)', 'Qt Screen Capture'],
      active: ['USB Grabber MS2130'],
      current: 'USB Grabber MS2130',
      lut_for_hdr_exists: 1,
    },
    lastError: '',
  };
}

export function createMockSysInfo(): SysInfo {
  return {
    hyperhdr: {
      version: '24.0.0-beta.0 (LumaHDR dev)',
      build: 'local-source',
      readOnlyMode: false,
    },
    system: {
      architecture: 'x86_64',
      hostName: 'lumahdr-host',
      prettyName: 'Simulated Environment',
      kernelType: 'linux',
    },
  };
}

export function createMockPerf(): PerformanceCounters {
  return {
    cpuUsage: 4.2,
    ramUsageMB: 62,
    temperatureC: 48,
    undervoltage: false,
    grabberFps: 59.8,
    ledFps: 59.6,
    latencyMs: 6.4,
  };
}

export function createMockHardwareConfig(): LedHardwareConfig {
  return {
    controllerType: 'wled',
    host: '192.168.1.45',
    port: 21324,
    serialPath: '/dev/ttyUSB0',
    baudRate: 1500000,
    rgbOrder: 'GRB',
    refreshTimeMs: 16,
    latchTimeMs: 1,
    layout: {
      top: 42,
      bottom: 36,
      left: 24,
      right: 24,
      gap: 6,
      startPosition: 'bottom-left',
      direction: 'clockwise',
    },
  };
}

export function createMockProcessingConfig(): ProcessingConfig {
  return {
    smoothingEnabled: true,
    smoothingTimeMs: 120,
    smoothingUpdateHz: 60,
    blackbarEnabled: true,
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
    device: 'USB Grabber MS2130',
    videoMode: '1920x1080@60 NV12',
    hdrEnabled: true,
    fpsLimit: 60,
    decimation: 2,
    softwareCaptureEnabled: false,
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
    { id: 'tok-living', comment: 'Home Assistant Living Room', lastUse: '2026-12-26 06:10' },
    { id: 'tok-remote', comment: 'Phone Control Shortcut', lastUse: '2026-12-25 22:41' },
  ];
}

export function createMockLogs(): LogEntry[] {
  return [
    { id: 1, timestamp: '06:24:01.104', level: 'INFO', logger: 'MAIN', message: 'LumaHDR core initialized (simulated mode).' },
    { id: 2, timestamp: '06:24:01.412', level: 'INFO', logger: 'WEBSERVER', message: 'Loaded web_resources.rcc (Vite build).' },
    { id: 3, timestamp: '06:24:02.018', level: 'INFO', logger: 'VIDEOGRABBER', message: 'Opened MS2130 capture stream 1920x1080@60 NV12.' },
    { id: 4, timestamp: '06:24:02.088', level: 'DEBUG', logger: 'SMOOTHING', message: 'Linear filter active: time=120ms, rate=60Hz.' },
    { id: 5, timestamp: '06:24:02.451', level: 'INFO', logger: 'LEDDEVICE', message: 'Streaming DDP packets to WLED 192.168.1.45:21324.' },
    { id: 6, timestamp: '06:24:11.902', level: 'WARNING', logger: 'HDR', message: 'Peak luminance frame clipped; tone-mapping active.' },
  ];
}

export function createMockLuts(): LutEntry[] {
  return [
    { id: 'lut-default-hdr', name: 'HDR10 Rec.2020 to sRGB', description: 'Standard balanced tone-mapping LUT for USB HDMI capture cards.', installed: true, sizeLabel: '2.1 MB' },
    { id: 'lut-warm-cinema', name: 'Warm Cinema D65', description: 'Slightly warmer shadow roll-off tuned for OLED dark rooms.', installed: false, sizeLabel: '2.1 MB' },
    { id: 'lut-vivid-game', name: 'Vivid Game Saturation', description: 'Higher mid-tone saturation curve for console HDR output.', installed: false, sizeLabel: '2.1 MB' },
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
    const r = Math.round(120 + 115 * Math.sin(t));
    const g = Math.round(110 + 95 * Math.sin(t + 2.1));
    const b = Math.round(135 + 110 * Math.sin(t + 4.2));
    out.push({ r, g, b });
  }
  return out;
}
