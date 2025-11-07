// Post-build cleanup script
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.join(__dirname, 'dist');

// Remove duplicate public folder
const publicDir = path.join(distDir, 'public');
if (fs.existsSync(publicDir)) {
  fs.rmSync(publicDir, { recursive: true });
  console.log('Removed duplicate public folder');
}

// Remove vite.svg if it exists
const viteSvg = path.join(distDir, 'vite.svg');
if (fs.existsSync(viteSvg)) {
  fs.unlinkSync(viteSvg);
  console.log('Removed vite.svg');
}

// Remove SVG icons (keep only PNG)
const iconsDir = path.join(distDir, 'icons');
if (fs.existsSync(iconsDir)) {
  const files = fs.readdirSync(iconsDir);
  files.forEach(file => {
    if (file.endsWith('.svg')) {
      fs.unlinkSync(path.join(iconsDir, file));
      console.log(`Removed ${file}`);
    }
  });
}

console.log('Post-build cleanup complete!');
