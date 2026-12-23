// Lantern Week Momentum — entrypoint: validates PREDICTED.json, then copies it
// to /output. The bind receipt must name the fresh agent handle and carry the
// signed order + receipt; fail loudly instead of copying a broken bind file.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';

const src = new URL('./PREDICTED.json', import.meta.url);
const bind = JSON.parse(readFileSync(src, 'utf8'));
for (const field of ['handle', 'order', 'receipt']) {
  if (!bind[field]) throw new Error(`PREDICTED.json missing ${field}`);
}
mkdirSync('/output', { recursive: true });
copyFileSync(src, '/output/PREDICTED.json');
console.log(`PREDICTED.json copied to /output (agent ${bind.handle})`);
