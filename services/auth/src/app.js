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

// Session
if (config.nodeEnv !== 'development') {

    app.use(session({
        secret: config.sessionSecret,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: config.db,
            ttl: 14 * 24 * 60 * 60,
        }),
        cookie: {
            sameSite: 'lax',
            maxAge: 1000 * 60 * 60 * 24 * 14,
            secure: config.nodeEnv === 'production',
        }
    }));
} else {
    logger.info('Using Development Settings for Session');
    app.use(session({
        secret: config.sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            sameSite: 'lax',
            maxAge: 60000,
            secure: config.nodeEnv === 'production',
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

app.use('/api/oauth', oauthRoute)

module.exports = app;