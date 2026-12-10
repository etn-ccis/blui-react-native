import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [archiveArg, platform = 'android', bundleId = 'org.reactjs.native.example.OfflineMap'] = process.argv.slice(2);
if (!archiveArg) throw new Error('Usage: npm run install:archive -- ARCHIVE.pmtiles [android|ios]');

const archive = path.resolve(archiveArg);
if (!fs.existsSync(archive) || !fs.statSync(archive).isFile()) throw new Error(`Archive not found: ${archive}`);
const archiveName = path.basename(archive);
const fd = fs.openSync(archive, 'r');
const header = Buffer.alloc(127);
try {
    if (fs.readSync(fd, header, 0, 127, 0) !== 127 ||
        header.subarray(0, 7).toString('ascii') !== 'PMTiles' || header[7] !== 3) {
        throw new Error('Expected a PMTiles v3 archive.');
    }
} finally {
    fs.closeSync(fd);
}

if (platform === 'android') {
    const devices = spawnSync('adb', ['devices'], { encoding: 'utf8' });
    if (devices.status !== 0 || !/^.*\tdevice\s*$/m.test(devices.stdout)) {
        throw new Error('No Android emulator or device is available. Start it, then run this command again.');
    }
    const push = spawnSync('adb', ['push', archive, `/data/local/tmp/${archiveName}`], { encoding: 'utf8' });
    if (push.status !== 0) throw new Error(push.stderr || 'Unable to push the archive to Android.');

    const copyCommand = `mkdir -p files/offline-map && cp /data/local/tmp/${archiveName.replaceAll("'", "'\\''")} files/offline-map/${archiveName.replaceAll("'", "'\\''")} && rm /data/local/tmp/${archiveName.replaceAll("'", "'\\''")}`;
    const copy = spawnSync('adb', ['shell', 'run-as', 'com.offlinemap', 'sh', '-c', copyCommand], { encoding: 'utf8' });
    if (copy.status !== 0) throw new Error(copy.stderr || 'Unable to copy the archive into app-private storage.');
} else if (platform === 'ios') {
    const container = spawnSync('xcrun', ['simctl', 'get_app_container', 'booted', bundleId, 'data'], { encoding: 'utf8' });
    if (container.status !== 0) throw new Error(container.stderr || 'No iOS simulator app container found. Install and start the app first.');
    const destinationDirectory = path.join(container.stdout.trim(), 'Documents', 'offline-map');
    fs.mkdirSync(destinationDirectory, { recursive: true });
    fs.copyFileSync(archive, path.join(destinationDirectory, archiveName));
} else {
    throw new Error(`Unsupported platform: ${platform}. Use android or ios.`);
}

const configPath = path.resolve('src/offline/devArchive.json');
fs.writeFileSync(configPath, `${JSON.stringify({ filename: archiveName }, null, 4)}\n`);
console.log(`Installed ${archiveName} on the ${platform === 'ios' ? 'iOS simulator' : 'Android device/emulator'}.`);
console.log(`Reload the app; OfflineMap now reads it from app-private device storage.`);
