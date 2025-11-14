const {generateKeyPair} = require('jose');
const {exportJWK, importJWK, SignJWT} = require('jose');
const {v4: uuid} = require('uuid');
const jwtHandler = require('../models/jwt_signer')
const {initVault} = require("../classes/vaultClient");
const {decryptDEK, decryptRandomized} = require("../utils/dataEncryption");
// configurable timings
const ACCESS_TOKEN_TTL_SEC = 15 * 60;      // 15m
const ROTATION_GRACE_SEC = ACCESS_TOKEN_TTL_SEC + 60; // keep old keys at least this long

async function loadStore(friendly = 'main_keys') {
    const selectedStore = await jwtHandler.findOne({ friendly }, { projection: { keys: 1 } });
    if (!selectedStore) {
        let newKeyStore = new jwtHandler({
            friendly,
            activeKid: null, keys: []
        })

        return await newKeyStore.save();
    }
    return selectedStore;
}


async function saveStore(store) {
    await store.save();
}


async function createRsaJwk() {
    const {privateKey, publicKey} = await generateKeyPair('RS256', {modulusLength: 2048, extractable: true});
    const priv = await exportJWK(privateKey);
    const pub = await exportJWK(publicKey);

    const kid = new Date().toISOString().slice(0, 10) + ':' + uuid();

    const createdAt = Date.now();

    Object.assign(priv, {kid, use: 'sig', alg: 'RS256', kty: 'RSA', createdAt: createdAt});
    Object.assign(pub, {kid, use: 'sig', alg: 'RS256', kty: 'RSA', createdAt: createdAt});

    return {kid, privateJwk: priv, publicJwk: pub};
}


async function initIfEmpty(friendly = 'main_keys') {
    const store = await loadStore(friendly);
    if (!store.activeKid) {
        const pair = await createRsaJwk();
        store.activeKid = pair.kid;
        store.keys.push({
            kid: pair.kid,
            publicJwk: pair.publicJwk,
            retiredAt: null,
            plainPrivateJwk: pair.privateJwk
        });
        await saveStore(store);
    }
}

async function getStore(friendly = 'main_keys') {
    return await loadStore(friendly);
}


async function getActiveKey(friendly = 'main_keys') {
    const s = await getStore(friendly);
    const rec = s.keys.find(k => k.kid === s.activeKid);
    if (!rec) throw new Error('No active signing key');

    const vault = await initVault();
    const DATA_KEY = await decryptDEK(rec.dataKeyEncrypted, vault, 'jwt-signer');
    rec.privateJwk_dec = JSON.parse(decryptRandomized(rec.privateJwk, DATA_KEY));
    console.log(rec.privateJwk_dec);
    return rec;
}


async function getJWKS(friendly = 'main_keys') {
    const s = await getStore(friendly);
    return {
        keys: s.keys.map(k => {
            const {kid, publicJwk} = k;
            const {kty, n, e, alg, use} = publicJwk;
            return {kid, kty, n, e, alg, use};
        })
    };
}

async function getAllJWKS() {
    const stores = await jwtHandler.find({}, '+keys.publicJwk');
    // Flatten all keys into one array, annotate with group if you want
    let keys = [];
    for (const store of stores) {
        for (const k of store.keys) {
            const {kid, publicJwk} = k;
            const {kty, n, e, alg, use} = publicJwk;
            keys.push({kid, kty, n, e, alg, use, group: store.friendly});
        }
    }
    return {keys};
}


async function rotateKeys(friendly = 'main_keys') {
    const s = await getStore(friendly);
    // mark current active as retired
    const current = s.keys.find(k => k.kid === s.activeKid);
    if (current && !current.retiredAt) current.retiredAt = Date.now();

    // create & activate a new pair
    const pair = await createRsaJwk();
    s.activeKid = pair.kid;
    s.keys.push({
        kid: pair.kid,
        privateJwk: pair.privateJwk,
        publicJwk: pair.publicJwk,
        retiredAt: null
    });

    await saveStore(s);
}

async function pruneOldKeys(friendly = 'main_keys') {
    const s = await getStore(friendly);
    const now = Date.now();
    const keep = s.keys.filter(k => {
        if (k.kid === s.activeKid) return true;
        if (!k.retiredAt) return true;
        const ageSec = (now - k.retiredAt) / 1000;
        return ageSec < ROTATION_GRACE_SEC;
    });
    if (keep.length !== s.keys.length) {
        s.keys = keep;
        await saveStore(s);
    }
}


async function signJwt(payload, {friendly = 'main_keys', expiresInSec = ACCESS_TOKEN_TTL_SEC, aud, iss, sub}) {
    const now = Math.floor(Date.now() / 1000);

    if (process.env.NODE_ENV === 'test') {
        // Use a static HS256 secret for testing
        const secret = new TextEncoder().encode(process.env.TEST_JWT_SECRET || 'test-secret');

        return await new SignJWT(payload)
            .setProtectedHeader({alg: 'HS256'})
            .setIssuedAt(now)
            .setIssuer(iss)
            .setAudience(aud)
            .setSubject(sub)
            .setExpirationTime(now + expiresInSec)
            .sign(secret);
    } else {
        // Production / dev: sign with RS256 key
        const {privateJwk_dec, kid} = await getActiveKey(friendly);
        console.log(privateJwk_dec);
        const key = await importJWK(privateJwk_dec, 'RS256');
        return await new SignJWT(payload)
            .setProtectedHeader({alg: 'RS256', kid})
            .setIssuedAt(now)
            .setIssuer(iss)
            .setAudience(aud)
            .setSubject(sub)
            .setExpirationTime(now + expiresInSec)
            .sign(key);
    }
}



module.exports = {
    initIfEmpty,
    getJWKS,
    rotateKeys,
    pruneOldKeys,
    signJwt,
    getAllJWKS,
    ACCESS_TOKEN_TTL_SEC
};