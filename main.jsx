// The starting point: load the fonts and styles, then show <App />.
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/open-sans';
import '@fontsource-variable/playfair-display';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
