import {InfoModel} from "../domain/models/Info.js";

export class ConfigService {


    async checkSystem() {
        console.log('Checking System...');
        let systemConfigExists = await InfoModel.findOne({});

        if (!systemConfigExists) {
            console.log('No system config found, creating default config...');
            let {ADMIN_ACCOUNTS,APP_NAME,REQUIRE_VERIFICATION,ALLOWED_DOMAINS } = process.env;

            const defaultConfig = new InfoModel({
                name: APP_NAME || 'Default LMS',
                allowed_domains: ALLOWED_DOMAINS ? ALLOWED_DOMAINS.split(",") : [],
                admin_accounts: ADMIN_ACCOUNTS ? ADMIN_ACCOUNTS.split(",") : [],
                require_verification: REQUIRE_VERIFICATION === 'yes'
            });
            await defaultConfig.save();
            console.log('Default system config created.');
            return defaultConfig;
        } else {
            console.log('System config already exists.');
        }
    }

    async getSystem(isPublic: boolean = true) {
        let select = ""
        if (isPublic) {
            select = "-admin_accounts -allowed_domains"
        }
        let systemConfigExists = await InfoModel.findOne({}).select(select);
        if (!systemConfigExists) {
             // @ts-ignore
            systemConfigExists = await this.checkSystem();
        }

        return systemConfigExists;
    }
}