const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Table = sequelize.define('Table', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  tableNumber: {
    type: DataTypes.STRING(20),
    unique: true,
    comment: '桌号'
  },
  tableName: {
    type: DataTypes.STRING(50),
    comment: '桌名'
  },
  qrCode: {
    type: DataTypes.STRING(255),
    comment: '二维码图片URL'
  },
  qrCodeData: {
    type: DataTypes.TEXT,
    comment: '二维码数据（base64）'
  },
  capacity: {
    type: DataTypes.INTEGER,
    defaultValue: 4,
    comment: '座位数'
  },
  area: {
    type: DataTypes.STRING(50),
    comment: '区域（大厅/包厢等）'
  },
  status: {
    type: DataTypes.ENUM('available', 'occupied', 'reserved', 'cleaning'),
    defaultValue: 'available',
    comment: '状态'
  },
  currentOrderId: {
    type: DataTypes.INTEGER,
    comment: '当前订单ID'
  },
  sort: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  }
}, {
  tableName: 'tables',
  timestamps: true
});

module.exports = Table;
