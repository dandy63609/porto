import { useEffect, useId, useRef, useState } from 'react';
import { LuArrowDown, LuArrowUp, LuImagePlus, LuPlus, LuTrash2, LuX } from 'react-icons/lu';
import { readImage, upload, uploadPdf } from './api.js';

export function Field({ label, hint, value, onChange, area, ...rest }) {
  const id = useId();
  const Tag = area ? 'textarea' : 'input';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} value={value ?? ''} onChange={e => onChange(e.target.value)} rows={area ? Math.min(12, Math.max(3, Math.ceil((value || '').length / 55))) : undefined} {...rest} />
      {hint && <small>{hint}</small>}
    </div>
  );
}

// The same text in English and Indonesian, side by side.
export const Both = ({ label, value, onChange, area }) => (
  <div className="both">
    <Field label={`${label}, English`} area={area} value={value.en} onChange={en => onChange({ ...value, en })} />
    <Field label={`${label}, Indonesian`} area={area} value={value.id} onChange={id => onChange({ ...value, id })} />
  </div>
);

const shift = (list, from, by) => {
  const next = [...list];
  next.splice(from + by, 0, ...next.splice(from, 1));
  return next;
};

const Tools = ({ i, list, onChange, name }) => (
  <span className="tools">
    <button type="button" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => onChange(shift(list, i, -1))}><LuArrowUp /></button>
    <button type="button" aria-label={`Move ${name} down`} disabled={i === list.length - 1} onClick={() => onChange(shift(list, i, 1))}><LuArrowDown /></button>
    <button type="button" aria-label={`Delete ${name}`} onClick={() => onChange(list.filter((_, k) => k !== i))}><LuTrash2 /></button>
  </span>
);

// Short rows that are all open at once, such as the timeline.
export const Rows = ({ list, onChange, blank, add, name, children }) => (
  <div className="rows">
    {list.map((item, i) => (
      <div className="row" key={i}>
        <div>{children(item, next => onChange(list.map((x, k) => (k === i ? next : x))))}</div>
        <Tools i={i} list={list} onChange={onChange} name={`${name} ${i + 1}`} />
      </div>
    ))}
    <button type="button" className="ghost" onClick={() => onChange([...list, blank()])}><LuPlus />{add}</button>
  </div>
);

// A list on the left, the chosen item's form on the right.
export function ListEditor({ list, onChange, blank, add, title, detail, note, children }) {
  const [at, setAt] = useState(0);
  const [removed, setRemoved] = useState(null);
  const form = useRef(null);
  const i = Math.min(at, list.length - 1);
  const item = list[i];
  const move = by => { onChange(shift(list, i, by)); setAt(i + by); };
  const create = () => {
    onChange([blank(), ...list]);
    setAt(0);
    setRemoved(null);
    requestAnimationFrame(() => form.current?.querySelector('input:not([type=file])')?.focus());
  };
  const remove = () => { setRemoved({ item, i }); onChange(list.filter((_, k) => k !== i)); setAt(Math.max(0, i - 1)); };
  const undo = () => { const next = [...list]; next.splice(removed.i, 0, removed.item); onChange(next); setAt(removed.i); setRemoved(null); };

  return (
    <div className="editor">
      <div className="list">
        <button type="button" className="main" onClick={create}><LuPlus />{add}</button>
        {note && <p>{note}</p>}
        {removed && <p className="undo">Deleted “{title(removed.item)}”. <button type="button" onClick={undo}>Undo</button></p>}
        <ul>{list.map((x, k) => (
          <li key={k}><button type="button" aria-current={k === i} onClick={() => setAt(k)}><b>{title(x) || 'Untitled'}</b><span>{detail(x)}</span></button></li>
        ))}</ul>
      </div>
      {item && (
        <div className="form" ref={form} key={item.id || i}>
          <div className="form-head">
            <h2>{title(item) || 'Untitled'}</h2>
            <span className="tools">
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(-1)}><LuArrowUp /></button>
              <button type="button" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(1)}><LuArrowDown /></button>
              <button type="button" aria-label="Delete" onClick={remove}><LuTrash2 /></button>
            </span>
          </div>
          {children(item, next => onChange(list.map((x, k) => (k === i ? next : x))))}
        </div>
      )}
    </div>
  );
}

const Pick = ({ label, multiple, busy, onFiles }) => (
  <label className="ghost pick"><LuImagePlus />{busy ? 'Reading…' : label}
    <input type="file" accept="image/*,.pdf" multiple={multiple} disabled={busy} onChange={e => { onFiles([...e.target.files]); e.target.value = ''; }} />
  </label>
);

// Shows the image before it is added, with sliders. mode: "bottom" hides the lower part, "square" cuts a square.
function Crop({ canvas, mode, onDone, onCancel }) {
  const box = useRef(null);
  const view = useRef(null);
  const [cut, setCut] = useState(30);
  const [zoom, setZoom] = useState(100);
  const [x, setX] = useState(50);
  const [y, setY] = useState(20);

  useEffect(() => { box.current.showModal(); }, []);
  useEffect(() => {
    const out = view.current;
    if (mode === 'bottom') {
      out.width = canvas.width;
      out.height = Math.round(canvas.height * (1 - cut / 100));
      out.getContext('2d').drawImage(canvas, 0, 0);
    } else {
      const side = Math.min(canvas.width, canvas.height) / (zoom / 100);
      out.width = out.height = 600;
      out.getContext('2d').drawImage(canvas, (canvas.width - side) * x / 100, (canvas.height - side) * y / 100, side, side, 0, 0, 600, 600);
    }
  }, [canvas, mode, cut, zoom, x, y]);

  const slider = (label, value, set, min, max) => <label className="slider">{label}<input type="range" min={min} max={max} value={value} onChange={e => set(Number(e.target.value))} /></label>;
  return (
    <dialog ref={box} className="crop" onCancel={onCancel} aria-label="Adjust the image">
      <div className="crop-view"><canvas ref={view} className={mode} /></div>
      {mode === 'bottom'
        ? <>{slider('Hide the bottom part', cut, setCut, 0, 60)}<p>Certificates often have signatures and staff ID numbers at the bottom. Slide until they are gone.</p></>
        : <>{slider('Zoom', zoom, setZoom, 100, 500)}{slider('Left or right', x, setX, 0, 100)}{slider('Up or down', y, setY, 0, 100)}</>}
      <div className="actions"><button type="button" className="ghost" onClick={onCancel}>Cancel</button><button type="button" className="main" onClick={() => onDone(view.current)}>Add image</button></div>
    </dialog>
  );
}

export function OneImage({ label, hint, value, onChange, name, mode, onError }) {
  const [canvas, setCanvas] = useState(null);
  const [busy, setBusy] = useState(false);
  const take = async ([file]) => {
    if (!file) return;
    setBusy(true);
    try {
      if (mode === 'clear') onChange(await upload(await readImage(file, 900, true), name, true));
      else if (mode === 'wide') onChange(await upload(await readImage(file, 1200), name));
      else setCanvas(await readImage(file, mode === 'square' ? 2400 : 1000));
      onError('');
    } catch (e) { onError(e.message); }
    setBusy(false);
  };
  const done = async out => {
    try { onChange(await upload(out, name)); } catch (e) { onError(e.message); }
    setCanvas(null);
  };
  return (
    <div className="field">
      <span className="as-label">{label}</span>
      <div className={`one ${mode}`}>
        {value && <img src={`/media/${value}`} alt="" />}
        <div>
          <Pick label={value ? 'Replace' : 'Choose a photo or PDF'} busy={busy} onFiles={take} />
          {value && <button type="button" className="ghost" onClick={() => onChange('')}><LuX />Remove</button>}
        </div>
      </div>
      {hint && <small>{hint}</small>}
      {canvas && <Crop canvas={canvas} mode={mode} onDone={done} onCancel={() => setCanvas(null)} />}
    </div>
  );
}

export function OnePdf({ label, hint, value, onChange, onError }) {
  const id = useId();
  const take = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try { onChange(await uploadPdf(file)); onError(''); } catch (err) { onError(err.message); }
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {value && <p><a href={`/media/${value}`} target="_blank" rel="noreferrer">{value}</a> <button type="button" className="ghost" onClick={() => onChange('')}><LuX />Remove</button></p>}
      <input id={id} type="file" accept="application/pdf,.pdf" onChange={take} />
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function ManyImages({ value, onChange, name, onError }) {
  const [busy, setBusy] = useState(false);
  const take = async files => {
    setBusy(true);
    const added = [];
    for (const file of files) {
      try { added.push(await upload(await readImage(file, 1100), name)); onError(''); } catch (e) { onError(e.message); }
    }
    onChange([...value, ...added]);
    setBusy(false);
  };
  return (
    <div className="field">
      <span className="as-label">Photos</span>
      <div className="many">
        {value.map((photo, i) => (
          <figure key={photo}><img src={`/media/${photo}`} alt="" /><Tools i={i} list={value} onChange={onChange} name={`photo ${i + 1}`} /></figure>
        ))}
      </div>
      <Pick label="Add photos" multiple busy={busy} onFiles={take} />
      <small>The first photo is the cover on the home page.</small>
    </div>
  );
}
