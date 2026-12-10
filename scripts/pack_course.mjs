// Packs the private course viewer data (_private/course + its Chinese translations) into one encrypted file,
// private/course.enc, so the live site can serve it to the owner without the material being readable in the public repo.
// AES-256-GCM over gzip(JSON). The key is COURSE_KEY (base64, 32 bytes): taken from the environment, or from
// _private/course.key, which is created on first run. Put the same value in Vercel as the COURSE_KEY env var.
//
// Usage: node scripts/pack_course.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SRC = '_private/course';
const KEYFILE = '_private/course.key';
const OUT = 'private/course.enc';

if (!fs.existsSync(path.join(SRC, 'index.json'))) { console.error('Run scripts/build_course.mjs first.'); process.exit(1); }
let key = process.env.COURSE_KEY;
if (!key) {
  if (!fs.existsSync(KEYFILE)) { fs.writeFileSync(KEYFILE, crypto.randomBytes(32).toString('base64')); console.log(`Created ${KEYFILE}. Add its contents to Vercel as COURSE_KEY.`); }
  key = fs.readFileSync(KEYFILE, 'utf8').trim();
}
const k = Buffer.from(key, 'base64');
if (k.length !== 32) { console.error('COURSE_KEY must be 32 bytes, base64'); process.exit(1); }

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
fs.writeFileSync(OUT, Buffer.concat([Buffer.from('DBC1'), iv, cipher.getAuthTag(), body]));
console.log(`wrote ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB, ${zhCells} translated cells)`);
