const { DataTypes } = require('sequelize');

function team(sequelize) {
  const Team = sequelize.define('Team', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    createdById: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
  }, {
    tableName: 'teams',
    timestamps: true,
  });

  return Team;
}

module.exports = team;

