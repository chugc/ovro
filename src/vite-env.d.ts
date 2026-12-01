/// <reference types="vite/client" />

interface OvroDesktopBridge {
  isDesktop: true;
  platform: 'win32' | 'linux' | 'darwin' | string;
  readAsset: (url: string) => Promise<Uint8Array>;
  saveText: (text: string, title: string) => Promise<{ canceled: boolean; path?: string }>;
  onAction: (callback: (action: string) => void) => () => void;
}

interface Window {
  ovroDesktop?: OvroDesktopBridge;
}
