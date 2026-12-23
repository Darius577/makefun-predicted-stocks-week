// Lantern Week Momentum — entrypoint: copies PREDICTED.json to /output.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('/output', { recursive: true });
copyFileSync(new URL('./PREDICTED.json', import.meta.url), '/output/PREDICTED.json');
console.log('PREDICTED.json copied to /output');
