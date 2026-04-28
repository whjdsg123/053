const Sequelize = require('sequelize');
const sequelize = require('../config/database');

const User = require('./User');
const Table = require('./Table');
const Category = require('./Category');
const Dish = require('./Dish');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const Payment = require('./Payment');
const Station = require('./Station');
const KitchenTask = require('./KitchenTask');
const Promotion = require('./Promotion');
const Queue = require('./Queue');
const Admin = require('./Admin');

User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Table.hasMany(Order, { foreignKey: 'tableId', as: 'orders' });
Order.belongsTo(Table, { foreignKey: 'tableId', as: 'table' });

Category.hasMany(Dish, { foreignKey: 'categoryId', as: 'dishes' });
Dish.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

Station.hasMany(Category, { foreignKey: 'stationId', as: 'categories' });
Category.belongsTo(Station, { foreignKey: 'stationId', as: 'station' });

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Dish.hasMany(OrderItem, { foreignKey: 'dishId', as: 'orderItems' });
OrderItem.belongsTo(Dish, { foreignKey: 'dishId', as: 'dish' });

Order.hasOne(Payment, { foreignKey: 'orderId', as: 'payment' });
Payment.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Order.hasMany(KitchenTask, { foreignKey: 'orderId', as: 'tasks' });
KitchenTask.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Station.hasMany(KitchenTask, { foreignKey: 'stationId', as: 'tasks' });
KitchenTask.belongsTo(Station, { foreignKey: 'stationId', as: 'station' });

OrderItem.hasOne(KitchenTask, { foreignKey: 'orderItemId', as: 'task' });
KitchenTask.belongsTo(OrderItem, { foreignKey: 'orderItemId', as: 'orderItem' });

module.exports = {
  sequelize,
  Sequelize,
  User,
  Table,
  Category,
  Dish,
  Order,
  OrderItem,
  Payment,
  Station,
  KitchenTask,
  Promotion,
  Queue,
  Admin
};
