const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  openId: {
    type: DataTypes.STRING(100),
    unique: true,
    comment: '微信openid'
  },
  unionId: {
    type: DataTypes.STRING(100),
    comment: '微信unionid'
  },
  nickname: {
    type: DataTypes.STRING(50),
    comment: '昵称'
  },
  avatar: {
    type: DataTypes.STRING(255),
    comment: '头像URL'
  },
  phone: {
    type: DataTypes.STRING(20),
    comment: '手机号'
  },
  gender: {
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: '性别 0未知 1男 2女'
  },
  role: {
    type: DataTypes.ENUM('customer', 'staff', 'admin'),
    defaultValue: 'customer',
    comment: '角色'
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1,
    comment: '状态 0禁用 1正常'
  }
}, {
  tableName: 'users',
  timestamps: true,
  paranoid: true,
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  deletedAt: 'deletedAt'
});

User.beforeCreate(async (user) => {
  if (user.changed('password')) {
    user.password = await bcrypt.hash(user.password, 10);
  }
});

User.prototype.validatePassword = async function(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = User;
