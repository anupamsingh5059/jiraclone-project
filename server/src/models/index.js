const userModel = require('./userModel');
const roleModel = require('./roleModel');
const projectModel = require('./projectModel');
const taskModel = require('./taskModel');
const projectStatusModel = require('./projectStatusModel');
const commentModel = require('./commentModel');
const teamModel = require('./teamModel');
const teamUserModel = require('./teamUserModel');
const projectUserModel = require('./projectUserModel');
const projectTeamModel = require('./projectTeamModel');
const notificationModel = require('./notificationModel');

let User, Role, Project, Task, ProjectStatus, Comments, Team, TeamUser, ProjectUser, ProjectTeam, Notification;
let sequelizeInstance;

function initModels(sequelize) {
  sequelizeInstance = sequelize;
  User = userModel(sequelize);
  Role = roleModel(sequelize);
  Project = projectModel(sequelize);
  Task = taskModel(sequelize);
  ProjectStatus = projectStatusModel(sequelize);
  Comments = commentModel(sequelize);
  Team = teamModel(sequelize);
  TeamUser = teamUserModel(sequelize);
  ProjectUser = projectUserModel(sequelize);
  ProjectTeam = projectTeamModel(sequelize);
  Notification = notificationModel(sequelize);
  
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

  // Team relationships
  Team.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });
  User.hasMany(Team, { foreignKey: 'createdById', as: 'createdTeams' });

  // Many-to-many relationship between Team and User through TeamUser
  Team.belongsToMany(User, {
    through: TeamUser,
    foreignKey: 'teamId',
    otherKey: 'userId',
    as: 'members'
  });
  User.belongsToMany(Team, {
    through: TeamUser,
    foreignKey: 'userId',
    otherKey: 'teamId',
    as: 'teams'
  });

  // Many-to-many relationship between Project and User through ProjectUser
  Project.belongsToMany(User, {
    through: ProjectUser,
    foreignKey: 'projectId',
    otherKey: 'userId',
    as: 'members'
  });
  User.belongsToMany(Project, {
    through: ProjectUser,
    foreignKey: 'userId',
    otherKey: 'projectId',
    as: 'projects'
  });

  // Many-to-many relationship between Project and Team through ProjectTeam
  Project.belongsToMany(Team, {
    through: ProjectTeam,
    foreignKey: 'projectId',
    otherKey: 'teamId',
    as: 'teams'
  });
  Team.belongsToMany(Project, {
    through: ProjectTeam,
    foreignKey: 'teamId',
    otherKey: 'projectId',
    as: 'projects'
  });

  // Notification associations
  Notification.belongsTo(User, { as: 'recipient', foreignKey: 'recipient_id' });
  Notification.belongsTo(User, { as: 'actor', foreignKey: 'actor_id' });
  Notification.belongsTo(Task, { as: 'task', foreignKey: 'task_id' });

  return { User, Role, Project, Task, ProjectStatus, Comments, Team, TeamUser, ProjectUser, ProjectTeam, Notification, sequelize };
}

async function syncDatabase(force = false, alter = false) {
  if (!User || !Role || !Project || !Task || !ProjectStatus || !Comments || !Team || !TeamUser || !ProjectUser || !ProjectTeam || !Notification) {
    throw new Error('Models not initialized. Call initModels() first.');
  }
  
  // Sync in order: Role first, then User, then Project, then ProjectStatus, then Task, then Comments, then Team, then TeamUser, then ProjectUser, then ProjectTeam, then Notification
  await Role.sync({ force, alter });
  await User.sync({ force, alter });
  await Project.sync({ force, alter });
  await ProjectStatus.sync({ force, alter });
  await Task.sync({ force, alter });
  await Comments.sync({ force, alter });
  await Team.sync({ force, alter });
  await TeamUser.sync({ force, alter });
  await ProjectUser.sync({ force, alter });
  await ProjectTeam.sync({ force, alter });
  await Notification.sync({ force, alter });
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
  get Team() {
    if (!Team) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return Team;
  },
  get TeamUser() {
    if (!TeamUser) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return TeamUser;
  },
  get ProjectUser() {
    if (!ProjectUser) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return ProjectUser;
  },
  get ProjectTeam() {
    if (!ProjectTeam) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return ProjectTeam;
  },
  get Notification() {
    if (!Notification) {
      throw new Error('Models not initialized. Call initModels() first.');
    }
    return Notification;
  },
  get sequelize() {
    if (!sequelizeInstance) {
      throw new Error('Sequelize not initialized. Call initModels() first.');
    }
    return sequelizeInstance;
  }
};

