import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { LuFileCheck, LuX } from 'react-icons/lu';
import { Crumb, Lights } from './parts.jsx';
import { certificates } from './content.js';

const when = (date, lang) => {
  if (!/^\d{4}(-\d{2})?$/.test(date)) return date; // for example 2023/2024
  const [y, m] = date.split('-').map(Number);
  return m ? new Date(y, m - 1, 1).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { month: 'long', year: 'numeric' }) : String(y);
};

export default function Certificates({ t, lang }) {
  const [type, setType] = useState('all');
  const [open, setOpen] = useState(null);
  const preview = useRef(null);
  const list = certificates.filter(c => type === 'all' || c.type === type);
  const from = useRef(null); // the picture on the card you tapped
  const moves = useRef([]);

  // The preview is the card's own picture, brought closer: it grows out of the card and goes back into it.
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onCard = () => {
    const a = from.current.getBoundingClientRect(), b = preview.current.getBoundingClientRect();
    return `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})`;
  };
  const move = (frames, shade, how) => {
    moves.current = [preview.current.animate(frames, how), preview.current.animate({ opacity: shade }, { ...how, pseudoElement: '::backdrop' })];
    return moves.current[0].finished;
  };
  const show = async (c, card) => {
    if (preview.current.open) return;
    from.current = card.querySelector('.cert-img');
    flushSync(() => setOpen(c));
    preview.current.showModal();
    await preview.current.querySelector('img').decode().catch(() => {}); // its size is needed to know where it lands
    if (!preview.current?.open || moves.current.length) return;
    from.current.style.visibility = calm() ? '' : 'hidden';
    move(calm() ? { opacity: [0, 1] } : [{ transform: onCard(), opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], [0, 1],
      { duration: calm() ? 150 : 380, easing: 'cubic-bezier(.32, .72, 0, 1)' }).catch(() => {});
  };
  const hide = async () => {
    const box = preview.current;
    if (!box.open || box.dataset.closing) return;
    box.dataset.closing = '1';
    // Closing early starts from wherever the picture is at that moment.
    const { transform, opacity } = getComputedStyle(box), shade = getComputedStyle(box, '::backdrop').opacity;
    moves.current.forEach(m => m.cancel());
    await move(calm() ? { opacity: [opacity, 0] } : [{ transform, opacity }, { opacity: 1, offset: 0.7 }, { transform: onCard(), opacity: 0 }], [shade, 0],
      { duration: calm() ? 120 : 260, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'forwards' }).catch(() => {});
    box.close();
    moves.current.forEach(m => m.cancel());
    moves.current = [];
    delete box.dataset.closing;
    if (from.current) from.current.style.visibility = '';
  };

  return (
    <section className="page">
      <Crumb t={t} here={t.certLabel} />
      <h1>{t.certLabel}</h1>
      <p>{t.certIntro}</p>
      <div className="choice filter">
        {Object.entries(t.types).map(([key, name]) => (
          <button key={key} type="button" aria-pressed={type === key} onClick={() => setType(key)}>
            {name} <small>{key === 'all' ? certificates.length : certificates.filter(c => c.type === key).length}</small>
          </button>
        ))}
      </div>
      <div className="wins certs">
        {list.map(c => {
          const { image, title, by, date } = c;
          const inside = (
            <>
              <span className="cert-img">{image ? <img src={`./media/${image}`} alt="" loading="lazy" /> : <><LuFileCheck aria-hidden="true" />{t.noImage}</>}</span>
              <span className="cert-text"><b>{title}</b><span>{by}</span><time>{when(date, lang)}</time></span>
            </>
          );
          return image
            ? <button key={title + date} type="button" className="cert" onClick={e => show(c, e.currentTarget)}>{inside}</button>
            : <div key={title + date} className="cert">{inside}</div>;
        })}
      </div>

      <dialog ref={preview} className="preview" aria-label={open?.title} onCancel={e => { e.preventDefault(); hide(); }} onClick={e => e.target === preview.current && hide()}>
        {open && (
          <div>
            <div className="win-bar"><Lights /><span>{open.title}</span><button type="button" aria-label={t.close} onClick={hide}><LuX /></button></div>
            <img src={`./media/${open.image}`} alt={`${open.title}, ${open.by}`} />
          </div>
        )}
      </dialog>
    </section>
  );
}
