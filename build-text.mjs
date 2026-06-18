import { writeFile } from 'node:fs/promises';

const endpoint = 'https://zh.wikisource.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=%E9%81%93%E5%BE%B7%E7%B6%93_(%E7%8E%8B%E5%BC%BC%E6%9C%AC)&format=json&formatversion=2';
const response = await fetch(endpoint);
if (!response.ok) throw new Error(`Wikisource returned ${response.status}`);
const json = await response.json();
const lines = json.query.pages[0].extract.split('\n');
const chapters = [];
let current = null;
let inNote = false;
for (const raw of lines) {
  const line = raw.trim();
  const heading = line.match(/^== ([一二三四五六七八九十百]+)章 ==$/);
  if (heading) {
    if (current) chapters.push(current);
    current = { heading: heading[1], original: [] };
    continue;
  }
  if (!current) continue;
  if (line.startsWith('〈')) inNote = true;
  if (!inNote && line && !line.startsWith('=')) current.original.push(line);
  if (line.endsWith('〉')) inNote = false;
  if (chapters.length === 80 && line === '聖人之道，為而不爭。') break;
}
if (current) chapters.push(current);
if (chapters.length !== 81) throw new Error(`Expected 81 chapters, got ${chapters.length}`);
const output = `// Generated from the public-domain Wang Bi text on Chinese Wikisource.\nwindow.TAO_TEXT = ${JSON.stringify(chapters.map((c, i) => ({ number: i + 1, original: c.original.join('\n') })), null, 2)};\n`;
await writeFile(new URL('./chapters.js', import.meta.url), output);
console.log('Generated chapters.js with 81 chapters.');
