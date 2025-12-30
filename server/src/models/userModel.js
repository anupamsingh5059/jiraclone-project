const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { getSaltRounds } = require('../utils/password');

function user(sequelize) {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true }
    },
    fullname: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    roleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'roles',
        key: 'id'
      }
    },
    passwordChangeRequired: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false
    },
  }, {
    tableName: 'users',
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        const rounds = getSaltRounds();
        user.password = await bcrypt.hash(user.password, rounds);
      },
      beforeUpdate: async (user) => {
        if (user.changed('password')) {
          const rounds = getSaltRounds();
          user.password = await bcrypt.hash(user.password, rounds);
        }
      }
    },
    defaultScope: {
      attributes: { exclude: ['password'] }
    },
    scopes: {
      withPassword: { attributes: {} }
    }
  });

  return User;
}

module.exports = user;
