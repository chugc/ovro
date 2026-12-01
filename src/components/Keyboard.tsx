import { ArrowUp, CornerDownLeft, Delete, Keyboard as KeyboardIcon, Moon, ChevronUp } from 'lucide-react';
import { KEYBOARD_ROWS } from '../lib/data';

interface KeyboardProps {
  shift: boolean;
  capsLock: boolean;
  pressedKey: string;
  mode: 'bangla' | 'english';
  onShift: () => void;
  onCapsLock: () => void;
  onKey: (key: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  onToggleMode: () => void;
  onHide: () => void;
}

const digits = [
  { key: '1', bangla: '১' }, { key: '2', bangla: '২' }, { key: '3', bangla: '৩' },
  { key: '4', bangla: '৪' }, { key: '5', bangla: '৫' }, { key: '6', bangla: '৬' },
  { key: '7', bangla: '৭' }, { key: '8', bangla: '৮' }, { key: '9', bangla: '৯' },
  { key: '0', bangla: '০' },
];

export default function Keyboard({
  shift,
  capsLock,
  pressedKey,
  mode,
  onShift,
  onCapsLock,
  onKey,
  onBackspace,
  onSpace,
  onEnter,
  onToggleMode,
  onHide,
}: KeyboardProps) {
  const uppercase = shift || capsLock;
  const preventFocusLoss = (event: React.MouseEvent) => event.preventDefault();

  return (
    <section className="keyboard-card" aria-label="On-screen phonetic keyboard">
      <div className="keyboard-card-header">
        <div className="keyboard-heading">
          <span className="small-icon-tile"><KeyboardIcon size={17} /></span>
          <div>
            <h2>Phonetic keyboard</h2>
            <p>Click a key or use your own keyboard</p>
          </div>
        </div>
        <div className="keyboard-header-actions">
          <span className="layout-pill">Avro compatible</span>
          <button className="icon-button subtle" onClick={onHide} aria-label="Hide on-screen keyboard" title="Hide keyboard">
            <ChevronUp size={18} />
          </button>
        </div>
      </div>

      <div className="keyboard-deck">
        <div className="key-row number-row">
          {digits.map(({ key, bangla }) => (
            <button
              key={key}
              className={`key-button number-key ${pressedKey === key ? 'is-pressed' : ''}`}
              onMouseDown={preventFocusLoss}
              onClick={() => onKey(key)}
              aria-label={`Type ${key}`}
            >
              <span>{key}</span><small>{bangla}</small>
            </button>
          ))}
        </div>

        {KEYBOARD_ROWS.map((row, rowIndex) => (
          <div className={`key-row letter-row row-${rowIndex + 1}`} key={rowIndex}>
            {rowIndex === 2 && (
              <button
                className={`key-button modifier-key shift-key ${uppercase ? 'is-active' : ''}`}
                onMouseDown={preventFocusLoss}
                onClick={onShift}
                onDoubleClick={onCapsLock}
                aria-label="Shift. Double click for caps lock"
                title="Shift · double-click for Caps Lock"
              >
                <ArrowUp size={18} /><span>shift</span>
              </button>
            )}
            {row.map(({ key, bangla }) => (
              <button
                key={key}
                className={`key-button letter-key ${pressedKey.toLowerCase() === key ? 'is-pressed' : ''}`}
                onMouseDown={preventFocusLoss}
                onClick={() => onKey(uppercase ? key.toUpperCase() : key)}
                aria-label={`Type ${uppercase ? key.toUpperCase() : key}, ${bangla}`}
              >
                <span>{uppercase ? key.toUpperCase() : key}</span><small>{bangla}</small>
              </button>
            ))}
            {rowIndex === 2 && (
              <button
                className="key-button modifier-key backspace-key"
                onMouseDown={preventFocusLoss}
                onClick={onBackspace}
                aria-label="Backspace"
              >
                <Delete size={18} /><span>delete</span>
              </button>
            )}
          </div>
        ))}

        <div className="key-row bottom-row">
          <button className="key-button language-key" onMouseDown={preventFocusLoss} onClick={onToggleMode}>
            {mode === 'bangla' ? <span className="bangla-key-label">অ</span> : <Moon size={16} />}
            <span>{mode === 'bangla' ? 'বাংলা' : 'English'}</span>
          </button>
          <button className="key-button caps-key" onMouseDown={preventFocusLoss} onClick={onCapsLock} aria-label="Toggle caps lock">
            <span className={`caps-dot ${capsLock ? 'on' : ''}`} /> caps
          </button>
          <button className="key-button space-key" onMouseDown={preventFocusLoss} onClick={onSpace} aria-label="Space">
            <span>space</span>
          </button>
          <button className="key-button enter-key" onMouseDown={preventFocusLoss} onClick={onEnter} aria-label="Enter">
            <CornerDownLeft size={17} /><span>enter</span>
          </button>
        </div>
      </div>
      <div className="keyboard-footnote">
        <span><span className="mini-key">shift</span> for ট, ঠ, ড, ঢ</span>
        <span>Double-click shift for Caps Lock</span>
      </div>
    </section>
  );
}
