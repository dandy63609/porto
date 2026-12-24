import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './fonts.css';
import './styles.css';
import './light.css';

// The admin page saved something: show it.
import.meta.hot?.on('content-saved', () => location.reload());

createRoot(document.getElementById('root')).render(<App />);
