const fs = require('fs');
let s = fs.readFileSync('lib/screens/sos/sos_alert_sent_screen.dart', 'utf8');

// 1. Change initial countdown from 30 to 3
s = s.replace('int _secondsRemaining = 30;', 'int _secondsRemaining = 3;');

// 2. Change progress divisor from 30.0 to 3.0
s = s.replace('final double progress = _secondsRemaining / 30.0;', 'final double progress = _secondsRemaining / 3.0;');

// 3. Update comment labels
s = s.replace('// Compteur 30 secondes pour appel automatique', '// Compteur 3 secondes pour appel automatique');
s = s.replace('// Compteur circulaire : Appel automatique dans 30s', '// Compteur circulaire : Appel automatique dans 3s');
s = s.replace('// Compteur circulaire 30s', '// Compteur circulaire 3s');
s = s.replace('// Boutons d\'actions et compteur 30s', '// Boutons d\'actions et compteur 3s');

fs.writeFileSync('lib/screens/sos/sos_alert_sent_screen.dart', s, 'utf8');
console.log('Done! Countdown changed from 30s to 3s');
