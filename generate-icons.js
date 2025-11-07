// Simple icon generator using Canvas
// Run with: node generate-icons.js

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create a simple SVG icon
function createSVGIcon(size) {
  const barWidth = size / 6;
  const spacing = size / 20;
  const startX = size / 4;
  const baseY = size * 0.75;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="#3B82F6"/>
  <rect x="${startX}" y="${baseY - size * 0.3}" width="${barWidth}" height="${size * 0.3}" fill="#FFFFFF"/>
  <rect x="${startX + barWidth + spacing}" y="${baseY - size * 0.5}" width="${barWidth}" height="${size * 0.5}" fill="#FFFFFF"/>
  <rect x="${startX + (barWidth + spacing) * 2}" y="${baseY - size * 0.2}" width="${barWidth}" height="${size * 0.2}" fill="#FFFFFF"/>
</svg>`;
}

// Create icons directory
const iconsDir = path.join(__dirname, 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate SVG icons (as placeholders)
[16, 48, 128].forEach(size => {
  const svg = createSVGIcon(size);
  const filename = path.join(iconsDir, `icon-${size}.svg`);
  fs.writeFileSync(filename, svg);
  console.log(`Generated ${filename}`);
});

console.log('\nSVG icons generated! For production, convert these to PNG using an online tool or image editor.');
console.log('You can use: https://cloudconvert.com/svg-to-png or any SVG to PNG converter.\n');
