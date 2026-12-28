#!/usr/bin/env node
/* Chispa ✦ — construye el sitio en la raíz para Cloudflare Pages.
   Instala las dependencias de web/, sincroniza la documentación y el IDE,
   compila con Astro y copia el resultado de web/dist/ a dist/.
   Uso: npm run build (Cloudflare Pages usa `npm run build` y la carpeta dist). */
'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const WEB = path.join(RAIZ, 'web');
const DESTINO = path.join(RAIZ, 'dist');

function correr(orden, args, cwd) {
  const enWindows = process.platform === 'win32';
  const resultado = spawnSync(
    enWindows ? [orden, ...args].join(' ') : orden,
    enWindows ? [] : args,
    { cwd: cwd || RAIZ, stdio: 'inherit', shell: enWindows }
  );
  if (resultado.error) throw resultado.error;
  if (resultado.status !== 0) process.exit(resultado.status || 1);
}

correr('npm', ['ci'], WEB);
correr('npm', ['run', 'build'], WEB);

fs.rmSync(DESTINO, { recursive: true, force: true });
fs.cpSync(path.join(WEB, 'dist'), DESTINO, { recursive: true });

process.stdout.write('Sitio construido en dist/ (Cloudflare Pages)\n');
