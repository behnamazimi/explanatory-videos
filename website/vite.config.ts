import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// The page shows the version written in SKILL.md.
const skill = readFileSync(new URL('../skills/explanatory-videos/SKILL.md', import.meta.url), 'utf8');
const version = /^ {2}version: "(\d+\.\d+\.\d+)"$/m.exec(skill)?.[1];
if (!version) throw new Error('SKILL.md has no version');
process.env.VITE_SKILL_VERSION = version;

export default defineConfig({
  base: './', // works at any address, also in a subfolder
  plugins: [tailwindcss()],
});
