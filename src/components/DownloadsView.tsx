import { HardDriveDownload, MonitorDown } from 'lucide-react';

interface DownloadItem {
  name: string;
  platform: string;
  size: string;
  description: string;
  url: string;
  recommended?: boolean;
}

const LATEST = 'https://github.com/chugc/ovro/releases/latest/download';

const DOWNLOADS: DownloadItem[] = [
  {
    name: 'Ovro Desktop (Windows x64)',
    platform: 'Windows 10 / 11 (64-bit)',
    size: 'Installer',
    description: 'The Ovro writing app for notes, practice, dictionary, and offline Bangla typing.',
    url: `${LATEST}/Ovro-Setup-Windows-x64.exe`,
  },
  {
    name: 'Ovro Anywhere (Windows x64 Installer)',
    platform: 'Windows 10 / 11 (64-bit)',
    size: 'Compact',
    description: 'System-wide Bangla keyboard for compatible focused apps; F12 switches Ovro Phonetic, Direct Bangla, and English.',
    url: `${LATEST}/Ovro-Anywhere-Setup-Windows-x64.exe`,
    recommended: true,
  },
  {
    name: 'Ovro Anywhere (Windows ZIP)',
    platform: 'Windows 32-bit & 64-bit',
    size: 'Full package',
    description: 'ZIP with install scripts, both IME architectures, source data, and license notices.',
    url: `${LATEST}/Ovro-Anywhere-Windows-x86-x64.zip`,
  },
  {
    name: 'Ovro Desktop (Linux AppImage)',
    platform: 'Linux x64',
    size: 'AppImage',
    description: 'The Ovro writing app; download, make executable, and run.',
    url: `${LATEST}/Ovro-Linux-x64.AppImage`,
  },
  {
    name: 'Ovro Desktop (Linux DEB)',
    platform: 'Ubuntu / Debian / Mint (amd64)',
    size: 'Package',
    description: 'Install the Ovro writing app from your package manager.',
    url: `${LATEST}/Ovro-Linux-amd64.deb`,
  },
  {
    name: 'Ovro Anywhere (Linux IBus DEB)',
    platform: 'Ubuntu / Debian / Mint (amd64)',
    size: 'System keyboard',
    description: 'Native IBus input method for compatible apps. Select Ovro in your desktop input-source settings.',
    url: `${LATEST}/Ovro-IBus-Linux-amd64.deb`,
  },
  {
    name: 'Ovro Anywhere (Linux IBus archive)',
    platform: 'Fedora / Arch / other Linux x64',
    size: 'Portable',
    description: 'IBus engine plus compact runtime data and installation notes.',
    url: `${LATEST}/Ovro-IBus-Linux-x64.tar.gz`,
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
