#!/usr/bin/env node
/**
 * Renders the HeartWave icon set from the SVG masters in assets/icon/.
 * Run with `npm run build:icons`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(ROOT, 'assets', 'icon');

const jobs = [
  { source: 'heartwave.svg', output: 'assets/icon.png', width: 1024 },
  {
    source: 'heartwave-foreground.svg',
    output: 'assets/android-icon-foreground.png',
    width: 1024,
  },
  {
    source: 'heartwave-background.svg',
    output: 'assets/android-icon-background.png',
    width: 1024,
  },
  {
    source: 'heartwave-monochrome.svg',
    output: 'assets/android-icon-monochrome.png',
    width: 1024,
  },
  { source: 'heartwave-favicon.svg', output: 'assets/favicon.png', width: 48 },
  { source: 'heartwave-splash.svg', output: 'assets/splash-icon.png', width: 1024 },
  {
    source: 'heartwave-notification.svg',
    output: 'assets/notification-icon.png',
    width: 96,
  },
];

for (const job of jobs) {
  const svg = readFileSync(path.join(SOURCE_DIR, job.source), 'utf8');
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: job.width },
  });
  const png = resvg.render().asPng();
  const output = path.join(ROOT, job.output);
  writeFileSync(output, png);
  console.log(`wrote ${job.output} (${job.width}px)`);
}
