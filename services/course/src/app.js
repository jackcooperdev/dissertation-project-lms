// application.js

// External Dependencies
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const cookieParser = require("cookie-parser");
// Internal Dependencies
const { nodeEnv} = require('@shared/config');
const logger = require('@shared/logger');
const {responseFormatter} = require('@shared/middleware');

// Routes
const courseRoute = require('./routes/course');
// Initialize Express
const app = express();

// Attach Middleware
app.use(cors({origin: '*',credentials:true}));
app.set('trust proxy', 1)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser());
app.use(responseFormatter)


// Morgan (Logging)
if (nodeEnv !== 'test') {
    app.use(morgan(nodeEnv === 'development' ? 'dev' : 'common'));
}


// Add Robots
app.get('/robots.txt',(req,res)=>{
    res.type('text/plain');
    res.send('User-agent: *\nDisallow: /');
})

app.get('/api/hello', (req, res) => {
    res.json({message:'hello'});
})

app.use('/', courseRoute);

module.exports = app;