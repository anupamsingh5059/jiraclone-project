const { DataTypes } = require('sequelize');

function projectTeam(sequelize) {
  const ProjectTeam = sequelize.define('ProjectTeam', {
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
    teamId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'teams',
        key: 'id'
      }
    },
  }, {
    tableName: 'project_teams',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['projectId', 'teamId']
      }
    ]
  });

  return ProjectTeam;
}

module.exports = projectTeam;

