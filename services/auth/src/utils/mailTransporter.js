const fs = require('fs');
const nodemailer = require('nodemailer');
const path = require('path');


const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: process.env.MAIL_SECURE === 'true', // true for 465, false for other ports,
    auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
    },
});


exports.sendEmail = async (email, username, template, subject, message, params, html) => {
    return new Promise(async (resolve, reject) => {
        try {
            if (template) {
                let templateData = fs.readFileSync(path.join(__dirname,'../assets/templates/' + template + '.html')).toString();
                html = templateData
                    .replace(/{{username}}/g, username)
                    .replace(/{{subject}}/g, subject)
                    .replace(/{{message}}/g, message)

                for (let param in params) {
                    const regex = new RegExp(`{{${param}}}`, 'g');
                    html = html.replace(regex, params[param]);
                }
            }

            let email_content = 'Please View In HTML'
            const info = await transporter.sendMail({
                from: `"LMS Support" <do-not-reply@lansolo.cloud>`,
                to: email,
                subject: subject,
                text: email_content, // plain‑text body
                html: html, // HTML body,
                replyTo: 'do-not-reply@lansolo.cloud'
            });
            resolve(info.messageId);
        } catch (error) {
            reject(error);
        }
    })

}