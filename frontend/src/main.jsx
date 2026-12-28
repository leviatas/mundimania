import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import InviteGate from './components/InviteGate.jsx';
import { guestRoute, setPlayPass } from './project.js';
import './styles.css';

// El enlace del QR "solo para jugar" no pide el código de invitación: abre ese juego y nada más.
const guest = guestRoute();
if (guest) setPlayPass(guest.pass);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {guest ? <App guest={guest} /> : (
      <InviteGate>
        <App />
      </InviteGate>
    )}
  </StrictMode>,
);
