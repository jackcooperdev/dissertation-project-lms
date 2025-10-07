// application.js

// External Dependencies
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const cookieParser = require("cookie-parser");
const session = require('express-session');
// Internal Dependencies
//require('./config/passport');

// Routes

// Initialize Express
const app = express();

// Attach Middleware
app.use(cors({origin: '*',credentials:true}));
app.set('trust proxy', 1)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser());
app.set('view engine', 'pug')

// Morgan (Logging)
if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'development' ? 'dev' : 'common'));
}

// Session
app.use(session({
    secret: 'your_strong_secret', // Must be a unique key
    resave: false,
    saveUninitialized: false,
}));




// Add Robots
app.get('/robots.txt',(req,res)=>{
    res.type('text/plain');
    res.send('User-agent: *\nDisallow: /');
})



module.exports = app;