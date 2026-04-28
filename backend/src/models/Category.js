const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Category = sequelize.define('Category', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '分类名称'
  },
  icon: {
    type: DataTypes.STRING(255),
    comment: '分类图标'
  },
  color: {
    type: DataTypes.STRING(20),
    defaultValue: '#333333',
    comment: '分类颜色'
  },
  stationId: {
    type: DataTypes.INTEGER,
    comment: '所属后厨档口ID'
  },
  sort: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  },
  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1,
    comment: '状态 0禁用 1启用'
  }
}, {
  tableName: 'categories',
  timestamps: true
});

module.exports = Category;
