const axios = require('axios');
const config = require('../config');

const wechatConfig = {
  appId: config.wechat.appId,
  appSecret: config.wechat.appSecret,
  mchId: config.wechat.mchId,
  apiKey: config.wechat.apiKey,
  notifyUrl: config.wechat.notifyUrl
};

let accessTokenCache = null;
let accessTokenExpiresAt = 0;

const getAccessToken = async () => {
  const now = Date.now();
  if (accessTokenCache && now < accessTokenExpiresAt) {
    return accessTokenCache;
  }

  try {
    const response = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
      params: {
        grant_type: 'client_credential',
        appid: wechatConfig.appId,
        secret: wechatConfig.appSecret
      }
    });

    const data = response.data;
    if (data.errcode) {
      throw new Error(data.errmsg);
    }

    accessTokenCache = data.access_token;
    accessTokenExpiresAt = now + (data.expires_in - 300) * 1000;

    return accessTokenCache;
  } catch (error) {
    console.error('获取微信access_token失败:', error);
    throw error;
  }
};

const getOpenIdByCode = async (code) => {
  try {
    const response = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid: wechatConfig.appId,
        secret: wechatConfig.appSecret,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });

    const data = response.data;
    if (data.errcode) {
      throw new Error(data.errmsg);
    }

    return {
      openId: data.openid,
      sessionKey: data.session_key,
      unionId: data.unionid
    };
  } catch (error) {
    console.error('获取微信openid失败:', error);
    throw error;
  }
};

const sendSubscribeMessage = async (openId, templateId, data, page = '') => {
  try {
    const accessToken = await getAccessToken();

    const response = await axios.post(
      `https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${accessToken}`,
      {
        touser: openId,
        template_id: templateId,
        page: page,
        data: formatSubscribeData(data),
        miniprogram_state: config.nodeEnv === 'production' ? 'formal' : 'trial',
        lang: 'zh_CN'
      }
    );

    const result = response.data;
    if (result.errcode && result.errcode !== 0) {
      console.error('发送订阅消息失败:', result);
      return { success: false, error: result.errmsg };
    }

    console.log('订阅消息发送成功:', openId);
    return { success: true };
  } catch (error) {
    console.error('发送订阅消息异常:', error);
    return { success: false, error: error.message };
  }
};

const formatSubscribeData = (data) => {
  const formatted = {};
  for (const [key, value] of Object.entries(data)) {
    formatted[key] = { value: String(value) };
  }
  return formatted;
};

const sendOrderReadyNotification = async (openId, orderNo, tableNumber, estimatedTime) => {
  const templateId = config.wechat.templates?.orderReady;
  if (!templateId) {
    console.warn('未配置订单完成订阅消息模板ID');
    return { success: false, error: '未配置模板' };
  }

  return sendSubscribeMessage(
    openId,
    templateId,
    {
      thing1: { value: orderNo },
      thing2: { value: tableNumber || '到店取餐' },
      thing3: { value: '您的订单已全部做好，请尽快取餐' },
      thing4: { value: estimatedTime ? `${estimatedTime}分钟` : '请立即取餐' }
    },
    '/pages/orders/orders'
  );
};

const sendPaymentSuccessNotification = async (openId, orderNo, amount, tableNumber) => {
  const templateId = config.wechat.templates?.paymentSuccess;
  if (!templateId) {
    console.warn('未配置支付成功订阅消息模板ID');
    return { success: false, error: '未配置模板' };
  }

  return sendSubscribeMessage(
    openId,
    templateId,
    {
      character_string1: { value: orderNo },
      amount2: { value: `¥${amount.toFixed(2)}` },
      thing3: { value: tableNumber ? `${tableNumber}号桌` : '到店取餐' },
      time4: { value: new Date().toLocaleString('zh-CN') }
    },
    '/pages/orders/orders'
  );
};

const sendQueueCallNotification = async (openId, queueNumber, tableType, estimatedTime) => {
  const templateId = config.wechat.templates?.queueCall;
  if (!templateId) {
    console.warn('未配置排队叫号订阅消息模板ID');
    return { success: false, error: '未配置模板' };
  }

  return sendSubscribeMessage(
    openId,
    templateId,
    {
      thing1: { value: `A${queueNumber}号` },
      thing2: { value: tableType },
      thing3: { value: '即将叫到您的号，请做好准备' },
      number4: { value: estimatedTime || '0' }
    },
    '/pages/index/index'
  );
};

const getPhoneNumber = async (code) => {
  try {
    const accessToken = await getAccessToken();

    const response = await axios.post(
      `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${accessToken}`,
      {
        code: code
      }
    );

    const data = response.data;
    if (data.errcode) {
      throw new Error(data.errmsg);
    }

    return {
      phoneNumber: data.phone_info?.phoneNumber,
      purePhoneNumber: data.phone_info?.purePhoneNumber,
      countryCode: data.phone_info?.countryCode
    };
  } catch (error) {
    console.error('获取手机号失败:', error);
    throw error;
  }
};

const generateQRCode = async (scene, page, width = 280) => {
  try {
    const accessToken = await getAccessToken();

    const response = await axios.post(
      `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
      {
        scene: scene,
        page: page,
        width: width,
        auto_color: false,
        line_color: { r: 0, g: 0, b: 0 },
        is_hyaline: false
      },
      {
        responseType: 'arraybuffer'
      }
    );

    if (response.headers['content-type']?.includes('application/json')) {
      const errorData = JSON.parse(Buffer.from(response.data).toString());
      throw new Error(errorData.errmsg || '生成二维码失败');
    }

    const base64 = Buffer.from(response.data, 'binary').toString('base64');
    return {
      success: true,
      buffer: response.data,
      base64: `data:image/png;base64,${base64}`
    };
  } catch (error) {
    console.error('生成小程序码失败:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  getAccessToken,
  getOpenIdByCode,
  sendSubscribeMessage,
  sendOrderReadyNotification,
  sendPaymentSuccessNotification,
  sendQueueCallNotification,
  getPhoneNumber,
  generateQRCode
};
