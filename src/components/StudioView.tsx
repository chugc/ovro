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
  { id: 'ocean', name: 'Ocean', bg1: '#0984e3', bg2: '#74b9ff', text: '#ffffff', accent: '#dfe6e9' },
  { id: 'gold', name: 'Gold', bg1: '#f39c12', bg2: '#f1c40f', text: '#1e272e', accent: '#ffffff' },
  { id: 'cyber', name: 'Cyber', bg1: '#0f0c29', bg2: '#302b63', text: '#00ffcc', accent: '#ff007f' },
];

type StickerShape =
  | 'none'
  | 'outline'
  | 'neon-text'
  | 'card'
  | 'pill'
  | 'bubble'
  | 'neon'
  | 'stamp'
  | 'sparkle'
  | 'calendar'
  | 'heart'
  | 'cloud'
  | 'ribbon'
  | 'shield'
  | 'star';
type AnimationType = 'pulse' | 'bounce' | 'rainbow' | 'glow' | 'wave' | 'zoom';

const STICKER_SHAPES: { id: StickerShape; name: string }[] = [
  { id: 'none', name: 'No Box' },
  { id: 'outline', name: 'Outline' },
  { id: 'neon-text', name: 'Neon Text' },
  { id: 'card', name: 'Card' },
  { id: 'pill', name: 'Pill' },
  { id: 'bubble', name: 'Bubble' },
  { id: 'calendar', name: 'Calendar' },
  { id: 'heart', name: 'Heart' },
  { id: 'cloud', name: 'Cloud' },
  { id: 'ribbon', name: 'Ribbon' },
  { id: 'shield', name: 'Shield' },
  { id: 'star', name: 'Star' },
  { id: 'neon', name: 'Neon Box' },
  { id: 'stamp', name: 'Stamp' },
  { id: 'sparkle', name: 'Sparkle' },
];

const ANIMATIONS: { id: AnimationType; name: string }[] = [
  { id: 'pulse', name: 'Pulse' },
  { id: 'bounce', name: 'Bounce' },
  { id: 'rainbow', name: 'Rainbow' },
  { id: 'glow', name: 'Glow' },
  { id: 'wave', name: 'Wave' },
  { id: 'zoom', name: 'Zoom' },
];

function drawStickerFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  theme: StickerTheme,
  shape: StickerShape,
  anim: AnimationType,
  t: number, // 0..1
) {
  ctx.clearRect(0, 0, width, height);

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
  if (shape === 'card') {
    ctx.beginPath();
    ctx.roundRect(16, 16, width - 32, height - 32, 28);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.stroke();
  } else if (shape === 'pill') {
    ctx.beginPath();
    ctx.roundRect(14, 28, width - 28, height - 56, 72);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
  } else if (shape === 'bubble') {
    ctx.beginPath();
    ctx.roundRect(16, 14, width - 32, height - 48, 28);
    ctx.fillStyle = grad;
    ctx.fill();
    // Speech bubble tail
    ctx.beginPath();
    ctx.moveTo(74, height - 34);
    ctx.lineTo(54, height - 10);
    ctx.lineTo(106, height - 34);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  } else if (shape === 'neon') {
    ctx.beginPath();
    ctx.roundRect(18, 18, width - 36, height - 36, 22);
    ctx.fillStyle = '#0d0f1a';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = theme.accent;
    ctx.stroke();
  } else if (shape === 'stamp') {
    ctx.beginPath();
    ctx.roundRect(16, 16, width - 32, height - 32, 18);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.setLineDash([10, 7]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.strokeRect(26, 26, width - 52, height - 52);
  } else if (shape === 'sparkle') {
    ctx.beginPath();
    ctx.roundRect(16, 16, width - 32, height - 32, 32);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = theme.accent;
    ctx.fillText('✦', 34, 48);
    ctx.fillText('✦', width - 54, height - 30);
    ctx.fillText('✨', width - 58, 48);
    ctx.fillText('✨', 32, height - 30);
  } else if (shape === 'calendar') {
    // White calendar body + colored top bar + two binder rings
    ctx.beginPath();
    ctx.roundRect(24, 24, width - 48, height - 38, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.bg1;
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(24, 24, width - 48, 42, [22, 22, 0, 0]);
    ctx.fillStyle = grad;
    ctx.fill();

    // Binder rings
    for (const rx of [width * 0.32, width * 0.68]) {
      ctx.beginPath();
      ctx.roundRect(rx - 7, 10, 14, 26, 7);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.bg1;
      ctx.stroke();
    }
  } else if (shape === 'heart') {
    const cx = width / 2;
    const cy = height / 2 + 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 62);
    ctx.bezierCurveTo(cx - 130, cy - 10, cx - 95, cy - 95, cx, cy - 35);
    ctx.bezierCurveTo(cx + 95, cy - 95, cx + 130, cy - 10, cx, cy + 62);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.stroke();
  } else if (shape === 'cloud') {
    ctx.beginPath();
    ctx.arc(105, 110, 44, 0, Math.PI * 2);
    ctx.arc(165, 84, 56, 0, Math.PI * 2);
    ctx.arc(230, 96, 48, 0, Math.PI * 2);
    ctx.arc(262, 122, 36, 0, Math.PI * 2);
    ctx.roundRect(85, 106, 195, 52, 26);
    ctx.fillStyle = grad;
    ctx.fill();
  } else if (shape === 'ribbon') {
    ctx.beginPath();
    ctx.moveTo(20, 48);
    ctx.lineTo(width - 20, 48);
    ctx.lineTo(width - 42, height / 2);
    ctx.lineTo(width - 20, height - 48);
    ctx.lineTo(20, height - 48);
    ctx.lineTo(42, height / 2);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
  } else if (shape === 'shield') {
    const cx = width / 2;
    ctx.beginPath();
    ctx.moveTo(cx, 14);
    ctx.lineTo(width - 46, 36);
    ctx.quadraticCurveTo(width - 44, 130, cx, height - 14);
    ctx.quadraticCurveTo(44, 130, 46, 36);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.stroke();
  } else if (shape === 'star') {
    const cx = width / 2;
    const cy = height / 2;
    const spikes = 10;
    const outerR = 90;
    const innerR = 64;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = cx + Math.cos(a) * (r * 1.45);
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.stroke();
  }
  ctx.restore();

  // Animation transforms
  const angle = t * Math.PI * 2;
  let scale = 1;
  let offsetY = 0;
  let rotate = 0;
  let shadowBlur = 0;

  if (anim === 'pulse') {
    scale = 1 + 0.08 * Math.sin(angle);
  } else if (anim === 'bounce') {
    offsetY = -11 * Math.abs(Math.sin(angle));
  } else if (anim === 'glow') {
    shadowBlur = 12 + 16 * Math.abs(Math.sin(angle));
  } else if (anim === 'wave') {
    rotate = 0.07 * Math.sin(angle);
  } else if (anim === 'zoom') {
    scale = 0.88 + 0.2 * Math.abs(Math.sin(angle));
  }

  ctx.save();
  const centerY =
    shape === 'bubble'
      ? (height - 20) / 2
      : shape === 'calendar'
        ? height / 2 + 18
        : height / 2;
  ctx.translate(width / 2, centerY + offsetY);
  ctx.rotate(rotate);
  ctx.scale(scale, scale);

  const display = text.trim() || 'ওভ্রো';
  const fontSize = display.length > 16 ? 26 : display.length > 10 ? 32 : 44;
  ctx.font = `800 ${fontSize}px "Noto Sans Bengali", "Manrope", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (shape === 'none') {
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 10;
    ctx.fillText(display, 0, 0, width - 32);
  } else if (shape === 'outline') {
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#1e272e';
    ctx.lineJoin = 'round';
    ctx.strokeText(display, 0, 0, width - 32);
    ctx.fillStyle = grad;
    ctx.fillText(display, 0, 0, width - 32);
  } else if (shape === 'neon-text') {
    ctx.shadowColor = theme.bg1;
    ctx.shadowBlur = shadowBlur || 22;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(display, 0, 0, width - 32);
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.accent;
    ctx.strokeText(display, 0, 0, width - 32);
  } else {
    ctx.fillStyle =
      shape === 'neon' ? '#ffffff' : shape === 'calendar' ? theme.bg1 : theme.text;
    if (shadowBlur > 0 || shape === 'neon') {
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = shadowBlur || 14;
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 8;
    }
    ctx.fillText(display, 0, 0, width - 68);
  }
  ctx.restore();
}

export default function StudioView({ initialText }: StudioViewProps) {
  const [tab, setTab] = useState<'styles' | 'sticker'>('styles');
  const [text, setText] = useState(initialText.trim() || 'asdf');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [theme, setTheme] = useState<StickerTheme>(STICKER_THEMES[0]);
  const [shape, setShape] = useState<StickerShape>('card');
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
          drawStickerFrame(ctx, canvas.width, canvas.height, text, theme, shape, anim, t);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [tab, text, theme, shape, anim]);

  const handleCopy = async (id: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `ovro-${shape}-sticker.png`;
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
          drawStickerFrame(ctx, width, height, text, theme, shape, anim, i / totalFrames);
          frames.push(ctx.getImageData(0, 0, width, height));
        }

        const blob = encodeAnimatedGif(frames, width, height, 8);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `ovro-${shape}-${anim}.gif`;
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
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
            {STICKER_SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`button ${shape === s.id ? 'primary-button' : 'install-button'}`}
                onClick={() => setShape(s.id)}
              >
                {s.name}
              </button>
            ))}
          </div>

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
            {ANIMATIONS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`button ${anim === a.id ? 'primary-button' : 'install-button'}`}
                onClick={() => setAnim(a.id)}
              >
                {a.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '4px' }}>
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
