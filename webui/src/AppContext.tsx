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
  createMockLuts,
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
  LedHardwareConfig,
  LogEntry,
  LutEntry,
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
  showLoginPreview: boolean;
  setShowLoginPreview: (v: boolean) => void;
  serverInfo: ServerInfo | null;
  sysInfo: SysInfo | null;
  perf: PerformanceCounters;
  activeInstance: number;
  switchInstance: (id: number) => void;
  leds: RgbColor[];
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
  setHdrMode: (enabled: boolean) => void;
  hardware: LedHardwareConfig;
  saveHardware: (next: LedHardwareConfig) => void;
  identifyDevice: () => void;
  processing: ProcessingConfig;
  saveProcessing: (next: ProcessingConfig) => void;
  capture: CaptureConfig;
  saveCapture: (next: CaptureConfig) => void;
  luts: LutEntry[];
  installLut: (id: string) => void;
  runCalibration: () => void;
  createInstance: (name: string) => void;
  toggleInstanceRunning: (id: number, start: boolean) => void;
  renameInstance: (id: number, name: string) => void;
  deleteInstance: (id: number) => void;
  exportBackup: () => void;
  importBackup: (jsonText: string) => boolean;
  network: NetworkConfig;
  saveNetwork: (next: NetworkConfig) => void;
  tokens: TokenEntry[];
  createToken: (comment: string) => void;
  deleteToken: (id: string) => void;
  sendRawRpc: (command: string, subcommand: string, payloadJson: string) => Promise<string>;
  logs: LogEntry[];
  logsPaused: boolean;
  toggleLogsPaused: () => void;
  clearLogs: () => void;
  toasts: ToastMessage[];
  notify: (text: string, kind?: 'ok' | 'danger' | 'info') => void;
  dismissToast: (id: number) => void;
  previewDrawerOpen: boolean;
  setPreviewDrawerOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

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
  const [showLoginPreview, setShowLoginPreview] = useState(false);
  const [previewDrawerOpen, setPreviewDrawerOpen] = useState(false);
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(() => (isMock ? createMockServerInfo() : null));
  const [sysInfo, setSysInfo] = useState<SysInfo | null>(() => (isMock ? createMockSysInfo() : null));
  const [perf, setPerf] = useState<PerformanceCounters>(() => (isMock ? createMockPerf() : {}));
  const [activeInstance, setActiveInstance] = useState(0);
  const [streamPaused, setStreamPaused] = useState(false);
  const [controlMode, setControlMode] = useState<ControlMode>('auto');
  const [activeColor, setActiveColor] = useState<RgbColor>({ r: 58, g: 130, b: 246 });
  const [activeEffect, setActiveEffect] = useState('Warm Sunset');
  const [leds, setLeds] = useState<RgbColor[]>(() => (isMock ? generateMockLedFrame(126, 0) : []));
  const [hardware, setHardware] = useState<LedHardwareConfig>(createMockHardwareConfig);
  const [processing, setProcessing] = useState<ProcessingConfig>(createMockProcessingConfig);
  const [capture, setCapture] = useState<CaptureConfig>(createMockCaptureConfig);
  const [luts, setLuts] = useState<LutEntry[]>(() => (isMock ? createMockLuts() : []));
  const [network, setNetwork] = useState<NetworkConfig>(createMockNetworkConfig);
  const [tokens, setTokens] = useState<TokenEntry[]>(() => (isMock ? createMockTokens() : []));
  const [logs, setLogs] = useState<LogEntry[]>(() => (isMock ? createMockLogs() : []));
  const [logsPaused, setLogsPaused] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const rpcRef = useRef<HyperHdrRpcClient | null>(null);
  const toastIdRef = useRef(1);
  const logIdRef = useRef(100);
  const phaseRef = useRef(0);
  const streamPausedRef = useRef(streamPaused);
  const logsPausedRef = useRef(logsPaused);
  const usedStoredTokenRef = useRef(false);

  useEffect(() => {
    streamPausedRef.current = streamPaused;
  }, [streamPaused]);

  useEffect(() => {
    logsPausedRef.current = logsPaused;
  }, [logsPaused]);

  const notify = useCallback((text: string, kind: 'ok' | 'danger' | 'info' = 'ok') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3800);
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

    const bootstrapSession = () => {
      if (perfTimer !== null) window.clearInterval(perfTimer);
      client.send('sysinfo');
      client.requestServerInfoWithSubs();
      client.requestPerformance(true);
      client.startLedStream();
      perfTimer = window.setInterval(() => {
        client.requestPerformance(true);
      }, 2500);
    };

    const unsubStatus = client.onStatus((status, attempt) => {
      setConnectionStatus(status);
      setReconnectAttempt(attempt);
      if (status !== 'connected' && perfTimer !== null) {
        window.clearInterval(perfTimer);
        perfTimer = null;
      }
    });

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
          if (typeof token === 'string' && token.length > 0) {
            saveToken(token);
          }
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
      if (msg.command === 'serverinfo' && msg.info) setServerInfo(msg.info as unknown as ServerInfo);
      if (msg.command === 'components-update' && msg.info) {
        const upd = msg.info as { name?: string; enabled?: boolean };
        if (typeof upd.name === 'string' && typeof upd.enabled === 'boolean') {
          setServerInfo((prev) =>
            prev
              ? {
                  ...prev,
                  components: prev.components.map((c) => (c.name === upd.name ? { ...c, enabled: upd.enabled! } : c)),
                }
              : prev,
          );
        }
      }
      if (msg.command === 'priorities-update' && msg.info) {
        const upd = msg.info as { priorities?: ServerInfo['priorities']; priorities_autoselect?: boolean };
        setServerInfo((prev) =>
          prev
            ? {
                ...prev,
                priorities: Array.isArray(upd.priorities) ? upd.priorities : prev.priorities,
                priorities_autoselect:
                  typeof upd.priorities_autoselect === 'boolean'
                    ? upd.priorities_autoselect
                    : prev.priorities_autoselect,
              }
            : prev,
        );
      }
      if (msg.command === 'instance-update' && Array.isArray(msg.info)) {
        setServerInfo((prev) => (prev ? { ...prev, instance: msg.info as unknown as ServerInfo['instance'] } : prev));
      }
      if (msg.command === 'videomodehdr-update' && msg.info && typeof msg.info.HDR === 'number') {
        const hdrVal = msg.info.HDR;
        setServerInfo((prev) => (prev ? { ...prev, videomodehdr: hdrVal } : prev));
      }
      if (msg.command === 'videomode-update' && msg.info && typeof msg.info.videomode === 'string') {
        const vm = msg.info.videomode;
        setServerInfo((prev) => (prev ? { ...prev, videomode: vm } : prev));
      }
      if (msg.command === 'ledcolors-ledstream-update' && msg.info && Array.isArray(msg.info.leds) && !streamPausedRef.current) {
        const flat = msg.info.leds as number[];
        const parsed: RgbColor[] = [];
        for (let i = 0; i + 2 < flat.length; i += 3) parsed.push({ r: flat[i], g: flat[i + 1], b: flat[i + 2] });
        if (parsed.length > 0) setLeds(parsed);
      }
      if (msg.command === 'logging-update' && msg.info && Array.isArray(msg.info.messages) && !logsPausedRef.current) {
        const incoming = (msg.info.messages as Array<Record<string, string>>).map((m) => ({
          id: logIdRef.current++,
          timestamp: m.timestamp ?? new Date().toLocaleTimeString(),
          level: (m.level_string?.toUpperCase() as LogEntry['level']) || 'INFO',
          logger: m.logger_name ?? 'CORE',
          message: m.message ?? '',
        }));
        setLogs((prev) => [...prev, ...incoming].slice(-300));
      }
      if (msg.command === 'performance-counters' && msg.info) {
        const r = msg.info as Record<string, unknown>;
        setPerf((prev) => ({
          ...prev,
          cpuUsage: typeof r.cpu === 'number' ? r.cpu : prev.cpuUsage,
          ramUsageMB: typeof r.ram === 'number' ? r.ram : prev.ramUsageMB,
          temperatureC: typeof r.temperature === 'number' ? r.temperature : prev.temperatureC,
        }));
      }
    });
    client.connect();
    return () => {
      if (perfTimer !== null) window.clearInterval(perfTimer);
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
      phaseRef.current += 0.14;
      setLeds(generateMockLedFrame(Math.max(12, total), phaseRef.current, controlMode === 'color' ? activeColor : null));
    }, 350);
    return () => window.clearInterval(timer);
  }, [isMock, streamPaused, controlMode, activeColor, hardware.layout, dataMode]);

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
        notify('Reconnected to simulated backend.', 'ok');
      } else rpcRef.current?.retryNow();
    },
    authRequired,
    submitLogin: (password) => {
      if (isMock) {
        setAuthRequired(false);
        setShowLoginPreview(false);
        notify('Signed in (simulated mode).', 'ok');
      } else rpcRef.current?.login(password);
    },
    lockSession: () => {
      if (isMock) {
        setShowLoginPreview(true);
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
    showLoginPreview,
    setShowLoginPreview,
    serverInfo,
    sysInfo,
    perf,
    activeInstance,
    switchInstance: (id) => {
      setActiveInstance(id);
      if (!isMock) rpcRef.current?.switchInstance(id);
      const found = serverInfo?.instance.find((i) => i.instance === id);
      notify(`Switched to instance: ${found?.friendly_name ?? id}.`, 'info');
    },
    leds,
    streamPaused,
    toggleStreamPaused: () => setStreamPaused((p) => !p),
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
      notify(`Applied color RGB(${color.r}, ${color.g}, ${color.b}).`, 'ok');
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
      notify(`Started effect: ${name}.`, 'ok');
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
      notify('Returned to automatic source selection.', 'ok');
    },
    setSourcePriority: (priority) => {
      if (!isMock) rpcRef.current?.setSource(priority);
      else setServerInfo((prev) => (prev ? { ...prev, priorities_autoselect: false, priorities: prev.priorities.map((p) => ({ ...p, visible: p.priority === priority })) } : prev));
      notify(`Pinned input priority ${priority}.`, 'info');
    },
    setComponentState: (name, enabled) => {
      if (!isMock) rpcRef.current?.setComponentState(name, enabled);
      setServerInfo((prev) => (prev ? { ...prev, components: prev.components.map((c) => (c.name === name ? { ...c, enabled } : c)) } : prev));
      if (name === 'ALL') setControlMode(enabled ? 'auto' : 'paused');
      notify(`${name} turned ${enabled ? 'ON' : 'OFF'}.`, 'ok');
    },
    setHdrMode: (enabled) => {
      if (!isMock) rpcRef.current?.setHdrMode(enabled);
      setServerInfo((prev) => (prev ? { ...prev, videomodehdr: enabled ? 1 : 0 } : prev));
      setCapture((prev) => ({ ...prev, hdrEnabled: enabled }));
      notify(`HDR tone mapping ${enabled ? 'enabled' : 'disabled'}.`, 'ok');
    },
    hardware,
    saveHardware: (next) => {
      setHardware(next);
      if (!isMock) rpcRef.current?.send('config', 'setconfig', { config: { device: { type: next.controllerType, colorOrder: next.rgbOrder } } });
      notify('LED hardware and layout saved.', 'ok');
    },
    identifyDevice: () => {
      if (!isMock) rpcRef.current?.identifyLedDevice(hardware.controllerType, { host: hardware.host, port: hardware.port });
      notify(`Sent identify pulse to ${hardware.controllerType.toUpperCase()} controller.`, 'info');
    },
    processing,
    saveProcessing: (next) => {
      setProcessing(next);
      if (!isMock) rpcRef.current?.send('adjustment', '', { adjustment: { gammaRed: next.gammaRed, gammaGreen: next.gammaGreen, gammaBlue: next.gammaBlue, luminanceGain: next.luminanceGain } });
      notify('Image processing settings saved.', 'ok');
    },
    capture,
    saveCapture: (next) => {
      setCapture(next);
      setServerInfo((prev) => (prev ? { ...prev, videomode: next.videoMode, videomodehdr: next.hdrEnabled ? 1 : 0 } : prev));
      if (!isMock) rpcRef.current?.send('videomode', '', { videoMode: next.videoMode });
      notify('Global video capture configuration saved.', 'ok');
    },
    luts,
    installLut: (id) => {
      setLuts((prev) => prev.map((l) => (l.id === id ? { ...l, installed: true } : l)));
      notify('LUT installed for HDR tone mapping.', 'ok');
    },
    runCalibration: () => {
      if (!isMock) rpcRef.current?.send('lut-calibration', 'start', { debug: false, lch_correction: false });
      notify('Started LUT calibration check.', 'info');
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
      notify(`Created instance "${trimmed}".`, 'ok');
    },
    toggleInstanceRunning: (id, start) => {
      if (!isMock) rpcRef.current?.startStopInstance(id, start);
      else setServerInfo((prev) => (prev ? { ...prev, instance: prev.instance.map((i) => (i.instance === id ? { ...i, running: start } : i)) } : prev));
      notify(`Instance ${start ? 'started' : 'stopped'}.`, 'ok');
    },
    renameInstance: (id, name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (!isMock) rpcRef.current?.renameInstance(id, trimmed);
      else setServerInfo((prev) => (prev ? { ...prev, instance: prev.instance.map((i) => (i.instance === id ? { ...i, friendly_name: trimmed } : i)) } : prev));
      notify(`Renamed instance to "${trimmed}".`, 'ok');
    },
    deleteInstance: (id) => {
      if (!isMock) rpcRef.current?.deleteInstance(id);
      else setServerInfo((prev) => (prev ? { ...prev, instance: prev.instance.filter((i) => i.instance !== id) } : prev));
      if (activeInstance === id) setActiveInstance(0);
      notify('Instance deleted.', 'info');
    },
    exportBackup: () => {
      const payload = { exportedAt: new Date().toISOString(), source: isMock ? 'lumahdr-simulated' : 'lumahdr', hardware, processing, capture, network };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lumahdr-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      notify('Backup JSON exported.', 'ok');
    },
    importBackup: (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText) as Record<string, unknown>;
        if (parsed.hardware && typeof parsed.hardware === 'object') setHardware(parsed.hardware as LedHardwareConfig);
        if (parsed.processing && typeof parsed.processing === 'object') setProcessing(parsed.processing as ProcessingConfig);
        notify('Configuration backup imported.', 'ok');
        return true;
      } catch {
        notify('Import failed: file is not valid JSON configuration.', 'danger');
        return false;
      }
    },
    network,
    saveNetwork: (next) => {
      setNetwork(next);
      notify('Network service settings saved.', 'ok');
    },
    tokens,
    createToken: (comment) => {
      const label = comment.trim() || 'API Client';
      if (!isMock) rpcRef.current?.send('authorize', 'createToken', { comment: label });
      setTokens((prev) => [{ id: `tok-${Date.now()}`, comment: label, lastUse: 'Never used' }, ...prev]);
      notify(`Created API token for "${label}".`, 'ok');
    },
    deleteToken: (id) => {
      if (!isMock) rpcRef.current?.send('authorize', 'deleteToken', { id });
      setTokens((prev) => prev.filter((t) => t.id !== id));
      notify('API token revoked.', 'info');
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
    clearLogs: () => {
      setLogs([]);
      notify('Log buffer cleared.', 'info');
    },
    toasts,
    notify,
    dismissToast,
    previewDrawerOpen,
    setPreviewDrawerOpen,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
