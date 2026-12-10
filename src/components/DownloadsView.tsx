import { HardDriveDownload, MonitorDown } from 'lucide-react';

interface DownloadItem {
  name: string;
  platform: string;
  size: string;
  description: string;
  url: string;
  recommended?: boolean;
}

const DOWNLOADS: DownloadItem[] = [
  {
    name: 'Ovro Anywhere (Windows x64 Installer)',
    platform: 'Windows 10 / 11 (64-bit)',
    size: '4.78 MB',
    description: 'System-wide Bangla keyboard with F12 mode switching (Ovro Phonetic, Direct Bangla, English).',
    url: 'https://github.com/chugc/ovro/releases/download/v1.2.11/Ovro-Anywhere-Setup-1.2.11-Windows-x64.exe',
    recommended: true,
  },
  {
    name: 'Ovro Anywhere (Windows x86 + x64 ZIP)',
    platform: 'Windows 32-bit & 64-bit',
    size: '13.02 MB',
    description: 'Portable ZIP archive with install.ps1 and both 32-bit and 64-bit IME builds.',
    url: 'https://github.com/chugc/ovro/releases/download/v1.2.11/Ovro-Anywhere-1.2.11-Windows-x86-x64.zip',
  },
  {
    name: 'Ovro Desktop Editor (Windows x64)',
    platform: 'Windows 10 / 11 (64-bit)',
    size: '127.14 MB',
    description: 'Standalone desktop Bangla phonetic editor with offline dictionary.',
    url: 'https://github.com/chugc/ovro/releases/download/v1.2.11/Ovro-Setup-1.2.11-Windows-x64.exe',
  },
  {
    name: 'Ovro Desktop Editor (Linux AppImage)',
    platform: 'Linux x86_64',
    size: '132.83 MB',
    description: 'Portable Linux AppImage — make executable and run.',
    url: 'https://github.com/chugc/ovro/releases/download/v1.2.11/Ovro-1.2.11-Linux-x86_64.AppImage',
  },
  {
    name: 'Ovro Desktop Editor (Linux DEB)',
    platform: 'Ubuntu / Debian (amd64)',
    size: '106.64 MB',
    description: 'Debian/Ubuntu package for system-wide desktop installation.',
    url: 'https://github.com/chugc/ovro/releases/download/v1.2.11/Ovro-1.2.11-Linux-amd64.deb',
  },
];

interface DownloadsViewProps {
  isInstalled: boolean;
  onInstallPwa: () => void;
}

export default function DownloadsView({ isInstalled, onInstallPwa }: DownloadsViewProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {!isInstalled && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--primary-softer)',
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '14px' }}>Install Web App (PWA)</div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-soft)' }}>
              Use Ovro offline in your browser with instant launch.
            </div>
          </div>
          <button className="button primary-button" onClick={onInstallPwa} type="button">
            <MonitorDown size={15} /> <span>Install PWA</span>
          </button>
        </div>
      )}

      {DOWNLOADS.map((item) => (
        <div
          key={item.name}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--surface-soft)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>{item.name}</span>
              <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--primary)' }}>
                {item.size}
              </span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-soft)', marginTop: '2px' }}>
              {item.platform} — {item.description}
            </div>
          </div>
          <a
            className="button install-button"
            href={item.url}
            target="_blank"
            rel="noreferrer"
            style={{ flexShrink: 0 }}
          >
            <HardDriveDownload size={15} /> <span>Download</span>
          </a>
        </div>
      ))}
    </div>
  );
}
