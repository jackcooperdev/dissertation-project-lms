const axios = require('axios');

const status = {};
async function pollServices(services,maxRetries){
     for (const [name, url] of Object.entries(services)) {
      try {
          let req_config = {
              method: 'HEAD',
              url: url,
              timeout: 3000,
          }
        const res = await axios(req_config);
        if (res.status === 200) {
            status[name] = "healthy";
        } else {
            status[name] = "unhealthy";
        }
      } catch (error) {
          console.log(error);
        status[name] = (status[name] || 0) + 1;
        if (status[name] > maxRetries)
          console.warn(`[!] ${name} failed ${maxRetries} times — marked offline`);
      }
    }
}


function monitorServices(config) {
  const { services, healthCheckInterval, maxRetries } = config;
  pollServices(services).then(function () {
      console.log('Monitoring Services started');
  });
  setInterval(async () => {
        await pollServices(services,maxRetries);
  }, healthCheckInterval);

  global.proxyStatus = status;
}

module.exports = {monitorServices};