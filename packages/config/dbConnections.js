const mongoose = require('mongoose')

// Database Access
function buildConnectionString(dbName) {
  return `${process.env.MONGO_INITIAL_STRING}/${dbName}?appName=Cluster0`
}

let keyVaultConn = null
let appDbConn = null
function createMockModel() {
  return {
    findOne: async () => null,
    find: async () => [],
    save: async () => {},
    select() {
      return this
    },
    populate() {
      return this
    },
    lean() {
      return this
    }
  }
}

function createMockConnection() {
  return {
    model: () => {
      return createMockModel()
    }
  }
}


function getConnections() {
  if (process.env.NODE_ENV === 'test') {
    return {
      keyVaultConn: createMockConnection(),
      appDbConn: createMockConnection(),
    }
  }

  if (!keyVaultConn || !appDbConn) {
    keyVaultConn = mongoose.createConnection(buildConnectionString('lms-keystore'))
    appDbConn = mongoose.createConnection(buildConnectionString('csc3002-lms'))
  }

  return { keyVaultConn, appDbConn }
}

module.exports = getConnections()
