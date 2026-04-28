const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OrderItem = sequelize.define('OrderItem', {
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
  dishId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '菜品ID'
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
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: '单价'
  },
  originalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '原价（用于计算折扣）'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '数量'
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '小计'
  },
  specification: {
    type: DataTypes.TEXT,
    comment: '规格选项（JSON）'
  },
  specificationText: {
    type: DataTypes.STRING(255),
    comment: '规格文本描述'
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
    comment: '制作状态'
  },
  cookStatus: {
    type: DataTypes.ENUM('waiting', 'cooking', 'done'),
    defaultValue: 'waiting',
    comment: '厨师制作状态'
  },
  startedAt: {
    type: DataTypes.DATE,
    comment: '开始制作时间'
  },
  completedAt: {
    type: DataTypes.DATE,
    comment: '完成时间'
  },
  cookTime: {
    type: DataTypes.INTEGER,
    comment: '实际制作时间（分钟）'
  },
  cookUserId: {
    type: DataTypes.INTEGER,
    comment: '制作厨师ID'
  },
  sort: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序（出菜顺序）'
  },
  isUrgent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否加急'
  },
  isGift: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否赠送'
  }
}, {
  tableName: 'order_items',
  timestamps: true
});

OrderItem.beforeSave((item) => {
  if (item.price && item.quantity) {
    item.subtotal = item.price * item.quantity;
  }
});

module.exports = OrderItem;
