import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './index.css';
import { routes } from './App.jsx';

// After a deploy, an open tab still asks for the old hashed chunks, which are gone.
// Reload once to pick up the new build; the timestamp guard stops a reload loop.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('chunk-reload') || 0);
  if (Date.now() - last < 10000) return;
  sessionStorage.setItem('chunk-reload', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

// A data router (not BrowserRouter) is what enables view transitions.
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
