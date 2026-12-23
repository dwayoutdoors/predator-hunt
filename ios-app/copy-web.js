// Copies the game from the top of this project into www/, which is what goes inside the app.
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '..'), to = path.join(__dirname, 'www');
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to);
for (const f of ['index.html', 'game.js', 'animals.js', 'manifest.webmanifest', 'img', 'fonts']) fs.cpSync(path.join(from, f), path.join(to, f), { recursive: true });
// The app already holds every file, so it doesn't need the website's offline helper.
const page = path.join(to, 'index.html'), html = fs.readFileSync(page, 'utf8');
const out = html.replace(/<script>if\('serviceWorker'.*?<\/script>/, '');
if (out === html) throw new Error('Offline helper line not found in index.html');
fs.writeFileSync(page, out);
