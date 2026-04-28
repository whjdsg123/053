const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const config = require('./config');
const sequelize = require('./config/database');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { initWebSocket } = require('./services/websocket');
const schedulerService = require('./services/scheduler');
const { inventoryService } = require('./services/inventory');
const { printService } = require('./services/printer');

const app = express();
const server = http.createServer(app);

app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use('/api', routes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '餐厅自助点餐系统API服务',
    version: '1.0.0',
    timestamp: Date.now(),
    features: [
      '微信小程序点餐',
      '后厨KDS系统',
      '订单自动拆分档口',
      'WebSocket实时推送',
      '取餐通知订阅消息',
      '多人合并订单',
      '微信支付接口',
      '排队叫号功能',
      '菜品估清联动',
      '打印机对接',
      '出餐超时告警'
    ]
  });
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: Date.now(),
    config: {
      printerEnabled: config.printer.enabled,
      voiceEnabled: config.voice.enabled,
      autoSoldout: config.inventory.autoSoldout
    }
  });
});

app.use(errorHandler);

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: '请求的资源不存在',
    code: 404
  });
});

function initializeServices() {
  console.log('\n=== 初始化服务 ===\n');

  initWebSocket(server);
  console.log('✓ WebSocket服务已初始化');

  inventoryService.configure({
    autoSoldout: config.inventory.autoSoldout,
    lowStockThreshold: config.inventory.lowStockThreshold
  });
  console.log(`✓ 库存服务已初始化 (自动售罄: ${config.inventory.autoSoldout ? '开启' : '关闭'})`);

  if (config.printer.enabled) {
    printService.configure({
      default: {
        host: config.printer.defaultHost,
        port: config.printer.defaultPort
      }
    });
    console.log(`✓ 打印服务已初始化 (${config.printer.defaultHost}:${config.printer.defaultPort})`);
  } else {
    console.log('✗ 打印服务未启用 (可通过 PRINTER_ENABLED=true 开启)');
  }

  if (config.nodeEnv === 'production' || process.env.SCHEDULER_ENABLED === 'true') {
    schedulerService.startScheduledTasks();
    console.log(`✓ 定时任务已启动 (检查间隔: ${config.kitchen.checkIntervalMinutes}分钟)`);
  } else {
    console.log('✗ 定时任务未启用 (生产环境或 SCHEDULER_ENABLED=true 时自动启动)');
  }

  console.log('\n=== 服务初始化完成 ===\n');
}

const PORT = config.port || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ 数据库连接成功');

    if (process.env.DB_SYNC === 'true') {
      await sequelize.sync({ alter: true });
      console.log('✓ 数据库同步完成');
    }

    initializeServices();

    server.listen(PORT, () => {
      console.log(`\n=== 餐厅自助点餐系统启动成功 ===`);
      console.log(`API服务地址: http://localhost:${PORT}`);
      console.log(`WebSocket地址: ws://localhost:${PORT}/ws`);
      console.log(`环境: ${config.nodeEnv}`);
      console.log(`========================================\n`);
    });
  } catch (error) {
    console.error('✗ 启动失败:', error);
    process.exit(1);
  }
};

startServer();

process.on('unhandledRejection', (error) => {
  console.error('未处理的Promise拒绝:', error);
});

process.on('uncaughtException', (error) => {
  console.error('未捕获的异常:', error);
});

process.on('SIGTERM', () => {
  console.log('收到SIGTERM信号，正在关闭服务...');
  schedulerService.stopScheduledTasks();
  server.close(() => {
    console.log('服务已关闭');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n收到SIGINT信号，正在关闭服务...');
  schedulerService.stopScheduledTasks();
  server.close(() => {
    console.log('服务已关闭');
    process.exit(0);
  });
});

module.exports = { app, server };
