const fs = require('fs');
const lines = fs.readFileSync('server.js', 'utf8').split('\n');
console.log('--- SOS END ---');
console.log(lines.slice(535, 545).join('\n'));
console.log('--- SHARE END ---');
console.log(lines.slice(795, 803).join('\n'));
