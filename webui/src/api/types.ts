export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'auth_required'
  | 'reconnecting'
  | 'disconnected';

export type DataViewMode = 'populated' | 'empty' | 'loading' | 'error';

export type RouteId = 'home' | 'strip' | 'capture' | 'logs' | 'settings';

export type SettingsTab = 'zones' | 'network' | 'system';

export interface DiscoveredDevice {
  name: string;
  value: string;
}

export interface ComponentState {
  name: string;
  enabled: boolean;
}

export interface PrioritySource {
  priority: number;
  componentId: string;
  owner: string;
  origin: string;
  active: boolean;
  visible: boolean;
  duration_ms?: number;
  value?: { RGB?: [number, number, number] };
}

export interface InstanceInfo {
  instance: number;
  friendly_name: string;
  running: boolean;
}

export interface EffectInfo {
  name: string;
  file?: string;
}

export interface AdjustmentInfo {
  id: string;
  gammaRed: number;
  gammaGreen: number;
  gammaBlue: number;
  luminanceGain: number;
  luminanceMinimum: number;
  backlightThreshold: number;
  backlightColored: boolean;
  brightness: number;
  brightnessCompensation: number;
}

export interface GrabberDeviceInfo {
  available: string[];
  active: string[];
  current?: string;
  lut_for_hdr_exists?: number;
}

export interface SystemGrabberInfo {
  device?: string;
  modes?: string[];
}

export interface PerformanceCounters {
  cpuUsage?: number;
  ramUsageMB?: number;
  temperatureC?: number;
  undervoltage?: boolean;
  grabberFps?: number;
  ledFps?: number;
  latencyMs?: number;
}

export interface LedCoord {
  hmin: number;
  hmax: number;
  vmin: number;
  vmax: number;
  group?: number;
  disabled?: boolean;
}

export interface ServerInfo {
  components: ComponentState[];
  priorities: PrioritySource[];
  priorities_autoselect: boolean;
  instance: InstanceInfo[];
  effects: EffectInfo[];
  adjustment: AdjustmentInfo[];
  leds?: LedCoord[];
  videomode: string;
  videomodehdr: number;
  grabbers?: GrabberDeviceInfo;
  systemGrabbers?: SystemGrabberInfo;
  ledMapppingType?: string;
  lastError?: string;
}

export interface SysInfo {
  hyperhdr: {
    version: string;
    build?: string;
    readOnlyMode?: boolean;
  };
  system: {
    architecture?: string;
    hostName?: string;
    prettyName?: string;
    kernelType?: string;
  };
}

export interface LedLayoutConfig {
  top: number;
  bottom: number;
  left: number;
  right: number;
  gap: number;
  startPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  direction: 'clockwise' | 'counter-clockwise';
}

export interface LedHardwareConfig {
  controllerType: string;
  host: string;
  port: number;
  serialPath: string;
  baudRate: number;
  rgbOrder: string;
  refreshTimeMs: number;
  maxRetry: number;
  awaMode: boolean;
  espHandshake: boolean;
  layout: LedLayoutConfig;
}

export interface ProcessingConfig {
  smoothingEnabled: boolean;
  smoothingTimeMs: number;
  smoothingUpdateHz: number;
  continuousOutput: boolean;
  antiFlickeringFilter: boolean;
  blackbarEnabled: boolean;
  blackbarThreshold: number;
  blackbarMode: 'default' | 'classic' | 'osd' | 'letterbox';
  gammaRed: number;
  gammaGreen: number;
  gammaBlue: number;
  luminanceGain: number;
}

export interface CaptureConfig {
  screenEnabled: boolean;
  screenDevice: string;
  screenFps: number;
  screenHardware: boolean;
  hdrEnabled: boolean;
  usbDevice: string;
  videoMode: string;
}

export interface NetworkConfig {
  webPort: number;
  jsonPort: number;
  flatbufPort: number;
  protoPort: number;
  localAdminAuth: boolean;
}

export interface TokenEntry {
  id: string;
  comment: string;
  lastUse: string;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  level: 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR';
  logger: string;
  message: string;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ToastMessage {
  id: number;
  kind: 'ok' | 'danger' | 'info';
  text: string;
}

export interface RpcResponse {
  command?: string;
  subcommand?: string;
  success?: boolean;
  error?: string;
  tan?: number;
  info?: Record<string, unknown>;
  result?: Record<string, unknown>;
  data?: unknown;
}
