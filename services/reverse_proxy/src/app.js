// External Dependencies
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const axios = require('axios')
const fs = require('fs');
const config = require('@shared/config');
const path = require('path');
const {monitorServices} = require("./controllers/service-monitor");
//require('./config/passport');

// Routes

// Initialize Express
const app = express();

// Attach Middleware
app.use(cors({origin: '*', credentials: true}));
app.set('trust proxy', 1)
app.use(express.json({limit: '50mb'}));
app.use(express.urlencoded({extended: true}))
app.set('view engine', 'pug')

// Morgan (Logging)
if (config.nodeEnv !== 'test') {
    app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'common'));
}
// Add Robots
app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send('User-agent: *\nDisallow: /');
})

let routePath = "routes.json";

if (config.nodeEnv === 'development') {
    routePath = "routes-development.json";
}

let routesFile = path.join(__dirname, routePath);

let routeConfig = JSON.parse(fs.readFileSync(routesFile, "utf8"));

app.get('/discover', (req, res) => {
    res.json({availableServices: Object.keys(routeConfig.services)})
})

app.get("/status", (req, res) => {
    res.json({
        timestamp: new Date().toISOString(),
        health: global.proxyStatus
    });
});

app.get('/.well-known/jwks.json', async(req, res) => {
    try {
         const base = routeConfig.services['auth'];
         const targetUrl = `${base}/.well-known/jwks.json`;
        let req_config = {
            method: 'GET',
            headers: {"Content-Type": "application/json"},
            data: ["GET", "HEAD"].includes(req.method)
                ? undefined
                : JSON.stringify(req.body),
            url: targetUrl,
        }
        const response = await axios(req_config);
        console.log(response.status);
        const data = await response.data;
        res.status(response.status).json(data);
    } catch (err) {
        res.status(err.status).json(err.response.data);
    }
})

app.get('/.well-known/openid-configuration', async(req, res) => {
    try {
         const base = routeConfig.services['auth'];
         const targetUrl = `${base}/.well-known/openid-configuration`;
        let req_config = {
            method: 'GET',
            headers: {"Content-Type": "application/json"},
            data: ["GET", "HEAD"].includes(req.method)
                ? undefined
                : JSON.stringify(req.body),
            url: targetUrl,
        }
        const response = await axios(req_config);
        console.log(response.status);
        const data = await response.data;
        res.status(response.status).json(data);
    } catch (err) {
        res.status(err.status).json(err.response.data);
    }
})


app.all(/^\/api\/([^/]+)\/?(.*)?$/, async (req, res) => {
  const service = req.params[0];
  const subpath = req.params[1] || "";
  const base = routeConfig.services[service];

  if (!base) {
    return res.status(404).json({ error: `Service ${service} not found` });
  }

  const health = global.proxyStatus[service]?.status || "unknown";
  if (health === "offline") {
    return res.status(503).json({ error: `${service} temporarily unavailable` });
  }

  const targetUrl = new URL(subpath || "", base);
  for (const [key, value] of Object.entries(req.query)) {
    targetUrl.searchParams.append(key, value);
  }

  try {
    const isMultipart =
      req.headers["content-type"]?.startsWith("multipart/form-data");

    // ⛔ DO NOT forward content-length / encoding
    const {
      "content-length": _cl,
      "transfer-encoding": _te,
      ...headers
    } = req.headers;

    const axiosConfig = {
      method: req.method,
      url: targetUrl.toString(),
      headers,
      responseType: "stream",
      validateStatus: () => true,
    };

    if (!["GET", "HEAD"].includes(req.method)) {
      if (isMultipart) {
        // Stream raw request
        axiosConfig.data = req;
      } else {
        // JSON
        axiosConfig.headers["content-type"] = "application/json";
        axiosConfig.data = JSON.stringify(req.body);
      }
    }

    const response = await axios(axiosConfig);

    res.status(response.status);
    for (const [key, value] of Object.entries(response.headers)) {
      if (key.toLowerCase() !== "transfer-encoding") {
        res.setHeader(key, value);
      }
    }

    response.data.pipe(res);

  } catch (err) {
    console.error(`Error contacting ${service}:`, err.message);
    res.status(500).json({ error: "Proxy error" });
  }
});



/*app.all(/^\/(?!api)(.*)?$/, async (req, res) => {
  const frontendUrl = routeConfig.services.frontend || "http://frontend:80";
  const subpath = req.params[0] || "";
  const targetUrl = new URL(subpath, frontendUrl);

  try {
    const response = await axios({
      method: req.method,
      url: targetUrl.toString(),
      headers: req.headers,
      responseType: "stream",
    });

    for (const [key, value] of Object.entries(response.headers)) {
      res.setHeader(key, value);
    }

    res.status(response.status);
    response.data.pipe(res);
  } catch (err) {
    console.error("Error contacting frontend:", err.message);

    if (err.response) {
      res.status(err.response.status).send(err.response.statusText);
    } else {
      res.status(502).send("Frontend unavailable");
    }
  }
});*/

monitorServices(routeConfig)

module.exports = app;
