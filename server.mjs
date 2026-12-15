import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { readdir, readFile, stat } from 'node:fs/promises';
import { isIP } from 'node:net';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { openDiary, readJson } from './diary.mjs';
import { openGarmin } from './garmin.mjs';

const root = fileURLToPath(new URL('./public', import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const mode = process.env.SPORTLAB_MODE === 'nas' ? 'nas' : 'demo';
const version = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8')).version;
const database = process.env.SPORTLAB_DB ?? '/data/sportlab.sqlite';
const diary = mode === 'nas' ? openDiary(database) : null;
const garmin = diary ? await openGarmin(join(dirname(database), 'garmin.key'), process.env.SPORTLAB_GARMIN_ENCRYPTION_KEY) : null;
const garminOrigin = process.env.SPORTLAB_GARMIN_ORIGIN ? new URL(process.env.SPORTLAB_GARMIN_ORIGIN) : null;
if (garminOrigin && (garminOrigin.protocol !== 'https:' || garminOrigin.href !== `${garminOrigin.origin}/`)) {
  throw new Error('SPORTLAB_GARMIN_ORIGIN debe ser el origen HTTPS de Sport Lab.');
}
const garminLanOrigin = process.env.SPORTLAB_GARMIN_LAN_ORIGIN ? new URL(process.env.SPORTLAB_GARMIN_LAN_ORIGIN) : null;
if (garminLanOrigin && (garminLanOrigin.protocol !== 'http:' || !privateIPv4(garminLanOrigin.hostname) || garminLanOrigin.href !== `${garminLanOrigin.origin}/`)) {
  throw new Error('SPORTLAB_GARMIN_LAN_ORIGIN debe indicar la dirección HTTP privada de Sport Lab.');
}
const dsmDownloadEnabled = mode === 'demo' && process.env.SPORTLAB_DSM_DOWNLOAD === '1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const offlineWorker = mode === 'nas' ? await readFile(join(root, 'sw.js'), 'utf8') : null;
const offlineFiles = offlineWorker ? [
  '/', '/styles.css', '/manifest.webmanifest',
  ...await Promise.all(['js', 'assets'].map(async directory => (await readdir(join(root, directory)))
    .filter(name => types[extname(name)]).map(name => `/${directory}/${name}`))).then(files => files.flat()),
] : [];

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(value));
}

async function sendDsmArchive(request, response, name) {
  const archive = new URL(name, import.meta.url);
  const { size } = await stat(archive);
  const headers = {
    'Accept-Ranges': 'bytes',
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${name}"`,
    'Content-Length': size,
  };
  let range;
  if (request.headers.range) {
    const bytes = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
    const start = bytes?.[1] ? Number(bytes[1]) : Math.max(0, size - Number(bytes?.[2]));
    const end = bytes?.[1] && bytes[2] ? Math.min(Number(bytes[2]), size - 1) : size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) {
      response.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      return;
    }
    range = { start, end };
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    headers['Content-Length'] = end - start + 1;
  }
  response.writeHead(range ? 206 : 200, headers);
  if (request.method === 'HEAD') response.end();
  else await pipeline(createReadStream(archive, range), response);
}

function httpsOrigin(request) {
  return garminOrigin && request.headers.host === garminOrigin.host && request.headers['x-forwarded-proto'] === 'https' ? garminOrigin.origin : null;
}

function garminAccessOrigin(request) {
  const forwarded = httpsOrigin(request);
  if (forwarded) return forwarded;
  const local = new URL(`http://${request.headers.host}`);
  return ['localhost', '127.0.0.1', '[::1]'].includes(local.hostname) ? local.origin : null;
}

function privateIPv4(address) {
  const ip = address?.replace(/^::ffff:/i, '');
  if (!ip || isIP(ip) !== 4) return false;
  const [first, second] = ip.split('.').map(Number);
  return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
}

function canReadGarminOnLan(request) {
  return garminLanOrigin && request.method === 'GET' && request.headers.host === garminLanOrigin.host &&
    privateIPv4(request.socket.remoteAddress) && !request.headers.forwarded && !request.headers['x-forwarded-for'] && !request.headers['x-forwarded-proto'] &&
    (!request.headers.origin || request.headers.origin === garminLanOrigin.origin);
}

async function handleGarmin(request, response) {
  if (!garmin) return sendJson(response, 404, { error: 'Garmin está disponible en Sport Lab para Synology.' });
  const origin = garminAccessOrigin(request);
  if (!origin && !canReadGarminOnLan(request)) return sendJson(response, 403, { error: 'Abre Sport Lab por HTTPS o mediante un túnel SSH para gestionar Garmin.' });
  response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  const canConfigure = Boolean(origin);
  try {
    if (request.method === 'GET') return sendJson(response, 200, { configured: garmin.configured(), canConfigure, data: await garmin.read() });
    if (request.headers.origin !== origin) return sendJson(response, 403, { error: 'Origen no permitido.' });
    if (request.method === 'POST') {
      if (request.headers['content-type']?.split(';')[0] !== 'application/json') return sendJson(response, 415, { error: 'Formato no admitido.' });
      const { value, error } = await readJson(request, 8_192);
      if (error) return sendJson(response, error, { error: 'La clave no tiene un formato válido.' });
      await garmin.connect(value?.key);
    } else if (request.method === 'DELETE') {
      await garmin.disconnect();
    } else {
      response.writeHead(405, { Allow: 'GET, POST, DELETE' }).end();
      return;
    }
    sendJson(response, 200, { configured: garmin.configured(), canConfigure });
  } catch (error) {
    const message = error.code ? 'El NAS no pudo acceder a la configuración de Garmin.' : error.message;
    sendJson(response, 502, { configured: garmin.configured(), canConfigure, error: message });
  }
}

async function handleDiary(request, response, pathname) {
  const append = pathname === '/api/diary/sessions';
  if (!diary || !['/api/diary', '/api/backup', '/api/diary/sessions'].includes(pathname)) {
    sendJson(response, 404, { error: 'Ruta no disponible' });
    return;
  }
  if (!append && request.method === 'GET') {
    const snapshot = diary.read();
    if (pathname === '/api/backup') {
      const date = new Date().toISOString().slice(0, 10);
      response.setHeader('Content-Disposition', `attachment; filename="sportlab-copia-${date}.json"`);
      sendJson(response, 200, { schema: 1, diary: snapshot.diary });
    } else sendJson(response, 200, snapshot);
    return;
  }
  const method = append ? 'POST' : 'PUT';
  if (pathname === '/api/backup' || request.method !== method) {
    response.writeHead(405, { Allow: append ? 'POST' : pathname === '/api/diary' ? 'GET, PUT' : 'GET' }).end();
    return;
  }
  const origin = httpsOrigin(request) ?? `http://${request.headers.host}`;
  if (request.headers.origin && request.headers.origin !== origin) {
    sendJson(response, 403, { error: 'Origen no permitido' });
    return;
  }
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    sendJson(response, 415, { error: 'Formato no admitido' });
    return;
  }
  const { value, error } = await readJson(request);
  if (error || !value) {
    sendJson(response, error ?? 400, { error: 'Datos del diario no válidos' });
    return;
  }
  if (append) {
    const snapshot = diary.appendSessions(value.sessions);
    if (!snapshot) sendJson(response, 400, { error: 'Sesiones no válidas.' });
    else sendJson(response, 200, snapshot);
    return;
  }
  const result = diary.write(value.revision, value.diary);
  if (result === 'invalid') sendJson(response, 400, { error: 'Datos del diario no válidos' });
  else sendJson(response, result === 'conflict' ? 409 : 200, diary.read());
}

createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'");
  try {
    if (diary) {
      const hostname = new URL(`http://${request.headers.host ?? ''}`).hostname;
      if (hostname !== 'localhost' && !isIP(hostname.replace(/^\[|\]$/g, '')) && !httpsOrigin(request)) {
        response.writeHead(403).end('Abre Sport Lab desde la IP local del NAS.');
        return;
      }
    }
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/api/garmin') {
      await handleGarmin(request, response);
      return;
    }
    if (pathname.startsWith('/api/')) {
      await handleDiary(request, response, pathname);
      return;
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (pathname === '/health') {
      diary?.read();
      response.writeHead(200).end(request.method === 'HEAD' ? undefined : 'OK');
      return;
    }
    if (pathname === '/reconectar') {
      response.writeHead(303, { Location: '/#resumen' }).end();
      return;
    }
    if (pathname === '/sw.js') {
      if (!offlineWorker) {
        response.writeHead(404).end('Página no encontrada');
        return;
      }
      const body = `const shellVersion = ${JSON.stringify(version)};\nconst shellFiles = ${JSON.stringify(offlineFiles)};\n${offlineWorker}`;
      response.writeHead(200, { 'Content-Type': types['.js'] }).end(request.method === 'HEAD' ? undefined : body);
      return;
    }
    const dsmPackageName = /^\/descargas\/(Sport-Lab-\d+\.\d+\.\d+-DSM\.zip)$/.exec(pathname)?.[1];
    if (dsmDownloadEnabled && dsmPackageName) {
      await sendDsmArchive(request, response, dsmPackageName);
      return;
    }
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    const type = types[extname(file)];
    if (!file.startsWith(root + sep) || !type) {
      response.writeHead(404).end('Página no encontrada');
      return;
    }
    let body = await readFile(file);
    if (file === resolve(root, 'index.html')) {
      body = Buffer.from(body.toString('utf8').replace('data-mode="demo"', `data-mode="${mode}"`)
        .replace(/data-version="[^"]*"/, `data-version="${version}"`)
        .replace('data-dsm-download="false"', `data-dsm-download="${dsmDownloadEnabled}"`));
    }
    response.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    if (response.destroyed) return;
    const status = error instanceof URIError ? 400 : error.code === 'ENOENT' ? 404 : 500;
    response.writeHead(status).end(status === 404 ? 'Página no encontrada' : 'Error al cargar la página');
  }
}).listen(port, '0.0.0.0', () => console.log(`Sport Lab v${version} · ${mode} · http://localhost:${port}`));
