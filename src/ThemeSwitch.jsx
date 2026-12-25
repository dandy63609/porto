import { LuMoon, LuSun } from 'react-icons/lu';

// A glass knob over a lit track: day on the left, night on the right. Only transform and opacity move.
export default function ThemeSwitch({ dark, label, title, onClick }) {
  return (
    <button type="button" role="switch" className="sky" aria-checked={dark} aria-label={label} title={title} onClick={onClick}>
      <span className="sky-track"><i className="day" /><i className="night" /></span>
      <span className="sky-knob"><LuSun /><LuMoon /></span>
    </button>
  );
}
