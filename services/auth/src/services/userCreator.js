const bcrypt = require("bcryptjs");
const {Types} = require("mongoose");
const user_model = require("../models/accountData");
const localAccount = require("../models/local_login_method");


async function createUser(username, name, email, password, isLocal = true) {
    return new Promise(async (resolve, reject) => {
        try {
            // Hash Password
            const hashedPassword = await bcrypt.hash(password, 12);

            // Check Email

            let foundAccount = await user_model.findByEmail(email)

            if (foundAccount) {
                 reject({code:409,message:'EMAIL_TAKEN'})
                return;
            }

            // Check Username

            if (!username) {
                reject({code:409,message:'USERNAME_TAKEN'})
                return;
            }

            // Create Users Unique ID
            let userInfoID = new Types.ObjectId();
            let userAccountInfoID = new Types.ObjectId();
            let verified = false;
            if (!isLocal) {
                verified = true;
            } else {
                // Create User
                const newLocalUser = new localAccount({
                    _id: userAccountInfoID,
                    account:userInfoID,
                    password: hashedPassword,
                    verified,
                });
                await newLocalUser.save();
            }
            // Create User
            const newUser = new user_model({
                _id: userInfoID,
                username,
                name,
                plainTest:'helloworld',
                plainEmail: email,
            })


            // Save User
            await newUser.save();
            resolve(newUser);
        } catch (e) {
            console.error(e);
            reject(e);
        }
    })
}


module.exports = {createUser}