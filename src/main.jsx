import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import App from './App.jsx';
import { registerNotifier } from './notify.js';
import './styles.css';

registerNotifier();
createRoot(document.getElementById('root')).render(<App />);
