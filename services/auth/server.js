// server.js
const mongoose = require('mongoose');
const app = require('./src/app');

const port = process.env.PORT || 4000;

(async () => {
  try {
      app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });


  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
})();
