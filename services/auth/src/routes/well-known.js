//well-known.js
// External Dependencies
const express = require('express');

// Internal Dependencies
const {getAllJWKS} = require("../services/jwtHandler");

// Create Router
const router = express.Router();

router.get('/jwks.json', async (req, res) => {
    res.set('Cache-Control', 'public, max-age=300, must-revalidate');
    res.json(await getAllJWKS());
})

router.get('/openid-configuration', (req, res) => {
    res.json({
        issuer: process.env.AUTH_ISSUER,
        jwks_uri: `${process.env.AUTH_ISSUER}/.well-known/jwks.json`,
        id_token_signing_alg_values_supported: ['RS256'],
        subject_types_supported: ['public'],
        response_types_supported: ['token', 'id_token'],
    });
});


// Export Router
module.exports = router;