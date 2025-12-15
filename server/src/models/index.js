const userModel = require('./userModel');
const roleModel = require('./roleModel');
const projectModel = require('./projectModel');

let User, Role, Project;

function initModels(sequelize) {
  User = userModel(sequelize);
  Role = roleModel(sequelize);
  Project = projectModel(sequelize);
  
  User.belongsTo(Role, { foreignKey: 'roleId' });
  Role.hasMany(User, { foreignKey: 'roleId' });
  
  Project.belongsTo(User, { foreignKey: 'projectLeadId', as: 'projectLead' });
  User.hasMany(Project, { foreignKey: 'projectLeadId', as: 'ledProjects' });

  return { User, Role, Project, sequelize };
}

async function syncDatabase(force = false) {
  if (!User || !Role || !Project) {
    throw new Error('Models not initialized. Call initModels() first.');
  }
  
  // Sync in order: Role first, then User, then Project
  await Role.sync({ force });
  await User.sync({ force });
  await Project.sync({ force });
}

module.exports = {
  initModels,
  syncDatabase,
  get User() {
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
  },
  get Project() {
    if (!Project) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return Project;
  }
};

