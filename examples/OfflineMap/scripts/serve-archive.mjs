import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const [file, port = '8082', host = '127.0.0.1'] = process.argv.slice(2);
if (!file || !/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('Usage: node scripts/serve-archive.mjs ARCHIVE.pmtiles [PORT=8082] [HOST=127.0.0.1]');
}
const archive = path.resolve(file);
if (!fs.statSync(archive).isFile()) throw new Error('Archive must be a file.');
const archivePath = `/${encodeURIComponent(path.basename(archive))}`;
const server = http.createServer((request, response) => {
    if (request.url !== archivePath) {
        response.writeHead(404).end();
        return;
    }
    if (request.method !== 'GET') {
        response.writeHead(405, { Allow: 'GET' }).end();
        return;
    }
    let stat;
    try {
        stat = fs.statSync(archive);
    } catch (error) {
        console.error('Unable to access archive:', error);
        response.writeHead(500).end();
        return;
    }
    const match = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range ?? '');
    const start = Number(match?.[1]);
    const end = Math.min(Number(match?.[2]), stat.size - 1);
    if (!match || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
        start < 0 || start >= stat.size || end < start) {
        response.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end();
        return;
    }
    response.writeHead(206, {
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': end - start + 1,
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'no-store',
        ETag: `"${stat.size}-${stat.mtimeMs}"`,
    });
    const stream = fs.createReadStream(archive, { start, end });
    stream.on('error', (error) => {
        console.error('Unable to read archive range:', error);
        response.destroy(error);
    });
    response.on('close', () => stream.destroy());
    stream.pipe(response);
});
server.on('error', (error) => {
    console.error('Archive server failed:', error);
    process.exitCode = 1;
});
server.listen(Number(port), host, () => {
    console.log(`Serving ${archive} at http://${host}:${port}${archivePath} (range reads only).`);
});
