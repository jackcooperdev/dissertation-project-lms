// config/predefinedRoles.js
const predefinedRoles = {};

if (process.env.PREDEFINED_ROLES) {
    process.env.PREDEFINED_ROLES.split(',').forEach(entry => {
        const [email, role] = entry.split(':');
        if (email && role) {
            predefinedRoles[email.trim().toLowerCase()] = role.trim();
        }
    });
}
module.exports = {predefinedRoles};
