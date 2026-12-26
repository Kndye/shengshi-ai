// Parse classic scripts without executing any application code. No npm install.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const cwd = path.resolve(__dirname, '..');
const sources = execFileSync('git', ['ls-files', '-z', '--', 'static/*.js'],
  { cwd, encoding: 'utf8' }).split('\0').filter(Boolean);
if (!sources.length) throw new Error('No tracked static JS found');
for (const filename of sources) {
  new vm.Script(fs.readFileSync(path.join(cwd, filename), 'utf8'), {filename});
}
console.log('OK: ' + sources.length + ' classic JS files parsed.');
