import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

async function start() {
  if ('fonts' in document) {
    // Load both Cyrillic and Latin/punctuation subsets before displaying the letter.
    const text = 'Алексей и Анна Приглашение 15 июня 2030 &';
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all([
          document.fonts.load('400 40px "Great Vibes"', text),
          document.fonts.load('400 20px "Cormorant Garamond"', text),
          document.fonts.load('italic 400 20px "Cormorant Garamond"', text),
          document.fonts.load('400 14px "Manrope"', text),
        ]),
        new Promise(resolve => { timer = setTimeout(resolve, 3000); }),
      ]);
    } catch { /* The invitation remains usable if a font request fails. */ }
    finally { clearTimeout(timer); }
  }
  const adminPath = import.meta.env.BASE_URL + 'admin';
  const isAdmin = import.meta.env.VITE_DEMO_MODE !== '1' && (window.location.pathname === adminPath || window.location.pathname === adminPath + '/');
  const Screen = isAdmin ? (await import('./admin/Admin')).default : App;
  createRoot(document.getElementById('root')!).render(<React.StrictMode><Screen /></React.StrictMode>);
}
void start();
