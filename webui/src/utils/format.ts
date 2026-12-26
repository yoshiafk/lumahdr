const COMPONENT_LABELS: Record<string, string> = {
  ALL: 'All Lights',
  LEDDEVICE: 'LED Strip',
  VIDEOGRABBER: 'HDMI Capture',
  SYSTEMGRABBER: 'Screen Capture',
  SMOOTHING: 'Smoothing',
  BLACKBORDER: 'Black Bars',
  FORWARDER: 'Forwarder',
};

export function formatComponentName(name: string): string {
  return COMPONENT_LABELS[name] ?? name;
}

export function formatSignalSummary(videoMode: string | undefined, totalLeds: number): string {
  if (!videoMode) return `${totalLeds} LEDs`;
  const clean = videoMode
    .replace('1920x1080', '1080p')
    .replace('1280x720', '720p')
    .replace('3840x2160', '4K')
    .replace('@', ' · ')
    .replace(/\s+(NV12|MJPEG|YUYV|RGB|BGR)$/i, '');
  return `${clean} Hz · ${totalLeds} LEDs`;
}
