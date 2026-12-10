// Packs the private course viewer data (_private/course + its Chinese translations) into one encrypted file,
// private/course.enc, so the live site can serve it to signed-in visitors without the material being readable
// in the public repo. AES-256-GCM over gzip(JSON); the key is derived with scrypt (memory-hard, ~0.3 s per try)
// from COURSE_KEY, the sign-in password: taken from the environment, or from _private/course.key.
// The live site needs the same COURSE_KEY env var (plus COURSE_ALLOWED_LOGINS for the username).
//
// Usage: node scripts/pack_course.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SRC = '_private/course';
const KEYFILE = '_private/course.key';
const OUT = 'private/course.enc';
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

if (!fs.existsSync(path.join(SRC, 'index.json'))) { console.error('Run scripts/build_course.mjs first.'); process.exit(1); }
const pass = (process.env.COURSE_KEY || (fs.existsSync(KEYFILE) ? fs.readFileSync(KEYFILE, 'utf8') : '')).trim();
if (!pass) { console.error(`Set COURSE_KEY or write the password to ${KEYFILE}`); process.exit(1); }
const salt = crypto.randomBytes(16);
const k = crypto.scryptSync(pass, salt, 32, SCRYPT);

const index = JSON.parse(fs.readFileSync(path.join(SRC, 'index.json'), 'utf8'));
const courses = {};
let zhCells = 0;
for (const c of index.courses) {
  const data = JSON.parse(fs.readFileSync(path.join(SRC, `course-${c.id}.json`), 'utf8'));
  for (const f of data.files) {
    const zf = path.join(SRC, 'zh', c.id, `${f.id}.json`);
    if (!fs.existsSync(zf)) continue;
    const tr = JSON.parse(fs.readFileSync(zf, 'utf8')).cells || {};
    for (const [i, z] of Object.entries(tr)) if (f.cells[Number(i)]) { f.cells[Number(i)].zh = z; zhCells++; }
  }
  courses[c.id] = data;
}
const plain = zlib.gzipSync(Buffer.from(JSON.stringify({ index, courses })));
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', k, iv);
const body = Buffer.concat([cipher.update(plain), cipher.final()]);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([Buffer.from('DBC2'), salt, iv, cipher.getAuthTag(), body]));
console.log(`wrote ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB, ${zhCells} translated cells)`);
