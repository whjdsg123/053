const wsService = require('./websocket');
const wechatService = require('./wechat');
const paymentService = require('./payment');
const printService = require('./printer');
const schedulerService = require('./scheduler');
const inventoryService = require('./inventory');

module.exports = {
  wsService,
  wechatService,
  paymentService,
  printService,
  schedulerService,
  inventoryService
};
