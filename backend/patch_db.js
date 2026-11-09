const fs = require('fs');
let s = fs.readFileSync('database.js', 'utf8');
s = s.replace(
  /async function updateEmergencyContact\(id, data\) \{[\s\S]*?return getEmergencyContactById\(id\);\s*\}/,
  `async function updateEmergencyContact(id, data) {
    const contact = await getEmergencyContactById(id);
    if (!contact) return null;
    const wantPrimary = data.isPrimary === true || data.isPrimary === 1 || data.isPrimary === '1' || data.is_primary === true || data.is_primary === 1 || data.is_primary === '1';
    if (wantPrimary) {
        await runQuery('UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = $1', [contact.user_id]);
    }
    const finalIsPrimary = wantPrimary ? 1 : ((data.isPrimary === false || data.isPrimary === 0 || data.is_primary === false || data.is_primary === 0) ? 0 : contact.is_primary);
    await runQuery(
        'UPDATE emergency_contacts SET name = $1, phone = $2, email = $3, relationship = $4, is_primary = $5 WHERE id = $6',
        [data.name || contact.name, data.phone || contact.phone, data.email !== undefined ? data.email : contact.email, data.relationship !== undefined ? data.relationship : contact.relationship, finalIsPrimary, id]
    );
    return getEmergencyContactById(id);
}`
);
fs.writeFileSync('database.js', s, 'utf8');
fs.writeFileSync('database_pg.js', s, 'utf8');
console.log('Synchronized database.js and database_pg.js with robust primary contact selection');
