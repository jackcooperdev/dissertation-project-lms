// application.js

// External Dependencies
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const cookieParser = require("cookie-parser");
const session = require('express-session');
const MongoStore = require('connect-mongo');
// Internal Dependencies
const config = require('@shared/config');
const logger = require('@shared/logger');
const responseFormatter = require('./middleware/responseFormatter');
const errorHandler = require('./middleware/errorHandler');
require('./config/passport');

// Routes

const oauthRoute = require('./routes/oauth');
const accountRoute = require('./routes/account');
const wellKnownRoute = require('./routes/well-known');
const {buildConnectionString} = require("@shared/config");

// Initialize Express
const app = express();

// Attach Middleware
app.use(cors({origin: '*',credentials:true}));
app.set('trust proxy', 1)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser());
app.use(responseFormatter)
app.set('view engine', 'pug')

// Morgan (Logging)
if (config.nodeEnv !== 'test') {
    app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'common'));
}

if (process.env.NODE_ENV !== 'development') {
    app.use(session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: buildConnectionString('lms-keystore'),
            ttl: 14 * 24 * 60 * 60,
        }),
        cookie: {
            sameSite: 'lax',
            maxAge: 1000 * 60 * 60 * 24 * 14,
            secure: process.env.NODE_ENV === 'production',
        }
    }));
} else {
    app.use(session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            sameSite: 'lax',
            maxAge: 60000,
            secure: process.env.NODE_ENV === 'production',
        }
    }));
}



// Add Robots
app.get('/robots.txt',(req,res)=>{
    res.type('text/plain');
    res.send('User-agent: *\nDisallow: /');
})

app.get('/', (req, res) => {
    res.sendStatus(200);
})

app.get('/api/hello', (req, res) => {
    res.json({message:'hello'});
})

app.use('/api/oauth', oauthRoute)
app.use('/api/account', accountRoute)
app.use('/.well-known', wellKnownRoute)

module.exports = app;