import { readFile, realpath, stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = fileURLToPath(new URL('../public', import.meta.url));
const data = JSON.parse(await readFile(new URL('../src/data/trip-data.json', import.meta.url), 'utf8'));
const photos = data.stops.flatMap(stop => stop.photos);
const files = new Set();
const errors = [];

async function verify(url, field) {
  try {
    if (typeof url !== 'string' || !url || /^(\/|\w+:)|[\\?#]/.test(url) || url.split('/').includes('..')) {
      throw new Error('需要 public/ 内的相对文件路径');
    }
    const path = await realpath(resolve(publicDir, url));
    if (!path.startsWith((await realpath(publicDir)) + sep) || !(await stat(path)).isFile()) {
      throw new Error('不是 public/ 内的文件');
    }
    files.add(path);
  } catch (error) {
    errors.push(`${field}: ${url} — ${error.message}`);
  }
}

for (const photo of photos) {
  await verify(photo.fullUrl, photo.id + '.fullUrl');
  await verify(photo.thumbUrl, photo.id + '.thumbUrl');
}
const photoFiles = files.size;
await verify(data.meta.heroPhotoUrl, 'meta.heroPhotoUrl');
if (errors.length) {
  console.error('照片资源校验失败：\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`已校验 ${photoFiles} 个照片文件（${photos.length} 张照片的高清图与缩略图）及封面。`);
}
