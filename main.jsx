// The starting point: load the font and styles, then show <App />.
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/open-sans';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

// Turn on offline use (only on the real website, not while testing).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./offline-worker.js').catch(() => { /* not possible here, the site still works online */ });
}
