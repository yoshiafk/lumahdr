import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { HyperHdrRpcClient } from './api/rpcClient';
import {
  createMockCaptureConfig,
  createMockHardwareConfig,
  createMockLogs,
  createMockNetworkConfig,
  createMockPerf,
  createMockProcessingConfig,
  createMockServerInfo,
  createMockSysInfo,
  createMockTokens,
  generateMockLedFrame,
  initialMockState,
  isMockEnabled,
} from './api/mockBackend';
import type {
  CaptureConfig,
  ConnectionStatus,
  DataViewMode,
  DiscoveredDevice,
  LedCoord,
  LedHardwareConfig,
  LedLayoutConfig,
  LogEntry,
  NetworkConfig,
  PerformanceCounters,
  ProcessingConfig,
  RgbColor,
  RpcResponse,
  ServerInfo,
  SysInfo,
  ToastMessage,
  TokenEntry,
} from './api/types';

export type ThemeMode = 'dark' | 'light';
export type ControlMode = 'auto' | 'color' | 'effect' | 'paused';

interface AppContextValue {
  isMock: boolean;
  dataMode: DataViewMode;
  setDataMode: (m: DataViewMode) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  connectionStatus: ConnectionStatus;
  reconnectAttempt: number;
  retryConnection: () => void;
  authRequired: boolean;
  submitLogin: (password: string) => void;
  lockSession: () => void;
  serverInfo: ServerInfo | null;
  sysInfo: SysInfo | null;
  perf: PerformanceCounters;
  activeInstance: number;
  switchInstance: (id: number) => void;
  leds: RgbColor[];
  ledCoords: LedCoord[];
  streamPaused: boolean;
  toggleStreamPaused: () => void;
  controlMode: ControlMode;
  activeColor: RgbColor;
  activeEffect: string;
  setSolidColor: (color: RgbColor, durationSec?: number) => void;
  playEffect: (name: string, durationSec?: number) => void;
  returnToAutoSource: () => void;
  setSourcePriority: (priority: number) => void;
  setComponentState: (name: string, enabled: boolean) => void;
  setBrightness: (gain: number) => void;
  setHdrMode: (enabled: boolean) => void;
  reconnectLedDevice: () => void;
  restartCapture: () => void;
  hardware: LedHardwareConfig;
  saveHardware: (next: LedHardwareConfig) => Promise<boolean>;
  discoverDevices: (controllerType: string) => Promise<DiscoveredDevice[]>;
  identifyDevice: () => void;
  processing: ProcessingConfig;
  saveProcessing: (next: ProcessingConfig) => Promise<boolean>;
  capture: CaptureConfig;
  saveCapture: (next: CaptureConfig) => Promise<boolean>;
  saveCaptureAndProcessing: (nextCap: CaptureConfig, nextProc: ProcessingConfig) => Promise<boolean>;
  createInstance: (name: string) => void;
  toggleInstanceRunning: (id: number, start: boolean) => void;
  renameInstance: (id: number, name: string) => void;
  deleteInstance: (id: number) => void;
  exportBackup: () => void;
  importBackup: (jsonText: string) => Promise<boolean>;
  network: NetworkConfig;
  saveNetwork: (next: NetworkConfig) => Promise<boolean>;
  tokens: TokenEntry[];
  refreshTokens: () => Promise<void>;
  createToken: (comment: string) => Promise<string | null>;
  deleteToken: (id: string) => Promise<void>;
  changePassword: (currentPw: string, nextPw: string) => Promise<{ ok: boolean; error?: string }>;
  sendRawRpc: (command: string, subcommand: string, payloadJson: string) => Promise<string>;
  logs: LogEntry[];
  logsPaused: boolean;
  toggleLogsPaused: () => void;
  setLogsActive: (active: boolean) => void;
  clearLogs: () => void;
  toasts: ToastMessage[];
  notify: (text: string, kind?: 'ok' | 'danger' | 'info') => void;
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const MAX_LOG_ENTRIES = 150;
const round4 = (n: number) => Math.max(0, Math.min(1, Math.round(n * 10000) / 10000));

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, unknown>) : null;
}

function parseLedCoords(raw: unknown): LedCoord[] {
  if (!Array.isArray(raw)) return [];
  const out: LedCoord[] = [];
  for (const item of raw) {
    const o = asObj(item);
    if (!o) continue;
    const { hmin, hmax, vmin, vmax, group, disabled } = o;
    if (
      typeof hmin === 'number' && Number.isFinite(hmin) &&
      typeof hmax === 'number' && Number.isFinite(hmax) &&
      typeof vmin === 'number' && Number.isFinite(vmin) &&
      typeof vmax === 'number' && Number.isFinite(vmax)
    ) {
      const entry: LedCoord = { hmin, hmax, vmin, vmax };
      if (typeof group === 'number' && Number.isFinite(group)) entry.group = group;
      if (typeof disabled === 'boolean') entry.disabled = disabled;
      out.push(entry);
    }
  }
  return out;
}

function buildLedsArray(layout: LedLayoutConfig): Array<{ hmin: number; hmax: number; vmin: number; vmax: number; group: number }> {
  const hdepth = 0.15;
  const vdepth = 0.18;
  const out: Array<{ hmin: number; hmax: number; vmin: number; vmax: number; group: number }> = [];

  const top = Math.max(0, Math.round(layout.top));
  const right = Math.max(0, Math.round(layout.right));
  const bottom = Math.max(0, Math.round(layout.bottom));
  const left = Math.max(0, Math.round(layout.left));
  const gap = Math.max(0, Math.min(Math.round(layout.gap), Math.floor(bottom / 2)));

  for (let i = 0; i < top; i++) {
    out.push({ hmin: round4(i / top), hmax: round4((i + 1) / top), vmin: 0, vmax: vdepth, group: 0 });
  }
  for (let i = 0; i < right; i++) {
    out.push({ hmin: round4(1 - hdepth), hmax: 1, vmin: round4(i / right), vmax: round4((i + 1) / right), group: 0 });
  }
  if (bottom > 0) {
    const slots = bottom + gap;
    const leftSide = Math.ceil(bottom / 2);
    const rightSide = bottom - leftSide;
    for (let i = 0; i < rightSide; i++) {
      const slot = slots - 1 - i;
      out.push({ hmin: round4(slot / slots), hmax: round4((slot + 1) / slots), vmin: round4(1 - vdepth), vmax: 1, group: 0 });
    }
    for (let i = 0; i < leftSide; i++) {
      const slot = leftSide - 1 - i;
      out.push({ hmin: round4(slot / slots), hmax: round4((slot + 1) / slots), vmin: round4(1 - vdepth), vmax: 1, group: 0 });
    }
  }
  for (let i = left - 1; i >= 0; i--) {
    out.push({ hmin: 0, hmax: hdepth, vmin: round4(i / left), vmax: round4((i + 1) / left), group: 0 });
  }

  return layout.direction === 'counter-clockwise' ? out.reverse() : out;
}

function hydrateHardware(cfg: Record<string, unknown>, prev: LedHardwareConfig): LedHardwareConfig {
  const next: LedHardwareConfig = { ...prev, layout: { ...prev.layout } };
  const d = asObj(cfg.device);
  if (d) {
    if (typeof d.type === 'string' && d.type.trim()) next.controllerType = d.type.trim();
    if (typeof d.colorOrder === 'string' && d.colorOrder.trim()) next.rgbOrder = d.colorOrder.trim().toUpperCase();
    if (typeof d.host === 'string') next.host = d.host;
    if (typeof d.port === 'number' && Number.isFinite(d.port)) next.port = d.port;
    if (typeof d.output === 'string') next.serialPath = d.output;
    if (typeof d.rate === 'number' && Number.isFinite(d.rate)) next.baudRate = d.rate;
    if (typeof d.refreshTime === 'number' && Number.isFinite(d.refreshTime)) next.refreshTimeMs = d.refreshTime;
    if (typeof d.maxRetry === 'number' && Number.isFinite(d.maxRetry)) next.maxRetry = d.maxRetry;
    if (typeof d.awa_mode === 'boolean') next.awaMode = d.awa_mode;
    if (typeof d.espHandshake === 'boolean') next.espHandshake = d.espHandshake;
  }

  const ledCfg = asObj(cfg.ledConfig);
  const classic = ledCfg ? asObj(ledCfg.classic) : null;
  if (classic) {
    if (typeof classic.top === 'number' && Number.isFinite(classic.top)) next.layout.top = classic.top;
    if (typeof classic.right === 'number' && Number.isFinite(classic.right)) next.layout.right = classic.right;
    if (typeof classic.bottom === 'number' && Number.isFinite(classic.bottom)) next.layout.bottom = classic.bottom;
    if (typeof classic.left === 'number' && Number.isFinite(classic.left)) next.layout.left = classic.left;
    if (typeof classic.glength === 'number' && Number.isFinite(classic.glength)) next.layout.gap = classic.glength;
    if (typeof classic.reverse === 'boolean') {
      next.layout.direction = classic.reverse ? 'counter-clockwise' : 'clockwise';
    }
  }
  return next;
}

function hydrateProcessing(cfg: Record<string, unknown>, prev: ProcessingConfig): ProcessingConfig {
  const next: ProcessingConfig = { ...prev };
  const sm = asObj(cfg.smoothing);
  if (sm) {
    if (typeof sm.enable === 'boolean') next.smoothingEnabled = sm.enable;
    if (typeof sm.time_ms === 'number' && Number.isFinite(sm.time_ms)) next.smoothingTimeMs = sm.time_ms;
    if (typeof sm.updateFrequency === 'number' && Number.isFinite(sm.updateFrequency)) next.smoothingUpdateHz = sm.updateFrequency;
    if (typeof sm.continuousOutput === 'boolean') next.continuousOutput = sm.continuousOutput;
    if (typeof sm.antiFlickeringFilter === 'boolean') next.antiFlickeringFilter = sm.antiFlickeringFilter;
  }
  const bb = asObj(cfg.blackborderdetector);
  if (bb) {
    if (typeof bb.enable === 'boolean') next.blackbarEnabled = bb.enable;
    if (typeof bb.threshold === 'number' && Number.isFinite(bb.threshold)) next.blackbarThreshold = bb.threshold;
    if (typeof bb.mode === 'string' && ['default', 'classic', 'osd', 'letterbox'].includes(bb.mode)) {
      next.blackbarMode = bb.mode as ProcessingConfig['blackbarMode'];
    }
  }
  const color = asObj(cfg.color);
  const adjArr = color && Array.isArray(color.channelAdjustment) ? color.channelAdjustment : null;
  const adj = adjArr && adjArr.length > 0 ? asObj(adjArr[0]) : null;
  if (adj) {
    if (typeof adj.gammaRed === 'number' && Number.isFinite(adj.gammaRed)) next.gammaRed = adj.gammaRed;
    if (typeof adj.gammaGreen === 'number' && Number.isFinite(adj.gammaGreen)) next.gammaGreen = adj.gammaGreen;
    if (typeof adj.gammaBlue === 'number' && Number.isFinite(adj.gammaBlue)) next.gammaBlue = adj.gammaBlue;
    if (typeof adj.luminanceGain === 'number' && Number.isFinite(adj.luminanceGain)) next.luminanceGain = adj.luminanceGain;
  }
  return next;
}

function hydrateCapture(cfg: Record<string, unknown>, prev: CaptureConfig): CaptureConfig {
  const next: CaptureConfig = { ...prev };
  const sc = asObj(cfg.systemControl);
  if (sc && typeof sc.systemInstanceEnable === 'boolean') {
    next.screenEnabled = sc.systemInstanceEnable;
  }
  const sg = asObj(cfg.systemGrabber);
  if (sg) {
    if (typeof sg.device === 'string' && sg.device.trim()) next.screenDevice = sg.device;
    if (typeof sg.fps === 'number' && Number.isFinite(sg.fps)) next.screenFps = sg.fps;
    if (typeof sg.hardware === 'boolean') next.screenHardware = sg.hardware;
    if (typeof sg.hdrToneMapping === 'boolean') next.hdrEnabled = sg.hdrToneMapping;
  }
  const vg = asObj(cfg.grabberV4L2);
  if (vg && typeof vg.device === 'string') {
    next.usbDevice = vg.device;
  }
  return next;
}

function hydrateNetwork(cfg: Record<string, unknown>, prev: NetworkConfig): NetworkConfig {
  const next: NetworkConfig = { ...prev };
  const wc = asObj(cfg.webConfig);
  if (wc && typeof wc.port === 'number' && Number.isFinite(wc.port)) next.webPort = wc.port;
  const js = asObj(cfg.jsonServer);
  if (js && typeof js.port === 'number' && Number.isFinite(js.port)) next.jsonPort = js.port;
  const fb = asObj(cfg.flatbufServer);
  if (fb && typeof fb.port === 'number' && Number.isFinite(fb.port)) next.flatbufPort = fb.port;
  const pb = asObj(cfg.protoServer);
  if (pb && typeof pb.port === 'number' && Number.isFinite(pb.port)) next.protoPort = pb.port;
  const net = asObj(cfg.network);
  if (net && typeof net.localAdminAuth === 'boolean') next.localAdminAuth = net.localAdminAuth;
  return next;
}

function applyPerformanceReport(report: Record<string, unknown>, prev: PerformanceCounters): PerformanceCounters {
  const type = typeof report.type === 'number' ? report.type : -1;
  const remove = report.remove === 1;
  const param1 = report.param1;
  const name = typeof report.name === 'string' ? report.name : '';

  if (remove) {
    if (type === 1 || type === 2) return { ...prev, grabberFps: undefined };
    if (type === 3) return { ...prev, ledFps: undefined };
    return prev;
  }

  switch (type) {
    case 1:
    case 2:
      return typeof param1 === 'number' && param1 >= 0 ? { ...prev, grabberFps: param1 } : prev;
    case 3:
      return typeof param1 === 'number' && param1 >= 0 ? { ...prev, ledFps: param1 } : prev;
    case 4: {
      if (!name) return prev;
      try {
        const parsed = JSON.parse(name) as Record<string, unknown>;
        if (typeof parsed.total === 'number' && Number.isFinite(parsed.total)) {
          return { ...prev, cpuUsage: parsed.total };
        }
      } catch {
        // ignore malformed JSON
      }
      return prev;
    }
    case 5: {
      if (!name) return prev;
      try {
        const parsed = JSON.parse(name) as Record<string, unknown>;
        if (typeof parsed.takenMem === 'number' && Number.isFinite(parsed.takenMem)) {
          return { ...prev, ramUsageMB: parsed.takenMem };
        }
      } catch {
        // ignore malformed JSON
      }
      return prev;
    }
    case 6: {
      if (!name) return prev;
      const val = Number.parseFloat(name.replace(/<[^>]*>/g, '').trim());
      return Number.isFinite(val) ? { ...prev, temperatureC: val } : prev;
    }
    case 7:
      return { ...prev, undervoltage: name.trim() === '1' };
    default:
      return prev;
  }
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('lumahdr-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const isMock = useMemo(() => isMockEnabled(), []);
  const [dataMode, setDataMode] = useState<DataViewMode>(() => (isMock ? initialMockState() : 'populated'));
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(isMock ? 'connected' : 'connecting');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [authRequired, setAuthRequired] = useState(false);
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(() => (isMock ? createMockServerInfo() : null));
  const [sysInfo, setSysInfo] = useState<SysInfo | null>(() => (isMock ? createMockSysInfo() : null));
  const [perf, setPerf] = useState<PerformanceCounters>(() => (isMock ? createMockPerf() : {}));
  const [activeInstance, setActiveInstance] = useState(0);
  const [streamPaused, setStreamPaused] = useState(false);
  const [controlMode, setControlMode] = useState<ControlMode>('auto');
  const [activeColor, setActiveColor] = useState<RgbColor>({ r: 245, g: 158, b: 11 });
  const [activeEffect, setActiveEffect] = useState('Warm Sunset');
  const [leds, setLeds] = useState<RgbColor[]>(() => (isMock ? generateMockLedFrame(48, 0) : []));
  const [ledCoords, setLedCoords] = useState<LedCoord[]>([]);
  const [hardware, setHardware] = useState<LedHardwareConfig>(createMockHardwareConfig);
  const [processing, setProcessing] = useState<ProcessingConfig>(createMockProcessingConfig);
  const [capture, setCapture] = useState<CaptureConfig>(createMockCaptureConfig);
  const [network, setNetwork] = useState<NetworkConfig>(createMockNetworkConfig);
  const [tokens, setTokens] = useState<TokenEntry[]>(() => (isMock ? createMockTokens() : []));
  const [logs, setLogs] = useState<LogEntry[]>(() => (isMock ? createMockLogs() : []));
  const [logsPaused, setLogsPaused] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const rpcRef = useRef<HyperHdrRpcClient | null>(null);
  const rawConfigRef = useRef<Record<string, unknown>>({});
  const lastLedsFlatRef = useRef<number[]>([]);
  const toastIdRef = useRef(1);
  const logIdRef = useRef(100);
  const phaseRef = useRef(0);
  const streamPausedRef = useRef(streamPaused);
  const logsPausedRef = useRef(logsPaused);
  const logsActiveRef = useRef(false);
  const usedStoredTokenRef = useRef(false);
  const brightnessTimerRef = useRef<number | null>(null);

  useEffect(() => {
    streamPausedRef.current = streamPaused;
  }, [streamPaused]);

  useEffect(() => {
    logsPausedRef.current = logsPaused;
  }, [logsPaused]);

  const notify = useCallback((text: string, kind: 'ok' | 'danger' | 'info' = 'ok') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, kind, text }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('lumahdr-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((p) => (p === 'dark' ? 'light' : 'dark')), []);

  const setLogsActive = useCallback(
    (active: boolean) => {
      logsActiveRef.current = active;
      if (isMock) return;
      if (active) rpcRef.current?.startLogging();
      else rpcRef.current?.stopLogging();
    },
    [isMock],
  );

  const refreshTokens = useCallback(async () => {
    if (isMock || !rpcRef.current) return;
    const res = await rpcRef.current.getTokenList();
    if (res.success && Array.isArray(res.info)) {
      const list = (res.info as Array<Record<string, unknown>>).map((t) => ({
        id: String(t.id ?? ''),
        comment: String(t.comment ?? 'API Client'),
        lastUse: String(t.last_use ?? 'Never used'),
      }));
      setTokens(list);
    }
  }, [isMock]);

  useEffect(() => {
    if (isMock) return;
    const TOKEN_KEY = 'lumahdr-login-token';
    const readToken = (): string | null => {
      try {
        return window.sessionStorage.getItem(TOKEN_KEY);
      } catch {
        return null;
      }
    };
    const saveToken = (token: string) => {
      try {
        window.sessionStorage.setItem(TOKEN_KEY, token);
      } catch {
        // ignore storage errors
      }
    };
    const clearToken = () => {
      try {
        window.sessionStorage.removeItem(TOKEN_KEY);
      } catch {
        // ignore storage errors
      }
    };

    const client = new HyperHdrRpcClient();
    rpcRef.current = client;
    let perfTimer: number | null = null;
    let authenticated = false;

    const startPerfPolling = () => {
      if (perfTimer !== null) window.clearInterval(perfTimer);
      client.requestPerformance(true);
      perfTimer = window.setInterval(() => {
        if (!document.hidden) client.requestPerformance(true);
      }, 3000);
    };

    const stopPerfPolling = () => {
      if (perfTimer !== null) {
        window.clearInterval(perfTimer);
        perfTimer = null;
      }
    };

    const bootstrapSession = () => {
      authenticated = true;
      client.send('sysinfo');
      client.requestServerInfoWithSubs();
      client.subscribePerformance();
      client.requestConfig();
      if (!document.hidden) {
        startPerfPolling();
        if (!streamPausedRef.current) client.startLedStream(150);
      }
      if (logsActiveRef.current) client.startLogging();
    };

    const onVisibility = () => {
      if (!authenticated) return;
      if (document.hidden) {
        stopPerfPolling();
        client.stopLedStream();
      } else {
        startPerfPolling();
        if (!streamPausedRef.current) client.startLedStream(150);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const unsubStatus = client.onStatus((status, attempt) => {
      setConnectionStatus(status);
      setReconnectAttempt(attempt);
      if (status !== 'connected') {
        authenticated = false;
        stopPerfPolling();
      }
    });

    const applyConfigSnapshot = (cfg: Record<string, unknown>, merge: boolean) => {
      rawConfigRef.current = merge ? { ...rawConfigRef.current, ...cfg } : cfg;
      setHardware((prev) => hydrateHardware(cfg, prev));
      setProcessing((prev) => hydrateProcessing(cfg, prev));
      setCapture((prev) => hydrateCapture(cfg, prev));
      setNetwork((prev) => hydrateNetwork(cfg, prev));
      if (cfg.leds !== undefined) {
        const parsed = parseLedCoords(cfg.leds);
        if (parsed.length > 0) setLedCoords(parsed);
      }
    };

    const unsubMsg = client.onMessage((msg: RpcResponse) => {
      if (msg.command === 'authorize-adminRequired') {
        if (Boolean(msg.info?.adminRequired)) {
          client.checkNewPasswordRequired();
        } else {
          setAuthRequired(false);
          bootstrapSession();
        }
        return;
      }
      if (msg.command === 'authorize-newPasswordRequired') {
        const storedToken = readToken();
        if (storedToken) {
          usedStoredTokenRef.current = true;
          client.loginWithToken(storedToken);
        } else if (Boolean(msg.info?.newPasswordRequired)) {
          usedStoredTokenRef.current = false;
          client.login('hyperhdr');
        } else {
          setAuthRequired(true);
        }
        return;
      }
      if (msg.command === 'authorize-login') {
        if (msg.success) {
          const token = msg.info?.token;
          if (typeof token === 'string' && token.length > 0) saveToken(token);
          usedStoredTokenRef.current = false;
          setAuthRequired(false);
          bootstrapSession();
        } else if (usedStoredTokenRef.current) {
          usedStoredTokenRef.current = false;
          clearToken();
          client.checkNewPasswordRequired();
        } else {
          setAuthRequired(true);
          notify('Password rejected.', 'danger');
        }
        return;
      }
      if (msg.command === 'sysinfo' && msg.info) setSysInfo(msg.info as unknown as SysInfo);
      if (msg.command === 'serverinfo' && msg.info) {
        setServerInfo(msg.info as unknown as ServerInfo);
        const parsed = parseLedCoords(msg.info.leds);
        if (parsed.length > 0) setLedCoords(parsed);
      }
      if (msg.command === 'config-getconfig' && msg.info) {
        applyConfigSnapshot(msg.info, false);
      }
      if (msg.command === 'settings-update') {
        const payload = asObj(msg.data ?? msg.info);
        if (payload) applyConfigSnapshot(payload, true);
      }
      if (msg.command === 'components-update') {
        const upd = asObj(msg.data ?? msg.info);
        if (upd && typeof upd.name === 'string' && typeof upd.enabled === 'boolean') {
          setServerInfo((prev) => {
            if (!prev) return prev;
            const exists = prev.components.some((c) => c.name === upd.name);
            return {
              ...prev,
              components: exists
                ? prev.components.map((c) => (c.name === upd.name ? { ...c, enabled: upd.enabled as boolean } : c))
                : [...prev.components, { name: upd.name as string, enabled: upd.enabled as boolean }],
            };
          });
        }
      }
      if (msg.command === 'priorities-update') {
        const upd = asObj(msg.data ?? msg.info);
        if (upd) {
          setServerInfo((prev) =>
            prev
              ? {
                  ...prev,
                  priorities: Array.isArray(upd.priorities) ? (upd.priorities as ServerInfo['priorities']) : prev.priorities,
                  priorities_autoselect:
                    typeof upd.priorities_autoselect === 'boolean'
                      ? upd.priorities_autoselect
                      : prev.priorities_autoselect,
                }
              : prev,
          );
        }
      }
      if (msg.command === 'instance-update') {
        const list = Array.isArray(msg.data) ? msg.data : Array.isArray(msg.info) ? msg.info : null;
        if (list) setServerInfo((prev) => (prev ? { ...prev, instance: list as ServerInfo['instance'] } : prev));
      }
      if (msg.command === 'videomodehdr-update') {
        const upd = asObj(msg.data ?? msg.info);
        if (upd) {
          const hdrVal =
            typeof upd.videomodehdr === 'boolean'
              ? upd.videomodehdr ? 1 : 0
              : typeof upd.videomodehdr === 'number'
                ? upd.videomodehdr
                : typeof upd.HDR === 'number'
                  ? upd.HDR
                  : undefined;
          if (hdrVal !== undefined) {
            setServerInfo((prev) => (prev ? { ...prev, videomodehdr: hdrVal } : prev));
            setCapture((prev) => ({ ...prev, hdrEnabled: hdrVal === 1 }));
          }
        }
      }
      if (msg.command === 'videomode-update') {
        const upd = asObj(msg.data ?? msg.info);
        if (upd && typeof upd.videomode === 'string') {
          setServerInfo((prev) => (prev ? { ...prev, videomode: upd.videomode as string } : prev));
        }
      }
      if (msg.command === 'ledcolors-ledstream-update' && !streamPausedRef.current) {
        const rawLeds = asObj(msg.result)?.leds ?? asObj(msg.info)?.leds;
        if (Array.isArray(rawLeds) && rawLeds.length >= 3) {
          const flat = rawLeds as number[];
          const prevFlat = lastLedsFlatRef.current;
          let changed = flat.length !== prevFlat.length;
          if (!changed) {
            for (let i = 0; i < flat.length; i++) {
              if (flat[i] !== prevFlat[i]) {
                changed = true;
                break;
              }
            }
          }
          if (!changed) return;
          lastLedsFlatRef.current = flat.slice();
          const parsed: RgbColor[] = [];
          for (let i = 0; i + 2 < flat.length; i += 3) parsed.push({ r: flat[i], g: flat[i + 1], b: flat[i + 2] });
          setLeds(parsed);
        }
      }
      if (msg.command === 'logging-update' && logsActiveRef.current && !logsPausedRef.current) {
        const rawMsgs = asObj(msg.result)?.messages ?? asObj(msg.info)?.messages;
        if (Array.isArray(rawMsgs)) {
          const incoming = (rawMsgs as Array<Record<string, unknown>>).map((m) => {
            const rawLevel = String(m.levelString ?? m.level_string ?? 'INFO').toUpperCase();
            const level: LogEntry['level'] =
              rawLevel === 'WARN' || rawLevel === 'WARNING'
                ? 'WARNING'
                : rawLevel === 'ERR' || rawLevel === 'ERROR'
                  ? 'ERROR'
                  : rawLevel === 'DEBUG'
                    ? 'DEBUG'
                    : 'INFO';
            const utimeMs = m.utime !== undefined ? Number(m.utime) : NaN;
            const timestamp =
              Number.isFinite(utimeMs) && utimeMs > 0
                ? new Date(utimeMs).toLocaleTimeString()
                : typeof m.timestamp === 'string' && m.timestamp
                  ? m.timestamp
                  : new Date().toLocaleTimeString();
            const messageText = String(m.message ?? '');
            if (level === 'ERROR') {
              setServerInfo((prev) => (prev ? { ...prev, lastError: messageText } : prev));
            }
            return {
              id: logIdRef.current++,
              timestamp,
              level,
              logger: String(m.loggerName ?? m.logger_name ?? 'CORE'),
              message: messageText,
            };
          });
          setLogs((prev) => [...prev, ...incoming].slice(-MAX_LOG_ENTRIES));
        }
      }
      if (msg.command === 'performance-update') {
        const raw = asObj(msg.data ?? msg.info);
        if (raw) {
          if (Array.isArray(raw.broadcast)) {
            const list = raw.broadcast as Array<Record<string, unknown>>;
            setPerf((prev) => list.reduce((acc, item) => (asObj(item) ? applyPerformanceReport(item, acc) : acc), prev));
          } else {
            setPerf((prev) => applyPerformanceReport(raw, prev));
          }
        }
      }
    });

    client.connect();
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stopPerfPolling();
      if (brightnessTimerRef.current !== null) window.clearTimeout(brightnessTimerRef.current);
      unsubStatus();
      unsubMsg();
      client.disconnect();
      rpcRef.current = null;
    };
  }, [isMock, notify]);

  useEffect(() => {
    if (!isMock || streamPaused || controlMode === 'paused' || dataMode !== 'populated') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const total = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      phaseRef.current += 0.14;
      setLeds(generateMockLedFrame(Math.max(12, total), phaseRef.current, controlMode === 'color' ? activeColor : null));
    }, 400);
    return () => window.clearInterval(timer);
  }, [isMock, streamPaused, controlMode, activeColor, hardware.layout, dataMode]);

  const setComponentState = useCallback(
    (name: string, enabled: boolean) => {
      if (!isMock) rpcRef.current?.setComponentState(name, enabled);
      setServerInfo((prev) =>
        prev ? { ...prev, components: prev.components.map((c) => (c.name === name ? { ...c, enabled } : c)) } : prev,
      );
      if (name === 'ALL') setControlMode(enabled ? 'auto' : 'paused');
    },
    [isMock],
  );

  const saveConfigSections = useCallback(async (sections: Record<string, unknown>): Promise<RpcResponse | undefined> => {
    if (!rpcRef.current) return { success: false, error: 'WebSocket not connected' };
    if (Object.keys(rawConfigRef.current).length === 0) {
      const fresh = await rpcRef.current.getConfigAsync();
      const freshInfo = asObj(fresh.info);
      if (fresh.success && freshInfo) {
        rawConfigRef.current = freshInfo;
      } else {
        return { success: false, error: 'Configuration not loaded yet. Please wait and retry.' };
      }
    }
    const fullConfig: Record<string, unknown> = { ...rawConfigRef.current, ...sections };
    const res = await rpcRef.current.setConfig(fullConfig);
    if (res.success) {
      rawConfigRef.current = fullConfig;
    }
    return res;
  }, []);

  const buildProcessingSections = (next: ProcessingConfig): Record<string, unknown> => {
    const existingSmooth = asObj(rawConfigRef.current.smoothing) ?? {};
    const existingBb = asObj(rawConfigRef.current.blackborderdetector) ?? {};
    const existingColor = asObj(rawConfigRef.current.color) ?? {};
    const existingAdjArr = Array.isArray(existingColor.channelAdjustment) ? existingColor.channelAdjustment : [];
    const existingAdj = existingAdjArr.length > 0 ? asObj(existingAdjArr[0]) ?? {} : { id: 'default' };
    return {
      smoothing: {
        ...existingSmooth,
        enable: next.smoothingEnabled,
        time_ms: next.smoothingTimeMs,
        updateFrequency: next.smoothingUpdateHz,
        continuousOutput: next.continuousOutput,
        antiFlickeringFilter: next.antiFlickeringFilter,
      },
      blackborderdetector: {
        ...existingBb,
        enable: next.blackbarEnabled,
        threshold: next.blackbarThreshold,
        mode: next.blackbarMode,
      },
      color: {
        ...existingColor,
        channelAdjustment: [
          {
            ...existingAdj,
            gammaRed: next.gammaRed,
            gammaGreen: next.gammaGreen,
            gammaBlue: next.gammaBlue,
            luminanceGain: next.luminanceGain,
          },
          ...existingAdjArr.slice(1),
        ],
      },
    };
  };

  const buildCaptureSections = (next: CaptureConfig): Record<string, unknown> => {
    const existingSg = asObj(rawConfigRef.current.systemGrabber) ?? {};
    const existingSc = asObj(rawConfigRef.current.systemControl) ?? {};
    return {
      systemGrabber: {
        ...existingSg,
        device: next.screenDevice,
        fps: next.screenFps,
        hardware: next.screenHardware,
        hdrToneMapping: next.hdrEnabled,
      },
      systemControl: {
        ...existingSc,
        systemInstanceEnable: next.screenEnabled,
      },
    };
  };

  const value: AppContextValue = {
    isMock,
    dataMode,
    setDataMode,
    theme,
    toggleTheme,
    connectionStatus,
    reconnectAttempt,
    retryConnection: () => {
      if (isMock) {
        setConnectionStatus('connected');
        setDataMode('populated');
        notify('Reconnected (simulated).', 'ok');
      } else rpcRef.current?.retryNow();
    },
    authRequired,
    submitLogin: (password) => {
      if (isMock) {
        setAuthRequired(false);
        notify('Signed in.', 'ok');
      } else rpcRef.current?.login(password);
    },
    lockSession: () => {
      if (isMock) {
        setAuthRequired(true);
        notify('Session locked.', 'info');
      } else {
        try {
          window.sessionStorage.removeItem('lumahdr-login-token');
        } catch {
          // ignore storage errors
        }
        usedStoredTokenRef.current = false;
        rpcRef.current?.logout();
        setAuthRequired(true);
      }
    },
    serverInfo,
    sysInfo,
    perf,
    activeInstance,
    switchInstance: (id) => {
      setActiveInstance(id);
      lastLedsFlatRef.current = [];
      if (!isMock) {
        rpcRef.current?.switchInstance(id);
        window.setTimeout(() => {
          rpcRef.current?.requestServerInfoWithSubs();
          rpcRef.current?.requestConfig();
          if (!streamPausedRef.current && !document.hidden) rpcRef.current?.startLedStream(150);
        }, 150);
      }
      const found = serverInfo?.instance.find((i) => i.instance === id);
      notify(`Switched to ${found?.friendly_name ?? `Zone ${id}`}.`, 'info');
    },
    leds,
    ledCoords,
    streamPaused,
    toggleStreamPaused: () => {
      const nextPaused = !streamPausedRef.current;
      streamPausedRef.current = nextPaused;
      setStreamPaused(nextPaused);
      if (!isMock) {
        if (nextPaused) rpcRef.current?.stopLedStream();
        else if (!document.hidden) rpcRef.current?.startLedStream(150);
      }
    },
    controlMode,
    activeColor,
    activeEffect,
    setSolidColor: (color, durationSec = 0) => {
      setActiveColor(color);
      setControlMode('color');
      const total = hardware.layout.top + hardware.layout.right + hardware.layout.bottom + hardware.layout.left;
      setLeds(generateMockLedFrame(Math.max(12, total), 0, color));
      if (!isMock) rpcRef.current?.setColor(color.r, color.g, color.b, durationSec);
      else {
        setServerInfo((prev) =>
          prev
            ? {
                ...prev,
                priorities_autoselect: false,
                priorities: [
                  { priority: 50, componentId: 'COLOR', owner: `Solid RGB(${color.r}, ${color.g}, ${color.b})`, origin: 'LumaHDR Web', active: true, visible: true },
                  ...prev.priorities.filter((p) => p.priority !== 50).map((p) => ({ ...p, visible: false })),
                ],
              }
            : prev,
        );
      }
      notify(`Color set to RGB(${color.r}, ${color.g}, ${color.b}).`, 'ok');
    },
    playEffect: (name, durationSec = 0) => {
      setActiveEffect(name);
      setControlMode('effect');
      if (!isMock) rpcRef.current?.playEffect(name, durationSec);
      else {
        setServerInfo((prev) =>
          prev
            ? {
                ...prev,
                priorities_autoselect: false,
                priorities: [
                  { priority: 50, componentId: 'EFFECT', owner: name, origin: 'LumaHDR Web', active: true, visible: true },
                  ...prev.priorities.filter((p) => p.priority !== 50).map((p) => ({ ...p, visible: false })),
                ],
              }
            : prev,
        );
      }
      notify(`Playing ${name}.`, 'ok');
    },
    returnToAutoSource: () => {
      setControlMode('auto');
      if (!isMock) {
        rpcRef.current?.clearPriority(50);
        rpcRef.current?.setAutoSource();
      } else {
        setServerInfo((prev) => {
          if (!prev) return prev;
          const rest = prev.priorities.filter((p) => p.priority !== 50);
          return { ...prev, priorities_autoselect: true, priorities: rest.map((p, idx) => ({ ...p, visible: idx === 0 })) };
        });
      }
      notify('Back to screen sync.', 'ok');
    },
    setSourcePriority: (priority) => {
      if (!isMock) rpcRef.current?.setSource(priority);
      else {
        setServerInfo((prev) =>
          prev ? { ...prev, priorities_autoselect: false, priorities: prev.priorities.map((p) => ({ ...p, visible: p.priority === priority })) } : prev,
        );
      }
      notify(`Selected input priority ${priority}.`, 'info');
    },
    setComponentState: (name, enabled) => {
      setComponentState(name, enabled);
      notify(`${name === 'ALL' ? 'All Lights' : name} turned ${enabled ? 'On' : 'Off'}.`, 'ok');
    },
    setBrightness: (gain) => {
      const clamped = Math.max(0.2, Math.min(2.0, Math.round(gain * 100) / 100));
      setProcessing((prev) => ({ ...prev, luminanceGain: clamped }));
      if (!isMock) {
        if (brightnessTimerRef.current !== null) window.clearTimeout(brightnessTimerRef.current);
        brightnessTimerRef.current = window.setTimeout(() => {
          rpcRef.current?.setAdjustment({ luminanceGain: clamped });
        }, 90);
      }
    },
    setHdrMode: (enabled) => {
      if (!isMock) rpcRef.current?.setHdrMode(enabled);
      setServerInfo((prev) => (prev ? { ...prev, videomodehdr: enabled ? 1 : 0 } : prev));
      setCapture((prev) => ({ ...prev, hdrEnabled: enabled }));
      notify(`HDR tone mapping ${enabled ? 'enabled' : 'disabled'}.`, 'ok');
    },
    reconnectLedDevice: () => {
      if (isMock) {
        setServerInfo((prev) => (prev ? { ...prev, lastError: '' } : prev));
        setComponentState('LEDDEVICE', true);
        notify('LED strip reconnected (simulated).', 'ok');
        return;
      }
      setComponentState('LEDDEVICE', false);
      window.setTimeout(() => {
        setComponentState('LEDDEVICE', true);
        setServerInfo((prev) => (prev ? { ...prev, lastError: '' } : prev));
      }, 450);
      notify('Reconnecting LED strip...', 'info');
    },
    restartCapture: () => {
      if (isMock) {
        setComponentState('SYSTEMGRABBER', true);
        notify('Screen capture restarted (simulated).', 'ok');
        return;
      }
      setComponentState('SYSTEMGRABBER', false);
      window.setTimeout(() => setComponentState('SYSTEMGRABBER', true), 450);
      notify('Restarting screen capture...', 'info');
    },
    hardware,
    saveHardware: async (next) => {
      if (isMock) {
        setHardware(next);
        notify('LED strip settings saved (simulated).', 'ok');
        return true;
      }
      const existingDevice = asObj(rawConfigRef.current.device) ?? {};
      const t = next.controllerType.toLowerCase();
      const mergedDevice: Record<string, unknown> = {
        ...existingDevice,
        type: next.controllerType,
        colorOrder: next.rgbOrder.toLowerCase(),
        refreshTime: next.refreshTimeMs,
        maxRetry: next.maxRetry,
      };
      if (t === 'adalight' || t === 'skydimo') {
        mergedDevice.output = next.serialPath;
        mergedDevice.rate = next.baudRate;
        if (t === 'adalight') {
          mergedDevice.awa_mode = next.awaMode;
          mergedDevice.espHandshake = next.espHandshake;
        }
      } else if (t === 'wled' || t === 'philipshue' || t === 'philipshuev2') {
        mergedDevice.host = next.host;
        mergedDevice.port = next.port;
      } else if (t === 'synclight') {
        mergedDevice.output = next.serialPath;
      }

      const existingLedCfg = asObj(rawConfigRef.current.ledConfig) ?? {};
      const existingClassic = asObj(existingLedCfg.classic) ?? {};
      const mergedLedConfig: Record<string, unknown> = {
        ...existingLedCfg,
        classic: {
          ...existingClassic,
          top: next.layout.top,
          right: next.layout.right,
          bottom: next.layout.bottom,
          left: next.layout.left,
          glength: next.layout.gap,
          reverse: next.layout.direction === 'counter-clockwise',
        },
      };

      const layoutChanged =
        next.layout.top !== hardware.layout.top ||
        next.layout.right !== hardware.layout.right ||
        next.layout.bottom !== hardware.layout.bottom ||
        next.layout.left !== hardware.layout.left ||
        next.layout.gap !== hardware.layout.gap ||
        next.layout.direction !== hardware.layout.direction;

      const payload: Record<string, unknown> = {
        device: mergedDevice,
        ledConfig: mergedLedConfig,
      };
      if (layoutChanged) payload.leds = buildLedsArray(next.layout);

      const res = await saveConfigSections(payload);
      if (res?.success) {
        setHardware(next);
        if (Array.isArray(payload.leds)) {
          const parsed = parseLedCoords(payload.leds);
          if (parsed.length > 0) setLedCoords(parsed);
        }
        notify('LED strip settings saved.', 'ok');
        return true;
      }
      notify(res?.error || 'Could not save LED strip settings.', 'danger');
      return false;
    },
    discoverDevices: async (controllerType) => {
      if (isMock) {
        if (controllerType === 'wled') return [{ name: 'WLED Living Room (192.168.1.45)', value: '192.168.1.45' }];
        return [{ name: 'USB-SERIAL CH340 (COM3)', value: 'COM3' }];
      }
      const res = await rpcRef.current?.discoverLedDevices(controllerType);
      const list = asObj(res?.info)?.devices;
      if (!Array.isArray(list)) return [];
      return list
        .map((item) => {
          const o = asObj(item);
          if (!o || typeof o.value !== 'string') return null;
          return { name: typeof o.name === 'string' ? o.name : o.value, value: o.value };
        })
        .filter((d): d is DiscoveredDevice => d !== null);
    },
    identifyDevice: () => {
      if (!isMock) {
        const t = hardware.controllerType.toLowerCase();
        const params =
          t === 'wled' || t === 'philipshue'
            ? { host: hardware.host, port: hardware.port }
            : { output: hardware.serialPath };
        rpcRef.current?.identifyLedDevice(hardware.controllerType, params);
      }
      notify(`Test pulse sent to ${hardware.controllerType.toUpperCase()}.`, 'info');
    },
    processing,
    saveProcessing: async (next) => {
      if (isMock) {
        setProcessing(next);
        notify('Picture settings saved (simulated).', 'ok');
        return true;
      }
      const res = await saveConfigSections(buildProcessingSections(next));
      if (res?.success) {
        setProcessing(next);
        notify('Picture settings saved.', 'ok');
        return true;
      }
      notify(res?.error || 'Could not save picture settings.', 'danger');
      return false;
    },
    capture,
    saveCapture: async (next) => {
      if (isMock) {
        setCapture(next);
        setServerInfo((prev) => (prev ? { ...prev, videomodehdr: next.hdrEnabled ? 1 : 0 } : prev));
        notify('Capture settings saved (simulated).', 'ok');
        return true;
      }
      const res = await saveConfigSections(buildCaptureSections(next));
      if (res?.success) {
        setCapture(next);
        if (next.hdrEnabled !== capture.hdrEnabled) rpcRef.current?.setHdrMode(next.hdrEnabled);
        notify('Capture settings saved.', 'ok');
        return true;
      }
      notify(res?.error || 'Could not save capture settings.', 'danger');
      return false;
    },
    saveCaptureAndProcessing: async (nextCap, nextProc) => {
      if (isMock) {
        setCapture(nextCap);
        setProcessing(nextProc);
        setServerInfo((prev) => (prev ? { ...prev, videomodehdr: nextCap.hdrEnabled ? 1 : 0 } : prev));
        notify('Capture & picture settings saved (simulated).', 'ok');
        return true;
      }
      const payload = {
        ...buildCaptureSections(nextCap),
        ...buildProcessingSections(nextProc),
      };
      const res = await saveConfigSections(payload);
      if (res?.success) {
        setCapture(nextCap);
        setProcessing(nextProc);
        if (nextCap.hdrEnabled !== capture.hdrEnabled) rpcRef.current?.setHdrMode(nextCap.hdrEnabled);
        notify('Capture & picture settings saved.', 'ok');
        return true;
      }
      notify(res?.error || 'Could not save capture & picture settings.', 'danger');
      return false;
    },
    createInstance: (name) => {
      const trimmed = name.trim();
      if (trimmed.length < 3) return;
      if (!isMock) rpcRef.current?.createInstance(trimmed);
      else {
        setServerInfo((prev) => {
          if (!prev) return prev;
          const nextId = Math.max(-1, ...prev.instance.map((i) => i.instance)) + 1;
          return { ...prev, instance: [...prev.instance, { instance: nextId, friendly_name: trimmed, running: false }] };
        });
      }
      notify(`Created "${trimmed}".`, 'ok');
    },
    toggleInstanceRunning: (id, start) => {
      if (!isMock) rpcRef.current?.startStopInstance(id, start);
      else {
        setServerInfo((prev) =>
          prev ? { ...prev, instance: prev.instance.map((i) => (i.instance === id ? { ...i, running: start } : i)) } : prev,
        );
      }
      notify(`Zone ${start ? 'started' : 'stopped'}.`, 'ok');
    },
    renameInstance: (id, name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (!isMock) rpcRef.current?.renameInstance(id, trimmed);
      else {
        setServerInfo((prev) =>
          prev ? { ...prev, instance: prev.instance.map((i) => (i.instance === id ? { ...i, friendly_name: trimmed } : i)) } : prev,
        );
      }
      notify(`Renamed to "${trimmed}".`, 'ok');
    },
    deleteInstance: (id) => {
      if (!isMock) rpcRef.current?.deleteInstance(id);
      else {
        setServerInfo((prev) => (prev ? { ...prev, instance: prev.instance.filter((i) => i.instance !== id) } : prev));
      }
      if (activeInstance === id) setActiveInstance(0);
      notify('Zone deleted.', 'info');
    },
    exportBackup: () => {
      const payload =
        !isMock && Object.keys(rawConfigRef.current).length > 0
          ? rawConfigRef.current
          : { exportedAt: new Date().toISOString(), hardware, processing, capture, network };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lumahdr-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      notify('Backup exported.', 'ok');
    },
    importBackup: async (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText) as Record<string, unknown>;
        if (isMock) {
          if (asObj(parsed.hardware)) setHardware(parsed.hardware as LedHardwareConfig);
          if (asObj(parsed.processing)) setProcessing(parsed.processing as ProcessingConfig);
          notify('Backup imported (simulated).', 'ok');
          return true;
        }
        const res = await rpcRef.current?.loadDatabase(parsed);
        if (res?.success) {
          rpcRef.current?.requestConfig();
          notify('Backup restored.', 'ok');
          return true;
        }
        notify(res?.error || 'Could not restore backup.', 'danger');
        return false;
      } catch {
        notify('File is not valid JSON.', 'danger');
        return false;
      }
    },
    network,
    saveNetwork: async (next) => {
      if (isMock) {
        setNetwork(next);
        notify('Network settings saved (simulated).', 'ok');
        return true;
      }
      const payload: Record<string, unknown> = {
        webConfig: { ...(asObj(rawConfigRef.current.webConfig) ?? {}), port: next.webPort },
        jsonServer: { ...(asObj(rawConfigRef.current.jsonServer) ?? {}), port: next.jsonPort },
        flatbufServer: { ...(asObj(rawConfigRef.current.flatbufServer) ?? {}), port: next.flatbufPort },
        protoServer: { ...(asObj(rawConfigRef.current.protoServer) ?? {}), port: next.protoPort },
        network: { ...(asObj(rawConfigRef.current.network) ?? {}), localAdminAuth: next.localAdminAuth },
      };
      const res = await saveConfigSections(payload);
      if (res?.success) {
        setNetwork(next);
        notify('Network settings saved. Restart to apply port changes.', 'ok');
        return true;
      }
      notify(res?.error || 'Could not save network settings.', 'danger');
      return false;
    },
    tokens,
    refreshTokens,
    createToken: async (comment) => {
      const label = comment.trim() || 'API Client';
      if (isMock) {
        const fakeToken = `mock-${Date.now()}`;
        setTokens((prev) => [{ id: `tok-${Date.now()}`, comment: label, lastUse: 'Never used' }, ...prev]);
        notify(`Created key "${label}".`, 'ok');
        return fakeToken;
      }
      const res = await rpcRef.current?.createToken(label);
      if (res?.success) {
        const info = asObj(res.info);
        await refreshTokens();
        notify(`Created key "${label}".`, 'ok');
        return typeof info?.token === 'string' ? info.token : null;
      }
      notify(res?.error || 'Could not create API key.', 'danger');
      return null;
    },
    deleteToken: async (id) => {
      if (isMock) {
        setTokens((prev) => prev.filter((t) => t.id !== id));
        notify('API key revoked.', 'info');
        return;
      }
      const res = await rpcRef.current?.deleteToken(id);
      if (res?.success) {
        setTokens((prev) => prev.filter((t) => t.id !== id));
        notify('API key revoked.', 'info');
      } else {
        notify(res?.error || 'Could not revoke key.', 'danger');
      }
    },
    changePassword: async (currentPw, nextPw) => {
      if (isMock) {
        notify('Password updated (simulated).', 'ok');
        return { ok: true };
      }
      const res = await rpcRef.current?.updatePassword(currentPw, nextPw);
      if (res?.success) {
        notify('Password updated.', 'ok');
        return { ok: true };
      }
      const err = res?.error || 'Could not update password.';
      notify(err, 'danger');
      return { ok: false, error: err };
    },
    sendRawRpc: async (command, subcommand, payloadJson) => {
      const extra = payloadJson.trim() ? (JSON.parse(payloadJson) as Record<string, unknown>) : {};
      if (isMock) return JSON.stringify({ command, subcommand: subcommand || undefined, success: true, simulated: true, echo: extra }, null, 2);
      const res = await rpcRef.current?.sendAsync(command, subcommand, extra);
      return JSON.stringify(res ?? { success: false, error: 'Disconnected' }, null, 2);
    },
    logs,
    logsPaused,
    toggleLogsPaused: () => setLogsPaused((p) => !p),
    setLogsActive,
    clearLogs: () => {
      setLogs([]);
      notify('Logs cleared.', 'info');
    },
    toasts,
    notify,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
