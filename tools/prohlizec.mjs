// Prohlížeč pro zkoušky: Playwright z node_modules, nebo z globální instalace (npm install odkaz v node_modules maže).
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const load = async () => {
  try {
    return await import('playwright');
  } catch {
    const dir = execSync('npm root -g').toString().trim();
    return import(pathToFileURL(`${dir}/playwright/index.mjs`).href);
  }
};
const { chromium } = await load();
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';

/** Chrome se softwarovým kreslením (bez grafické karty). */
export const launch = (extra = []) =>
  chromium.launch({
    ...(existsSync(CHROME) ? { executablePath: CHROME } : {}),
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--allow-file-access-from-files',
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
      ...extra,
    ],
  });
