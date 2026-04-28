const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  orderNo: {
    type: DataTypes.STRING(32),
    unique: true,
    comment: '订单编号'
  },
  userId: {
    type: DataTypes.INTEGER,
    comment: '下单用户ID'
  },
  tableId: {
    type: DataTypes.INTEGER,
    comment: '餐桌ID'
  },
  tableNumber: {
    type: DataTypes.STRING(20),
    comment: '桌号'
  },
  customerName: {
    type: DataTypes.STRING(50),
    comment: '顾客名称'
  },
  customerPhone: {
    type: DataTypes.STRING(20),
    comment: '顾客电话'
  },
  peopleCount: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '用餐人数'
  },
  type: {
    type: DataTypes.ENUM('dinein', 'takeout', 'queue'),
    defaultValue: 'dinein',
    comment: '订单类型 dinein堂食 takeout外卖 queue取号'
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '订单总金额'
  },
  discountAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '优惠金额'
  },
  payableAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '应付金额'
  },
  paidAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '实付金额'
  },
  status: {
    type: DataTypes.ENUM(
      'pending',
      'confirmed',
      'preparing',
      'ready',
      'completed',
      'cancelled',
      'refunded'
    ),
    defaultValue: 'pending',
    comment: '订单状态'
  },
  paymentStatus: {
    type: DataTypes.ENUM('unpaid', 'paid', 'refunded'),
    defaultValue: 'unpaid',
    comment: '支付状态'
  },
  paymentMethod: {
    type: DataTypes.ENUM('wechat', 'alipay', 'cash', 'card'),
    comment: '支付方式'
  },
  paidAt: {
    type: DataTypes.DATE,
    comment: '支付时间'
  },
  remark: {
    type: DataTypes.TEXT,
    comment: '订单备注'
  },
  merchantRemark: {
    type: DataTypes.TEXT,
    comment: '商家备注'
  },
  promotionId: {
    type: DataTypes.INTEGER,
    comment: '活动ID'
  },
  queueNumber: {
    type: DataTypes.INTEGER,
    comment: '取号排队号'
  },
  estimatedWaitTime: {
    type: DataTypes.INTEGER,
    comment: '预计等待时间（分钟）'
  },
  servedAt: {
    type: DataTypes.DATE,
    comment: '上菜时间'
  },
  completedAt: {
    type: DataTypes.DATE,
    comment: '完成时间'
  },
  cancelledAt: {
    type: DataTypes.DATE,
    comment: '取消时间'
  },
  cancelReason: {
    type: DataTypes.STRING(255),
    comment: '取消原因'
  },
  createdBy: {
    type: DataTypes.INTEGER,
    comment: '创建人（管理员代开单）'
  }
}, {
  tableName: 'orders',
  timestamps: true,
  paranoid: true,
  indexes: [
    { fields: ['orderNo'] },
    { fields: ['userId'] },
    { fields: ['tableId'] },
    { fields: ['status'] },
    { fields: ['createdAt'] }
  ]
});

Order.beforeCreate(async (order) => {
  if (!order.orderNo) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const second = String(date.getSeconds()).padStart(2, '0');
    const random = Math.floor(Math.random() * 9000 + 1000);
    order.orderNo = `${year}${month}${day}${hour}${minute}${second}${random}`;
  }
});

module.exports = Order;
