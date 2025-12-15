const vaultFactory = require('node-vault');

let vaultClient = null;
let initPromise = null;

async function initVault() {
  // If already initialized, return it immediately
    console.log(process.env.VAULT_URL)
    console.log(process.env.VAULT_ROLE_ID)
    console.log(process.env.VAULT_ROLE_SECRET)
  if (vaultClient) return vaultClient;

  // If initialization is in progress, return the same promise
  if (initPromise) return initPromise;

  // Otherwise, begin initialization
  initPromise = (async () => {
    const vault = vaultFactory({
      endpoint: process.env.VAULT_URL,
    });
    console.log(process.env.VAULT_ROLE_ID);
    const result = await vault.approleLogin({
      role_id: process.env.VAULT_ROLE_ID,
      secret_id: process.env.VAULT_ROLE_SECRET,
    });

    vault.token = result.auth.client_token;
    vaultClient = vault;
    return vaultClient;
  })();

  return initPromise;
}

module.exports = { initVault };
