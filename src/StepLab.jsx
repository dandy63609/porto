import { useEffect, useRef, useState } from 'react';
import StepTrace, { useSteps } from './StepTrace.jsx';

const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3]; // C major pentatonic

function Choice({ legend, options, value, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      {options.map(([key, name]) => (
        <button key={String(key)} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{name}</button>
      ))}
    </fieldset>
  );
}

export default function StepLab({ t, first = 'swing' }) {
  const [scenario, setScenario] = useState(first);
  const [comp, setComp] = useState(false);
  const [adaptive, setAdaptive] = useState(false);
  const [sound, setSound] = useState(false);
  const audio = useRef(null);
  const count = useRef(0);
  const data = useSteps(scenario, comp, adaptive);

  const toggleSound = () => {
    if (!sound) {
      audio.current ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.current.resume();
    }
    setSound(!sound);
  };
  useEffect(() => () => audio.current?.close(), []);

  const play = () => {
    const ctx = audio.current;
    if (!sound || !ctx) return;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = NOTES[(count.current++ * 2) % NOTES.length];
    vol.gain.setValueAtTime(0.25, ctx.currentTime);
    vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(vol).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  };

  const stats = [
    [t.taken, data.truth.length],
    [t.counted, data.hits.length],
    [t.missed, data.missed, data.missed > 0],
    [t.extra, data.extra, data.extra > 0]
  ];

  return (
    <div className="lab">
      <Choice legend={t.situation} options={Object.entries(t.scenarios)} value={scenario} onChange={setScenario} />
      <StepTrace data={data} height={280} showLine label={t.chart} onStep={play} />
      <p className="legend">
        <span><i className="dot" />{t.legendTrue}</span>
        <span><i className="cross">×</i>{t.legendFalse}</span>
        <span><i className="tick" />{t.legendTick}</span>
        <span><i className="dash" />{t.legendLine}</span>
      </p>
      <dl className="stats" aria-live="polite">
        {stats.map(([name, n, warn]) => (
          <div key={name}><dt>{name}</dt><dd className={warn ? 'warn' : ''}>{n}</dd></div>
        ))}
      </dl>
      <div className="lab-controls">
        <Choice legend={t.signal} options={[[false, t.raw], [true, t.comp]]} value={comp} onChange={setComp} />
        <Choice legend={t.detector} options={[[false, t.fixed], [true, t.adaptive]]} value={adaptive} onChange={setAdaptive} />
        <button type="button" className="sound" aria-pressed={sound} onClick={toggleSound}>{sound ? t.soundOff : t.soundOn}</button>
      </div>
      <p className="note">{t.labNote}</p>
    </div>
  );
}
