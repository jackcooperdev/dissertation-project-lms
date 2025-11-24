const {predefinedRoles} = require("../config/predefinedRoles");
const LocalAccount = require("../models/local_login_method");

async function upgradeRoles(user, overrideEmail) {
    let email;
    if (!user.email) {
        email = overrideEmail;
    } else {
        email = user.email;
    }
    const predefinedRole = predefinedRoles[email];

    // Handle Local Accounts
    let localAccount = await LocalAccount.findOne({account: user._id});

    if (localAccount) {
        if (predefinedRole && user.role !== predefinedRole) {
            user.role = predefinedRole;
            user.tokenVersion += 1; // Force old tokens invalid
            await user.save();
        }

    }

    return user;
}


module.exports = {upgradeRoles}