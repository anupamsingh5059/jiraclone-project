const { DataTypes } = require('sequelize');

module.exports = function project(sequelize) {
  const Project = sequelize.define('Project', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    key: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      validate: {
        isUppercase: true,
        len: [1, 3]
      }
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    category: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    projectLeadId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.ENUM('Active', 'On Hold', 'Completed', 'Cancelled'),
      allowNull: false,
      defaultValue: 'Active'
    },
  }, {
    tableName: 'projects',
    timestamps: true,
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  });

  return Project;
};

