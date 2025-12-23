const userModel = require('./userModel');
const roleModel = require('./roleModel');
const projectModel = require('./projectModel');
const taskModel = require('./taskModel');
const projectStatusModel = require('./projectStatusModel');
const commentModel = require('./commentModel');

let User, Role, Project, Task, ProjectStatus, Comments;
let sequelizeInstance;

function initModels(sequelize) {
  sequelizeInstance = sequelize;
  User = userModel(sequelize);
  Role = roleModel(sequelize);
  Project = projectModel(sequelize);
  Task = taskModel(sequelize);
  ProjectStatus = projectStatusModel(sequelize);
  Comments = commentModel(sequelize);
  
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

  // Comments relationships
  Comments.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(Comments, { foreignKey: 'userId', as: 'comments' });

  Comments.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });
  Task.hasMany(Comments, { foreignKey: 'taskId', as: 'comments' });

  Comments.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
  Project.hasMany(Comments, { foreignKey: 'projectId', as: 'comments' });

  // Self-referential relationship for comment replies
  Comments.belongsTo(Comments, { foreignKey: 'parentCommentId', as: 'parentComment' });
  Comments.hasMany(Comments, { foreignKey: 'parentCommentId', as: 'replies' });

  return { User, Role, Project, Task, ProjectStatus, Comments, sequelize };
}

async function syncDatabase(force = false, alter = false) {
  if (!User || !Role || !Project || !Task || !ProjectStatus || !Comments) {
    throw new Error('Models not initialized. Call initModels() first.');
  }
  
  // Sync in order: Role first, then User, then Project, then ProjectStatus, then Task, then Comments
  await Role.sync({ force, alter });
  await User.sync({ force, alter });
  await Project.sync({ force, alter });
  await ProjectStatus.sync({ force, alter });
  await Task.sync({ force, alter });
  await Comments.sync({ force, alter });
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
  },
  get Comments() {
    if (!Comments) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return Comments;
  },
  get sequelize() {
    if (!sequelizeInstance) {
      throw new Error('Sequelize not initialized. Call initModels() first.');
    }
    return sequelizeInstance;
  }
};

