import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import selfsigned from 'selfsigned';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 9999;
const DIST_DIR = path.join(__dirname, 'dist');
const CERT_FILE = path.join(__dirname, '.cert.pem');
const KEY_FILE = path.join(__dirname, '.key.pem');

let pems;
if (fs.existsSync(CERT_FILE) && fs.existsSync(KEY_FILE)) {
    pems = {
        cert: fs.readFileSync(CERT_FILE, 'utf8'),
        private: fs.readFileSync(KEY_FILE, 'utf8')
    };
} else {
    console.log('Generating local SSL development certificate for localhost with SAN (Subject Alternative Names)...');
    const attrs = [{ name: 'commonName', value: 'localhost' }];
    const generateFn = selfsigned.generate || selfsigned.default?.generate;
    pems = await generateFn(attrs, {
        days: 365,
        keySize: 2048,
        algorithm: 'sha256',
        extensions: [
            {
                name: 'subjectAltName',
                altNames: [
                    { type: 2, value: 'localhost' },
                    { type: 7, ip: '127.0.0.1' }
                ]
            }
        ]
    });
    fs.writeFileSync(CERT_FILE, pems.cert);
    fs.writeFileSync(KEY_FILE, pems.private);
}

const server = https.createServer({
    key: pems.private,
    cert: pems.cert
}, (req, res) => {
    // Enable CORS & Private Network Access (Chrome/Edge) for Windy.com
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    let reqPath = req.url?.split('?')[0] || '/plugin.js';
    if (reqPath === '/' || reqPath === '') {
        reqPath = '/plugin.js';
    }

    let filePath = path.join(DIST_DIR, reqPath);

    // If package.json is requested, look in project root
    if (reqPath === '/package.json' && !fs.existsSync(filePath)) {
        filePath = path.join(__dirname, 'package.json');
    }

    // If pluginConfig.json is requested
    if (reqPath === '/pluginConfig.json' && !fs.existsSync(filePath)) {
        filePath = path.join(DIST_DIR, 'pluginConfig.json');
    }

    if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end(`File not found: ${reqPath}`);
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    let contentType = 'text/plain';
    if (ext === '.js') contentType = 'application/javascript; charset=utf-8';
    else if (ext === '.json') contentType = 'application/json; charset=utf-8';
    else if (ext === '.css') contentType = 'text/css; charset=utf-8';

    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n================================================================`);
    console.log(`⚓ WEATHERPLANSHIP HTTPS DEV SERVER ACTIVE ON PORT ${PORT}`);
    console.log(`================================================================`);
    console.log(`➜ Plugin URL:  https://localhost:${PORT}/plugin.js`);
    console.log(`➜ Config URL:  https://localhost:${PORT}/pluginConfig.json`);
    console.log(`\n⚠️  LANGKAH PENTING:`);
    console.log(`1. Buka https://localhost:${PORT}/plugin.js di tab browser Anda.`);
    console.log(`2. Klik 'Lanjutan / Advanced' lalu pilih 'Lanjutkan ke localhost (tidak aman)'.`);
    console.log(`3. Buka https://www.windy.com/developer-mode`);
    console.log(`================================================================\n`);
});
