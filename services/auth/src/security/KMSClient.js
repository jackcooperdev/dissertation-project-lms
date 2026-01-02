const { KMSClient } = require("@aws-sdk/client-kms");

let kms;

function getKMS() {
  if (!kms) {
    kms = new KMSClient({
      region: process.env.AWS_REGION,
    });
  }
  return kms;
}

module.exports = { getKMS };
