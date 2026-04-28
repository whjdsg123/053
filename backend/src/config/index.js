require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwt: {
    secret: process.env.JWT_SECRET || 'restaurant_jwt_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  wechat: {
    appId: process.env.WECHAT_APPID || '',
    appSecret: process.env.WECHAT_SECRET || '',
    mchId: process.env.WECHAT_MCH_ID || '',
    apiKey: process.env.WECHAT_API_KEY || '',
    notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
    certPath: process.env.WECHAT_CERT_PATH || '',
    keyPath: process.env.WECHAT_KEY_PATH || '',
    templates: {
      orderReady: process.env.WECHAT_TEMPLATE_ORDER_READY || '',
      paymentSuccess: process.env.WECHAT_TEMPLATE_PAYMENT_SUCCESS || '',
      queueCall: process.env.WECHAT_TEMPLATE_QUEUE_CALL || ''
    }
  },
  upload: {
    dir: 'uploads/',
    maxSize: 5 * 1024 * 1024
  },
  kitchen: {
    timeoutWarningMinutes: parseInt(process.env.KITCHEN_TIMEOUT_WARNING) || 15,
    timeoutCriticalMinutes: parseInt(process.env.KITCHEN_TIMEOUT_CRITICAL) || 25,
    checkIntervalMinutes: parseInt(process.env.KITCHEN_CHECK_INTERVAL) || 1
  },
  printer: {
    enabled: process.env.PRINTER_ENABLED === 'true',
    defaultHost: process.env.PRINTER_HOST || '192.168.1.100',
    defaultPort: parseInt(process.env.PRINTER_PORT) || 9100
  },
  inventory: {
    autoSoldout: process.env.INVENTORY_AUTO_SOLDOUT !== 'false',
    lowStockThreshold: parseInt(process.env.INVENTORY_LOW_THRESHOLD) || 5
  },
  voice: {
    enabled: process.env.VOICE_ENABLED === 'true',
    provider: process.env.VOICE_PROVIDER || 'local',
    language: process.env.VOICE_LANGUAGE || 'zh-CN'
  }
};
