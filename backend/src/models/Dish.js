const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Dish = sequelize.define('Dish', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '菜品名称'
  },
  description: {
    type: DataTypes.TEXT,
    comment: '菜品描述'
  },
  image: {
    type: DataTypes.STRING(255),
    comment: '菜品图片URL'
  },
  images: {
    type: DataTypes.TEXT,
    comment: '菜品多图（JSON数组）'
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
    comment: '原价'
  },
  discountPrice: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '折扣价'
  },
  memberPrice: {
    type: DataTypes.DECIMAL(10, 2),
    comment: '会员价'
  },
  categoryId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '分类ID'
  },
  unit: {
    type: DataTypes.STRING(20),
    defaultValue: '份',
    comment: '单位'
  },
  spiciness: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '辣度 0不辣 1微辣 2中辣 3特辣'
  },
  tags: {
    type: DataTypes.STRING(255),
    comment: '标签（热门、推荐、新品等，逗号分隔）'
  },
  specification: {
    type: DataTypes.TEXT,
    comment: '规格选项（JSON）'
  },
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: -1,
    comment: '库存 -1表示不限'
  },
  sales: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '销量'
  },
  averageCookTime: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    comment: '平均制作时间（分钟）'
  },
  sort: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '排序'
  },
  status: {
    type: DataTypes.ENUM('available', 'soldout', 'disabled'),
    defaultValue: 'available',
    comment: '状态 available上架 soldout售罄 disabled下架'
  },
  isRecommended: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否推荐'
  },
  isHot: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否热门'
  },
  isNew: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否新品'
  }
}, {
  tableName: 'dishes',
  timestamps: true,
  paranoid: true
});

module.exports = Dish;
