const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const KitchenTask = sequelize.define('KitchenTask', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  orderId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '订单ID'
  },
  orderItemId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '订单项ID'
  },
  stationId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '档口ID'
  },
  tableNumber: {
    type: DataTypes.STRING(20),
    comment: '桌号'
  },
  orderNo: {
    type: DataTypes.STRING(32),
    comment: '订单号'
  },
  dishName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '菜品名称'
  },
  dishImage: {
    type: DataTypes.STRING(255),
    comment: '菜品图片'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '数量'
  },
  specification: {
    type: DataTypes.TEXT,
    comment: '规格选项'
  },
  specificationText: {
    type: DataTypes.STRING(255),
    comment: '规格文本'
  },
  remark: {
    type: DataTypes.STRING(500),
    comment: '口味备注'
  },
  spiciness: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '辣度'
  },
  status: {
    type: DataTypes.ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled'),
    defaultValue: 'pending',
    comment: '任务状态'
  },
  priority: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '优先级（越大越优先）'
  },
  isUrgent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否加急'
  },
  estimatedTime: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    comment: '预计制作时间（分钟）'
  },
  startedAt: {
    type: DataTypes.DATE,
    comment: '开始制作时间'
  },
  completedAt: {
    type: DataTypes.DATE,
    comment: '完成时间'
  },
  actualTime: {
    type: DataTypes.INTEGER,
    comment: '实际制作时间（分钟）'
  },
  cookUserId: {
    type: DataTypes.INTEGER,
    comment: '制作厨师ID'
  },
  cookName: {
    type: DataTypes.STRING(50),
    comment: '制作厨师名称'
  },
  sort: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  }
}, {
  tableName: 'kitchen_tasks',
  timestamps: true,
  indexes: [
    { fields: ['orderId'] },
    { fields: ['stationId'] },
    { fields: ['status'] },
    { fields: ['createdAt'] }
  ]
});

module.exports = KitchenTask;
