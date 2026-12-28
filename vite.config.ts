import { defineConfig } from 'vite';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

// base must match the GitHub Pages project subpath. The Parts 0 + A–E
// standardization pass (Part C) re-verifies this against the repo name.
export default defineConfig({
  base: '/crypto-lab-time-lock-puzzle/',
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'time-lock-puzzle-python-kit.zip', prefix: 'time-lock-puzzle-python-kit' }),
  ],
});
