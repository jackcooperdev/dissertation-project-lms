import { defineConfig } from 'vitest/config'
import {resolve} from "path";
import * as path from "node:path";

export default defineConfig({
   root: resolve(__dirname, '../..'), resolve: {
    alias: {
      "@auth": path.resolve(__dirname, "../auth/src/services")
    }
  },

  test: {

    include: ['services/qa/unit/**/*.test.ts'],

    coverage: {
      enabled: true,
      provider: 'v8',
      reportsDirectory: 'services/qa/coverage/unit',
      reporter: ['text', 'html'],

      include: [
        'services/**/src/services/**',
        'services/**/src/rules/**',
        'packages/middleware/**',
        'packages/logger/**'
      ],

      exclude: [
        '**/node_modules/**',
        '**/routes/**',
        '**/controllers/**',
        '**/models/**',
        '**/config/**',
        '**/dbConnections.js',
        '**/*.api.*',
        '**/*.ui.*'
      ]
    }
  }
})
