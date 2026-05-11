import 'dotenv/config';
import bcrypt from 'bcryptjs';
import sql from 'mssql';

const defaultAdmin = {
  email: 'admin@handyworx.com',
  password: 'Admin@123',
  fullName: 'System Admin',
  role: 'Admin',
};

async function seed() {
  const pool = await sql.connect({
    server: process.env.DB_SERVER || 'IT-TECH',
    database: process.env.DB_DATABASE || 'HandyWorxDB',
    user: process.env.DB_USER || 'SQL_Admin',
    password: process.env.DB_PASSWORD || 'P@rtyW0r1d23!89',
    options: {
      encrypt: process.env.DB_ENCRYPT !== 'false',
      trustServerCertificate: process.env.DB_TRUST_CERTIFICATE === 'true',
    },
  });
  const existing = await pool.request()
    .input('email', sql.NVarChar(255), defaultAdmin.email)
    .query('SELECT Id FROM dbo.Users WHERE Email = @email');
  if (existing.recordset.length > 0) {
    console.log('Admin user already exists:', defaultAdmin.email);
    process.exit(0);
    return;
  }
  const hash = await bcrypt.hash(defaultAdmin.password, 10);
  await pool.request()
    .input('email', sql.NVarChar(255), defaultAdmin.email)
    .input('passwordHash', sql.NVarChar(255), hash)
    .input('fullName', sql.NVarChar(255), defaultAdmin.fullName)
    .input('role', sql.NVarChar(20), defaultAdmin.role)
    .query(
      'INSERT INTO dbo.Users (Email, PasswordHash, FullName, Role) VALUES (@email, @passwordHash, @fullName, @role)'
    );
  console.log('Admin user created:', defaultAdmin.email, '/', defaultAdmin.password);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
