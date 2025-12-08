const userModel = require('./userModel');
const roleModel = require('./roleModel');

let User, Role;

function initModels(sequelize) {
  User = userModel(sequelize);
  Role = roleModel(sequelize);
  User.belongsTo(Role, { foreignKey: 'roleId' });
  Role.hasMany(User, { foreignKey: 'roleId' });

  return { User, Role, sequelize };
}

async function syncDatabase(force = false) {
  if (!User || !Role) {
    throw new Error('Models not initialized. Call initModels() first.');
  }
  
  // Sync in order: Role first (since User has foreign key to Role)
  await Role.sync({ force });
  await User.sync({ force });
}

module.exports = {
  initModels,
  syncDatabase,
  get User() {
    console.log('User', User);
    if (!User) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return User;
  },
  get Role() {
    if (!Role) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return Role;
  }
};

