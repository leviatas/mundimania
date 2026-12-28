import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import InviteGate from './components/InviteGate.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <InviteGate>
      <App />
    </InviteGate>
  </StrictMode>,
);
