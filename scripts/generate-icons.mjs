import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { readFile, writeFile } from 'node:fs/promises';

const source = await readFile(new URL('../public/icons/icon-source.svg', import.meta.url));
await sharp(source).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(source).resize(512, 512).png().toFile('public/icons/icon-512.png');
await sharp(source).resize(410, 410).extend({ top: 51, bottom: 51, left: 51, right: 51, background: '#6c5ce7' }).png().toFile('public/icons/icon-maskable-512.png');
const windowsIcon = await pngToIco(await readFile('public/icons/icon-512.png'));
await writeFile('public/icons/icon.ico', windowsIcon);
