import {defineConfig} from 'vitest/config'
import {resolve} from 'path'

// @ts-ignore
export default defineConfig({
    // 👇 Repo root
    root: resolve(__dirname, '../..'),

    test: {
        globals: true,
        environment: 'node',
        setupFiles: ['services/qa/setup.ts'],

        // Tests still live in services/qa
        include: [
            'services/qa/unit/*.test.ts',
            'services/qa/api/*.test.ts'
        ],

        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            reportsDirectory: 'services/qa/coverage',

            include: [
                'services/auth/src/**/*.js',
                'services/content/src/**/*.js',
                'services/course/src/**/*.js',
                'services/course-content/src/**/*.js',
                'packages/middleware/**/*.js',


            ],


            exclude: [
                '**/node_modules/**',
                'services/*/src/app.js',
                '**/*.test.*',
                '**/dist/**',
                '**/coverage/**'
            ],
            //@ts-ignore
            all: true
        }
    }
})
