const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Queue = sequelize.define('Queue', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  queueNumber: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '排队号'
  },
  queueType: {
    type: DataTypes.ENUM('small', 'medium', 'large'),
    defaultValue: 'medium',
    comment: '排队类型 small小桌(2-4人) medium中桌(4-6人) large大桌(6人以上)'
  },
  customerName: {
    type: DataTypes.STRING(50),
    comment: '顾客姓名'
  },
  phone: {
    type: DataTypes.STRING(20),
    comment: '联系电话'
  },
  peopleCount: {
    type: DataTypes.INTEGER,
    defaultValue: 2,
    comment: '用餐人数'
  },
  userId: {
    type: DataTypes.INTEGER,
    comment: '用户ID'
  },
  status: {
    type: DataTypes.ENUM('waiting', 'calling', 'seated', 'cancelled', 'passed'),
    defaultValue: 'waiting',
    comment: '状态'
  },
  calledAt: {
    type: DataTypes.DATE,
    comment: '叫号时间'
  },
  seatedAt: {
    type: DataTypes.DATE,
    comment: '入座时间'
  },
  cancelledAt: {
    type: DataTypes.DATE,
    comment: '取消时间'
  },
  estimatedWaitTime: {
    type: DataTypes.INTEGER,
    comment: '预计等待时间（分钟）'
  },
  actualWaitTime: {
    type: DataTypes.INTEGER,
    comment: '实际等待时间（分钟）'
  },
  tableId: {
    type: DataTypes.INTEGER,
    comment: '安排的餐桌ID'
  },
  tableNumber: {
    type: DataTypes.STRING(20),
    comment: '安排的桌号'
  },
  orderId: {
    type: DataTypes.INTEGER,
    comment: '关联订单ID'
  },
  remark: {
    type: DataTypes.STRING(255),
    comment: '备注'
  },
  callCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '叫号次数'
  }
}, {
  tableName: 'queues',
  timestamps: true,
  indexes: [
    { fields: ['queueNumber'] },
    { fields: ['queueType'] },
    { fields: ['status'] },
    { fields: ['createdAt'] }
  ]
});

module.exports = Queue;
