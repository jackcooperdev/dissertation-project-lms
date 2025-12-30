const vaultFactory = require("node-vault");

let vaultClient = null;
let initPromise = null;

async function initVault() {
  if (vaultClient) return vaultClient;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const bootstrapVault = vaultFactory({
      endpoint: process.env.VAULT_URL,
      token: process.env.VAULT_BOOTSTRAP_TOKEN,
    });
    console.log(process.env.VAULT_URL);
    console.log(process.env.VAULT_BOOTSTRAP_TOKEN);
    const ROLE_NAME = 'my-api-role';

    const {
      data: { role_id },
    } = await bootstrapVault.read(
      `auth/approle/role/${ROLE_NAME}/role-id`
    );

    const {
      data: { secret_id },
    } = await bootstrapVault.write(
      `auth/approle/role/${ROLE_NAME}/secret-id`,
      {
        ttl: "15m",
        num_uses: 1,
      }
    );

    const login = await bootstrapVault.write("auth/approle/login", {
      role_id,
      secret_id,
    });

    const vault = vaultFactory({
      endpoint: process.env.VAULT_URL,
      token: login.auth.client_token,
    });

    vaultClient = vault;
    return vaultClient;
  })();

  return initPromise;
}

module.exports = { initVault };
