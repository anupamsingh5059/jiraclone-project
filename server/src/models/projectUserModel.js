const { DataTypes } = require('sequelize');

function projectUser(sequelize) {
  const ProjectUser = sequelize.define('ProjectUser', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    projectId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'projects',
        key: 'id'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
  }, {
    tableName: 'project_users',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['projectId', 'userId']
      }
    ]
  });

  return ProjectUser;
}

module.exports = projectUser;

