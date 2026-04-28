const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Promotion = sequelize.define('Promotion', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '活动名称'
  },
  type: {
    type: DataTypes.ENUM('discount', 'full_reduction', 'special', 'coupon'),
    allowNull: false,
    comment: '活动类型'
  },
  description: {
    type: DataTypes.TEXT,
    comment: '活动描述'
  },
  discountValue: {
    type: DataTypes.DECIMAL(5, 2),
    comment: '折扣值（如0.8表示8折）'
  },
  fullAmount: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '满减门槛金额'
  },
  reductionAmount: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '减免金额'
  },
  specialPrice: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '特价金额'
  },
  applicableScope: {
    type: DataTypes.ENUM('all', 'category', 'dish'),
    defaultValue: 'all',
    comment: '适用范围'
  },
  applicableIds: {
    type: DataTypes.TEXT,
    comment: '适用的分类或菜品ID（JSON数组）'
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '开始时间'
  },
  endTime: {
    type: DataTypes.DATE,
    allowNull: false,
    comment: '结束时间'
  },
  useLimit: {
    type: DataTypes.INTEGER,
    defaultValue: -1,
    comment: '使用限制次数（-1表示不限）'
  },
  usedCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '已使用次数'
  },
  perUserLimit: {
    type: DataTypes.INTEGER,
    defaultValue: -1,
    comment: '每人限制次数（-1表示不限）'
  },
  minAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '最低消费金额'
  },
  isStackable: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否可叠加'
  },
  status: {
    type: DataTypes.ENUM('draft', 'active', 'paused', 'expired'),
    defaultValue: 'draft',
    comment: '状态'
  },
  sort: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  }
}, {
  tableName: 'promotions',
  timestamps: true
});

module.exports = Promotion;
