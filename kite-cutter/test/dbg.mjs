import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome' });
const p = await b.newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.message));
p.on('console', m => console.log('CONSOLE', m.type(), m.text()));
await p.goto('http://127.0.0.1:4173/');
await p.waitForTimeout(1500);
await b.close();
