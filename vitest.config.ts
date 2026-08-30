import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        include: ['tests/**/*.test.ts']
    },
    resolve: {
        alias: {
            '@windy/map': path.resolve(__dirname, 'tests/mocks/windyMock.ts'),
            '@windy/broadcast': path.resolve(__dirname, 'tests/mocks/windyMock.ts'),
            '@windy/fetch': path.resolve(__dirname, 'tests/mocks/windyMock.ts')
        }
    }
});
