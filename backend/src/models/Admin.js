const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const Admin = sequelize.define('Admin', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false,
    comment: '用户名'
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '密码'
  },
  name: {
    type: DataTypes.STRING(50),
    comment: '姓名'
  },
  avatar: {
    type: DataTypes.STRING(255),
    comment: '头像'
  },
  phone: {
    type: DataTypes.STRING(20),
    comment: '手机号'
  },
  email: {
    type: DataTypes.STRING(100),
    comment: '邮箱'
  },
  role: {
    type: DataTypes.ENUM('super_admin', 'admin', 'manager', 'staff', 'cook'),
    defaultValue: 'staff',
    comment: '角色'
  },
  stationId: {
    type: DataTypes.INTEGER,
    comment: '所属档口ID（厨师角色）'
  },
  permissions: {
    type: DataTypes.TEXT,
    comment: '权限列表（JSON数组）'
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1,
    comment: '状态 0禁用 1启用'
  },
  lastLoginAt: {
    type: DataTypes.DATE,
    comment: '最后登录时间'
  },
  lastLoginIp: {
    type: DataTypes.STRING(50),
    comment: '最后登录IP'
  }
}, {
  tableName: 'admins',
  timestamps: true,
  paranoid: true
});

Admin.beforeCreate(async (admin) => {
  if (admin.changed('password')) {
    admin.password = await bcrypt.hash(admin.password, 10);
  }
});

Admin.beforeUpdate(async (admin) => {
  if (admin.changed('password')) {
    admin.password = await bcrypt.hash(admin.password, 10);
  }
});

Admin.prototype.validatePassword = async function(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = Admin;
