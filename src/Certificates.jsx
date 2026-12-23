import { useRef, useState } from 'react';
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
  const show = c => { setOpen(c); preview.current.showModal(); };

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
            ? <button key={title + date} type="button" className="cert" onClick={() => show(c)}>{inside}</button>
            : <div key={title + date} className="cert">{inside}</div>;
        })}
      </div>

      <dialog ref={preview} className="preview" aria-label={open?.title} onClick={e => e.target === preview.current && preview.current.close()}>
        {open && (
          <div>
            <div className="win-bar"><Lights /><span>{open.title}</span><button type="button" aria-label={t.close} onClick={() => preview.current.close()}><LuX /></button></div>
            <img src={`./media/${open.image}`} alt={`${open.title}, ${open.by}`} />
          </div>
        )}
      </dialog>
    </section>
  );
}
