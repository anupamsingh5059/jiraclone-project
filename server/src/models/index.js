const userModel = require('./userModel');
const roleModel = require('./roleModel');
const projectModel = require('./projectModel');
const taskModel = require('./taskModel');
const projectStatusModel = require('./projectStatusModel');

let User, Role, Project, Task, ProjectStatus;

function initModels(sequelize) {
  User = userModel(sequelize);
  Role = roleModel(sequelize);
  Project = projectModel(sequelize);
  Task = taskModel(sequelize);
  ProjectStatus = projectStatusModel(sequelize);
  
  User.belongsTo(Role, { foreignKey: 'roleId' });
  Role.hasMany(User, { foreignKey: 'roleId' });
  
  Project.belongsTo(User, { foreignKey: 'projectLeadId', as: 'projectLead' });
  User.hasMany(Project, { foreignKey: 'projectLeadId', as: 'ledProjects' });
  
  // Project has many ProjectStatus (Kanban columns)
  Project.hasMany(ProjectStatus, {
    foreignKey: 'projectId',
    as: 'statuses'
  });
  
  // ProjectStatus belongs to Project
  ProjectStatus.belongsTo(Project, { foreignKey: 'projectId' });
  
  // ProjectStatus has many Tasks
  ProjectStatus.hasMany(Task, {
    foreignKey: 'statusId',
    as: 'tasks'
  });
  
  Task.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
  Project.hasMany(Task, { foreignKey: 'projectId', as: 'tasks' });
  
  Task.belongsTo(ProjectStatus, { foreignKey: 'statusId', as: 'status' });
  
  Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });
  User.hasMany(Task, { foreignKey: 'assigneeId', as: 'assignedTasks' });
  
  Task.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });
  User.hasMany(Task, { foreignKey: 'createdById', as: 'createdTasks' });

  return { User, Role, Project, Task, ProjectStatus, sequelize };
}

async function syncDatabase(force = false) {
  if (!User || !Role || !Project || !Task || !ProjectStatus) {
    throw new Error('Models not initialized. Call initModels() first.');
  }
  
  // Sync in order: Role first, then User, then Project, then ProjectStatus, then Task
  await Role.sync({ force });
  await User.sync({ force });
  await Project.sync({ force });
  // Force recreate ProjectStatus and Task to fix schema (drop and recreate)
  await ProjectStatus.sync({ force }); // Temporarily force to fix schema
  await Task.sync({ force }); // Temporarily force to fix schema
  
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
  },
  get ProjectStatus() {
    if (!ProjectStatus) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return ProjectStatus;
  }
};

