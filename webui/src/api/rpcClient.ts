import type { ConnectionStatus, RpcResponse } from './types';

type EventHandler = (msg: RpcResponse) => void;
type StatusHandler = (status: ConnectionStatus, attempt: number) => void;

const WS_DEFAULT_SUBSCRIPTIONS = [
  'components-update',
  'sessions-update',
  'priorities-update',
  'imageToLedMapping-update',
  'adjustment-update',
  'videomode-update',
  'videomodehdr-update',
  'settings-update',
  'instance-update',
  'grabberstate-update',
  'benchmark-update',
];

export class HyperHdrRpcClient {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private attempt = 0;
  private reconnectTimer: number | null = null;
  private disposed = false;
  private nextTan = 100;
  private pending = new Map<number, (res: RpcResponse) => void>();
  private eventHandlers = new Set<EventHandler>();
  private statusHandlers = new Set<StatusHandler>();
  private url: string;

  constructor(url?: string) {
    if (url) {
      this.url = url;
    } else if (import.meta.env.DEV) {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      this.url = `${proto}//${window.location.host}/ws`;
    } else {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      this.url = `${proto}//${window.location.host}`;
    }
  }

  onMessage(handler: EventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  onStatus(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    handler(this.status, this.attempt);
    return () => this.statusHandlers.delete(handler);
  }

  private setStatus(next: ConnectionStatus): void {
    this.status = next;
    this.statusHandlers.forEach((fn) => fn(next, this.attempt));
  }

  connect(): void {
    if (this.disposed) return;
    this.clearTimer();
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus(this.attempt > 0 ? 'reconnecting' : 'connecting');

    try {
      this.ws = new WebSocket(this.url);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.attempt = 0;
      this.setStatus('connected');
      this.send('authorize', 'adminRequired');
    };

    this.ws.onmessage = (evt) => {
      if (typeof evt.data !== 'string') return;
      try {
        const parsed = JSON.parse(evt.data) as RpcResponse;
        if (parsed.tan && this.pending.has(parsed.tan)) {
          const resolver = this.pending.get(parsed.tan);
          this.pending.delete(parsed.tan);
          resolver?.(parsed);
        }
        this.eventHandlers.forEach((fn) => fn(parsed));
      } catch {
        // Ignore non-JSON frames safely.
      }
    };

    this.ws.onclose = () => {
      this.ws = null;
      this.pending.forEach((resolve) => resolve({ success: false, error: 'Connection closed' }));
      this.pending.clear();
      if (!this.disposed) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      // onclose handles retry transition.
    };
  }

  retryNow(): void {
    this.clearTimer();
    this.attempt = 1;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connect();
  }

  disconnect(): void {
    this.disposed = true;
    this.clearTimer();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  private clearTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(): void {
    this.attempt += 1;
    this.setStatus('reconnecting');
    const delayMs = Math.min(1000 * Math.pow(1.6, Math.min(this.attempt, 6)), 12000);
    this.reconnectTimer = window.setTimeout(() => this.connect(), delayMs);
  }

  send(command: string, subcommand = '', extra: Record<string, unknown> = {}, tan?: number): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    const payload: Record<string, unknown> = { command, ...extra };
    if (subcommand) payload.subcommand = subcommand;
    if (tan !== undefined) payload.tan = tan;
    this.ws.send(JSON.stringify(payload));
    return true;
  }

  sendAsync(command: string, subcommand = '', extra: Record<string, unknown> = {}): Promise<RpcResponse> {
    const tan = this.nextTan++;
    return new Promise((resolve) => {
      const ok = this.send(command, subcommand, extra, tan);
      if (!ok) {
        resolve({ success: false, error: 'WebSocket not connected' });
        return;
      }
      const timeout = window.setTimeout(() => {
        if (this.pending.has(tan)) {
          this.pending.delete(tan);
          resolve({ success: false, error: 'Request timed out' });
        }
      }, 10000);
      this.pending.set(tan, (res) => {
        window.clearTimeout(timeout);
        resolve(res);
      });
    });
  }

  checkNewPasswordRequired(): boolean {
    return this.send('authorize', 'newPasswordRequired');
  }

  login(password: string): boolean {
    return this.send('authorize', 'login', { password });
  }

  loginWithToken(token: string): boolean {
    return this.send('authorize', 'login', { token });
  }

  requestServerInfoWithSubs(): boolean {
    return this.send('serverinfo', '', { subscribe: WS_DEFAULT_SUBSCRIPTIONS });
  }

  subscribePerformance(): boolean {
    return this.send('serverinfo', '', { subscribe: ['performance-update'] });
  }

  requestConfig(): boolean {
    return this.send('config', 'getconfig');
  }

  getConfigAsync(): Promise<RpcResponse> {
    return this.sendAsync('config', 'getconfig');
  }

  setConfig(config: Record<string, unknown>): Promise<RpcResponse> {
    return this.sendAsync('config', 'setconfig', { config });
  }

  loadDatabase(config: Record<string, unknown>): Promise<RpcResponse> {
    return this.sendAsync('load-db', '', { config });
  }

  logout(): boolean {
    return this.send('authorize', 'logout');
  }

  getTokenList(): Promise<RpcResponse> {
    return this.sendAsync('authorize', 'getTokenList');
  }

  createToken(comment: string): Promise<RpcResponse> {
    return this.sendAsync('authorize', 'createToken', { comment });
  }

  deleteToken(id: string): Promise<RpcResponse> {
    return this.sendAsync('authorize', 'deleteToken', { id });
  }

  updatePassword(password: string, newPassword: string): Promise<RpcResponse> {
    return this.sendAsync('authorize', 'newPassword', { password, newPassword });
  }

  setComponentState(component: string, state: boolean): boolean {
    return this.send('componentstate', '', { componentstate: { component, state } });
  }

  setAdjustment(adjustment: Record<string, unknown>): boolean {
    return this.send('adjustment', '', { adjustment });
  }

  setColor(r: number, g: number, b: number, duration = 0, priority = 50): boolean {
    return this.send('color', '', {
      color: [r, g, b],
      priority,
      duration: duration > 0 ? duration * 1000 : -1,
      origin: 'LumaHDR Web',
    });
  }

  playEffect(name: string, duration = 0, priority = 50): boolean {
    return this.send('effect', '', {
      effect: { name },
      priority,
      duration: duration > 0 ? duration * 1000 : -1,
      origin: 'LumaHDR Web',
    });
  }

  clearPriority(priority = 50): boolean {
    return this.send('clear', '', { priority });
  }

  clearAll(): boolean {
    return this.send('clearall');
  }

  setAutoSource(): boolean {
    return this.send('sourceselect', '', { auto: true });
  }

  setSource(priority: number): boolean {
    return this.send('sourceselect', '', { priority });
  }

  setHdrMode(enabled: boolean): boolean {
    return this.send('videomodehdr', '', { HDR: enabled ? 1 : 0 });
  }

  switchInstance(instance: number): boolean {
    return this.send('instance', 'switchTo', { instance });
  }

  startStopInstance(instance: number, start: boolean): boolean {
    return this.send('instance', start ? 'startInstance' : 'stopInstance', { instance });
  }

  createInstance(name: string): boolean {
    return this.send('instance', 'createInstance', { name });
  }

  renameInstance(instance: number, name: string): boolean {
    return this.send('instance', 'saveName', { instance, name });
  }

  deleteInstance(instance: number): boolean {
    return this.send('instance', 'deleteInstance', { instance });
  }

  startLedStream(interval = 150): boolean {
    return this.send('ledcolors', 'ledstream-start', { interval });
  }

  stopLedStream(): boolean {
    return this.send('ledcolors', 'ledstream-stop');
  }

  startLogging(): boolean {
    return this.send('logging', 'start');
  }

  stopLogging(): boolean {
    return this.send('logging', 'stop');
  }

  discoverLedDevices(ledDeviceType: string): Promise<RpcResponse> {
    return this.sendAsync('leddevice', 'discover', { ledDeviceType });
  }

  identifyLedDevice(ledDeviceType: string, params: Record<string, unknown> = {}): boolean {
    return this.send('leddevice', 'identify', { ledDeviceType, params });
  }

  requestPerformance(allCounters = true): boolean {
    return this.send('performance-counters', allCounters ? 'all' : 'resources');
  }
}
