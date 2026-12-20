import { useRef, useState } from 'react';
import { Ticket as TicketIcon, Download } from 'lucide-react';
import { coast } from './coast';
import { sky, cat, type Weather } from './sky';

export function Ticket({
  dark,
  isEn,
  weather,
  boarded,
}: {
  dark: boolean;
  isEn: boolean;
  weather: Weather;
  boarded: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [serial] = useState(() =>
    crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase(),
  );
  const label = isEn ? 'Get your ticket' : '领取纪念车票';
  function open() {
    const c = canvas.current!.getContext('2d')!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    coast(c, 3.25, 0, dark, 1);
    sky(c, 3.25, weather, dark);
    if (boarded) cat(c, 413, 331);
    c.fillStyle = dark ? '#181e34' : '#fff6df';
    c.fillRect(0, 420, 720, 200);
    c.fillStyle = dark ? '#ffdf97' : '#293047';
    c.font = 'bold 32px sans-serif';
    c.fillText(
      'VanBlog   /   ' +
        (isEn ? (dark ? 'Night bus' : 'Morning bus') : dark ? '海岸末班车' : '海岸早班车'),
      32,
      480,
    );
    c.font = '23px sans-serif';
    c.textAlign = 'right';
    c.fillText(
      (isEn
        ? { clear: 'Clear', rain: 'Rain', snow: 'Snow' }
        : { clear: '晴', rain: '雨', snow: '雪' })[weather] +
        (boarded ? (isEn ? '  + Cat' : '  ·  携猫同行') : ''),
      688,
      480,
    );
    c.textAlign = 'left';
    for (let i = 0; i < 720; i += 15) c.fillRect(i, 516, 8, 1);
    c.font = '22px monospace';
    c.fillText(
      new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Singapore' }).format(new Date()) +
        '   /   VB-' +
        serial,
      32,
      580,
    );
    c.fillText('vanblog.mereith.com', 440, 580);
    dialog.current!.showModal();
  }
  function save() {
    const a = document.createElement('a');
    a.download = 'VanBlog-' + serial + '.png';
    a.href = canvas.current!.toDataURL();
    a.click();
  }
  return (
    <>
      <button type="button" className="ticket-link" onClick={open}>
        <TicketIcon size={17} />
        {label}
      </button>
      <dialog className="ticket-sheet" aria-label={label} ref={dialog}>
        <canvas ref={canvas} width={1440} height={1240} aria-label={label} />
        <form method="dialog">
          <button type="button" className="studio-cta primary" onClick={save}>
            <Download size={16} />
            {isEn ? 'Save PNG' : '保存图片'}
          </button>
          <button>{isEn ? 'Close' : '关闭'}</button>
        </form>
      </dialog>
    </>
  );
}
