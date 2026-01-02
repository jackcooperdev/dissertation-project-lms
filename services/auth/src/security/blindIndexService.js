const { GenerateMacCommand } = require("@aws-sdk/client-kms");
const { getKMS } = require("./kmsClient");

async function computeBlindIndex(value) {
  const kms = getKMS();

  const res = await kms.send(
    new GenerateMacCommand({
      KeyId: process.env.KMS_HMAC_KEY_ID,
      Message: Buffer.from(value.toLowerCase()),
      MacAlgorithm: "HMAC_SHA_256",
    })
  );

  return Buffer.from(res.Mac).toString("hex");
}

module.exports = { computeBlindIndex };
