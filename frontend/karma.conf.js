const path = require('path');

module.exports = function (config) {
  config.set({
    basePath: '',

    frameworks: ['jasmine'],

    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage')
    ],

    client: {
      jasmine: {
        random: false
      }
    },

    jasmineHtmlReporter: {
      suppressAll: true
    },

    coverageReporter: {
      dir: path.join(__dirname, './coverage/frontend-angular'),
      subdir: '.',
      reporters: [
        { type: 'html' },
        { type: 'text-summary' },
        { type: 'lcovonly', file: 'lcov.info' }
      ]
    },

    reporters: ['progress', 'kjhtml', 'coverage'],

    browsers: ['ChromeHeadless'],
    singleRun: true,
    restartOnFileChange: false
  });
};
