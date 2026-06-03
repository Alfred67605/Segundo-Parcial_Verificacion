export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432', 10),
    username: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    name:
      process.env.NODE_ENV === 'test'
        ? process.env.DATABASE_TEST_NAME || 'products_test_db'
        : process.env.DATABASE_NAME,
  },
});
