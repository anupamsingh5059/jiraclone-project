const { DataTypes } = require('sequelize');

module.exports = function role(sequelize) {
  const Role = sequelize.define('Role', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.ENUM('user', 'manager', 'admin'),
      allowNull: false,
      defaultValue: 'user'
    },
  }, {
    tableName: 'roles',
    timestamps: true
  });

  return Role;
};

