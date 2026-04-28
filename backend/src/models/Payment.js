const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Payment = sequelize.define('Payment', {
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
  paymentNo: {
    type: DataTypes.STRING(64),
    unique: true,
    comment: '支付流水号'
  },
  transactionId: {
    type: DataTypes.STRING(64),
    comment: '第三方交易号'
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: '支付金额'
  },
  method: {
    type: DataTypes.ENUM('wechat', 'alipay', 'cash', 'card', 'member'),
    comment: '支付方式'
  },
  status: {
    type: DataTypes.ENUM('pending', 'success', 'failed', 'refunded'),
    defaultValue: 'pending',
    comment: '支付状态'
  },
  paidAt: {
    type: DataTypes.DATE,
    comment: '支付时间'
  },
  expiredAt: {
    type: DataTypes.DATE,
    comment: '支付超时时间'
  },
  refundAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '退款金额'
  },
  refundedAt: {
    type: DataTypes.DATE,
    comment: '退款时间'
  },
  refundReason: {
    type: DataTypes.STRING(255),
    comment: '退款原因'
  },
  notifyData: {
    type: DataTypes.TEXT,
    comment: '回调数据（JSON）'
  },
  remark: {
    type: DataTypes.STRING(255),
    comment: '备注'
  }
}, {
  tableName: 'payments',
  timestamps: true
});

module.exports = Payment;
