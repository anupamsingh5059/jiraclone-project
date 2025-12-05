require('dotenv').config();
const rounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
module.exports = {
  getSaltRounds: () => rounds
};
