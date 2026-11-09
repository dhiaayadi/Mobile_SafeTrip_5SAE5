const fs = require('fs');
const lines = fs.readFileSync('server.js', 'utf8').split('\n');

const sosStart = lines.findIndex(l => l.includes("app.post('/api/sos/alert'"));
const sosEnd = lines.findIndex(l => l.includes("app.get('/api/sos/alerts'"));
console.log('sosStart line:', sosStart + 1, 'sosEnd line:', sosEnd + 1);

const shareStart = lines.findIndex(l => l.includes("app.post('/api/location/share'"));
const shareEnd = lines.findIndex(l => l.includes("app.put('/api/location/share/:id/stop'"));
console.log('shareStart line:', shareStart + 1, 'shareEnd line:', shareEnd + 1);
