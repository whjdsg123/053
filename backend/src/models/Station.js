const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Station = sequelize.define('Station', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '档口名称（如：凉菜间、热菜间、主食间）'
  },
  code: {
    type: DataTypes.STRING(50),
    unique: true,
    comment: '档口代码'
  },
  description: {
    type: DataTypes.STRING(255),
    comment: '描述'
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
  tableName: 'stations',
  timestamps: true
});

module.exports = Station;
