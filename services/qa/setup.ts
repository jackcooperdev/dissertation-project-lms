import { beforeAll } from 'vitest'

// Force test mode globally
beforeAll(() => {
  process.env.NODE_ENV = 'test'
  process.env.MONGO_INITIAL_STRING = 'mongodb://mock'
})
