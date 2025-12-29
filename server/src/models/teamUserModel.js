const { DataTypes } = require('sequelize');

function teamUser(sequelize) {
  const TeamUser = sequelize.define('TeamUser', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    teamId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'teams',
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
    tableName: 'team_users',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['teamId', 'userId']
      }
    ]
  });

  return TeamUser;
}

module.exports = teamUser;

