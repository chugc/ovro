import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Sparkles, WandSparkles } from 'lucide-react';
import { TEXT_STYLES } from '../lib/textStyles';
import { encodeAnimatedGif } from '../lib/gifEncoder';

interface StudioViewProps {
  initialText: string;
}

type StickerTheme = {
  id: string;
  name: string;
  bg1: string;
  bg2: string;
  text: string;
  accent: string;
};

const STICKER_THEMES: StickerTheme[] = [
  { id: 'violet', name: 'Violet', bg1: '#6c5ce7', bg2: '#a29bfe', text: '#ffffff', accent: '#ffeaa7' },
  { id: 'sunset', name: 'Sunset', bg1: '#ff6b6b', bg2: '#feca57', text: '#ffffff', accent: '#ffffff' },
  { id: 'emerald', name: 'Emerald', bg1: '#00b894', bg2: '#00cec9', text: '#ffffff', accent: '#dff9fb' },
  { id: 'midnight', name: 'Midnight', bg1: '#1e272e', bg2: '#485460', text: '#ffffff', accent: '#00d2d3' },
  { id: 'rose', name: 'Rose', bg1: '#e84393', bg2: '#fd79a8', text: '#ffffff', accent: '#fff0f6' },
];

type AnimationType = 'pulse' | 'bounce' | 'rainbow' | 'glow';

function drawStickerFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  theme: StickerTheme,
  anim: AnimationType,
  t: number, // 0..1
) {
  ctx.clearRect(0, 0, width, height);

  // Background rounded card
  const pad = 16;
  const r = 28;
  const grad = ctx.createLinearGradient(0, 0, width, height);
  if (anim === 'rainbow') {
    const hue = Math.round(t * 360);
    grad.addColorStop(0, `hsl(${hue}, 82%, 55%)`);
    grad.addColorStop(1, `hsl(${(hue + 60) % 360}, 82%, 48%)`);
  } else {
    grad.addColorStop(0, theme.bg1);
    grad.addColorStop(1, theme.bg2);
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, r);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();
  ctx.restore();

  // Animation transforms
  const angle = t * Math.PI * 2;
  let scale = 1;
  let offsetY = 0;
  let shadowBlur = 0;

  if (anim === 'pulse') {
    scale = 1 + 0.08 * Math.sin(angle);
  } else if (anim === 'bounce') {
    offsetY = -10 * Math.abs(Math.sin(angle));
  } else if (anim === 'glow') {
    shadowBlur = 12 + 14 * Math.abs(Math.sin(angle));
  }

  ctx.save();
  ctx.translate(width / 2, height / 2 + offsetY);
  ctx.scale(scale, scale);

  const display = text.trim() || 'ওভ্রো';
  const fontSize = display.length > 16 ? 26 : display.length > 10 ? 32 : 40;
  ctx.font = `700 ${fontSize}px "Noto Sans Bengali", "Manrope", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.text;
  if (shadowBlur > 0) {
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = shadowBlur;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
  }
  ctx.fillText(display, 0, 0, width - 64);
  ctx.restore();
}

export default function StudioView({ initialText }: StudioViewProps) {
  const [tab, setTab] = useState<'styles' | 'sticker'>('styles');
  const [text, setText] = useState(initialText.trim() || 'asdf');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [theme, setTheme] = useState<StickerTheme>(STICKER_THEMES[0]);
  const [anim, setAnim] = useState<AnimationType>('pulse');
  const [exportingGif, setExportingGif] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (tab !== 'sticker') return;
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = ((now - start) % 1400) / 1400;
          drawStickerFrame(ctx, canvas.width, canvas.height, text, theme, anim, t);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [tab, text, theme, anim]);

  const handleCopy = async (id: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'ovro-sticker.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleDownloadGif = () => {
    setExportingGif(true);
    setTimeout(() => {
      try {
        const width = 360;
        const height = 200;
        const offscreen = document.createElement('canvas');
        offscreen.width = width;
        offscreen.height = height;
        const ctx = offscreen.getContext('2d');
        if (!ctx) return;

        const frames: ImageData[] = [];
        const totalFrames = 16;
        for (let i = 0; i < totalFrames; i++) {
          drawStickerFrame(ctx, width, height, text, theme, anim, i / totalFrames);
          frames.push(ctx.getImageData(0, 0, width, height));
        }

        const blob = encodeAnimatedGif(frames, width, height, 8);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = 'ovro-sticker.gif';
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } finally {
        setExportingGif(false);
      }
    }, 20);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          className={`button ${tab === 'styles' ? 'primary-button' : 'install-button'}`}
          onClick={() => setTab('styles')}
        >
          <Sparkles size={15} /> <span>Fancy Text Styles</span>
        </button>
        <button
          type="button"
          className={`button ${tab === 'sticker' ? 'primary-button' : 'install-button'}`}
          onClick={() => setTab('sticker')}
        >
          <WandSparkles size={15} /> <span>Sticker &amp; GIF Maker</span>
        </button>
      </div>

      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type text to style or turn into a sticker..."
        style={{
          width: '100%',
          padding: '10px 12px',
          borderRadius: '10px',
          border: '1px solid var(--border)',
          background: 'var(--surface-soft)',
          color: 'var(--text)',
          fontSize: '15px',
        }}
      />

      {tab === 'styles' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '360px', overflowY: 'auto' }}>
          {TEXT_STYLES.map((style) => {
            const transformed = style.transform(text || 'asdf');
            const isCopied = copiedId === style.id;
            return (
              <div
                key={style.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-soft)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-soft)' }}>{style.name}</div>
                  <div style={{ fontSize: '16px', wordBreak: 'break-word' }}>{transformed}</div>
                </div>
                <button
                  type="button"
                  className="button install-button"
                  onClick={() => handleCopy(style.id, transformed)}
                  style={{ flexShrink: 0 }}
                >
                  {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
          <canvas
            ref={canvasRef}
            width={360}
            height={200}
            style={{
              width: '100%',
              maxWidth: '360px',
              borderRadius: '14px',
              background: 'transparent',
            }}
          />

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {STICKER_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`button ${theme.id === t.id ? 'primary-button' : 'install-button'}`}
                onClick={() => setTheme(t)}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {(['pulse', 'bounce', 'rainbow', 'glow'] as AnimationType[]).map((a) => (
              <button
                key={a}
                type="button"
                className={`button ${anim === a ? 'primary-button' : 'install-button'}`}
                onClick={() => setAnim(a)}
              >
                {a.charAt(0).toUpperCase() + a.slice(1)}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="button install-button" onClick={handleDownloadPng}>
              <Download size={15} /> <span>Download PNG Sticker</span>
            </button>
            <button
              type="button"
              className="button primary-button"
              onClick={handleDownloadGif}
              disabled={exportingGif}
            >
              <Download size={15} /> <span>{exportingGif ? 'Creating GIF...' : 'Download Animated GIF'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
