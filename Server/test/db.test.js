const test = require('node:test');
const assert = require('node:assert/strict');
const { getConnectionDetails } = require('../db');

const databaseEnvironmentKeys = [
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
    'DB_SSL_CA',
    'DB_SSL_CA_PATH',
];

const withDatabaseEnvironment = async (values, callback) => {
    const originalValues = Object.fromEntries(
        databaseEnvironmentKeys.map((key) => [key, process.env[key]])
    );

    databaseEnvironmentKeys.forEach((key) => {
        delete process.env[key];
    });
    Object.assign(process.env, values);

    try {
        await callback();
    } finally {
        databaseEnvironmentKeys.forEach((key) => {
            delete process.env[key];
            if (originalValues[key] !== undefined) {
                process.env[key] = originalValues[key];
            }
        });
    }
};

test('uses the configured defaults and date handling', async () => {
    await withDatabaseEnvironment({}, () => {
        const details = getConnectionDetails();

        assert.equal(details.host, 'localhost');
        assert.equal(details.port, 3306);
        assert.equal(details.timezone, '+05:30');
        assert.deepEqual(details.dateStrings, ['DATE']);
        assert.equal(details.ssl, undefined);
    });
});

test('applies non-empty environment overrides and parses the port', async () => {
    await withDatabaseEnvironment({
        DB_HOST: 'db.example.test',
        DB_PORT: '4406',
        DB_NAME: 'retail_test',
        DB_USER: 'retail_user',
        DB_PASSWORD: 'test-password',
    }, () => {
        const details = getConnectionDetails();

        assert.equal(details.host, 'db.example.test');
        assert.equal(details.port, 4406);
        assert.equal(details.database, 'retail_test');
        assert.equal(details.user, 'retail_user');
        assert.equal(details.password, 'test-password');
    });
});

test('uses inline CA content for verified TLS when no CA path is set', async () => {
    await withDatabaseEnvironment({ DB_SSL_CA: 'test-ca-certificate' }, () => {
        const details = getConnectionDetails();

        assert.deepEqual(details.ssl, {
            ca: 'test-ca-certificate',
            rejectUnauthorized: true,
        });
    });
});
