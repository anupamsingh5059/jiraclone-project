const userModel = require('./userModel');
const roleModel = require('./roleModel');
const projectModel = require('./projectModel');
const taskModel = require('./taskModel');

let User, Role, Project, Task;

function initModels(sequelize) {
  User = userModel(sequelize);
  Role = roleModel(sequelize);
  Project = projectModel(sequelize);
  Task = taskModel(sequelize);
  
  User.belongsTo(Role, { foreignKey: 'roleId' });
  Role.hasMany(User, { foreignKey: 'roleId' });
  
  Project.belongsTo(User, { foreignKey: 'projectLeadId', as: 'projectLead' });
  User.hasMany(Project, { foreignKey: 'projectLeadId', as: 'ledProjects' });
  
  Task.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
  Project.hasMany(Task, { foreignKey: 'projectId', as: 'tasks' });
  
  Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });
  User.hasMany(Task, { foreignKey: 'assigneeId', as: 'assignedTasks' });
  
  Task.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });
  User.hasMany(Task, { foreignKey: 'createdById', as: 'createdTasks' });

  return { User, Role, Project, Task, sequelize };
}

async function syncDatabase(force = false) {
  if (!User || !Role || !Project || !Task) {
    throw new Error('Models not initialized. Call initModels() first.');
  }
  
  // Sync in order: Role first, then User, then Project, then Task
  await Role.sync({ force });
  await User.sync({ force });
  await Project.sync({ force });
  await Task.sync({ force });
  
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
  },
  get Task() {
    if (!Task) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return Task;
  }
};

