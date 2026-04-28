const crypto = require('crypto');
const axios = require('axios');
const xml2js = require('xml2js');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

const wechatConfig = {
  appId: config.wechat.appId,
  mchId: config.wechat.mchId,
  apiKey: config.wechat.apiKey,
  notifyUrl: config.wechat.notifyUrl,
  certPath: config.wechat.certPath,
  keyPath: config.wechat.keyPath
};

const generateNonceStr = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

const generateSign = (params, apiKey) => {
  const sortedKeys = Object.keys(params).sort();
  let signStr = '';
  sortedKeys.forEach(key => {
    if (params[key] !== undefined && params[key] !== '' && key !== 'sign') {
      signStr += `${key}=${params[key]}&`;
    }
  });
  signStr += `key=${apiKey}`;
  
  return crypto.createHash('md5').update(signStr, 'utf8').digest('hex').toUpperCase();
};

const objectToXml = (obj) => {
  let xml = '<xml>';
  for (const [key, value] of Object.entries(obj)) {
    xml += `<${key}><![CDATA[${value}]]></${key}>`;
  }
  xml += '</xml>';
  return xml;
};

const xmlToObject = (xml) => {
  return new Promise((resolve, reject) => {
    const parser = new xml2js.Parser({ explicitArray: false, ignoreAttrs: true });
    parser.parseString(xml, (err, result) => {
      if (err) reject(err);
      else resolve(result?.xml || {});
    });
  });
};

const createPayment = async (orderId, orderNo, amount, openId, description = '点餐支付') => {
  if (!wechatConfig.mchId || !wechatConfig.apiKey) {
    console.log('微信支付未配置，使用模拟支付模式');
    return {
      success: true,
      isMock: true,
      paymentNo: 'MOCK' + Date.now(),
      prepayId: 'mock_prepay_' + Date.now()
    };
  }

  const params = {
    appid: wechatConfig.appId,
    mch_id: wechatConfig.mchId,
    nonce_str: generateNonceStr(),
    body: description,
    out_trade_no: orderNo,
    total_fee: Math.round(amount * 100),
    spbill_create_ip: '127.0.0.1',
    notify_url: wechatConfig.notifyUrl,
    trade_type: 'JSAPI',
    openid: openId
  };

  params.sign = generateSign(params, wechatConfig.apiKey);

  try {
    const xmlData = objectToXml(params);
    
    const response = await axios.post(
      'https://api.mch.weixin.qq.com/pay/unifiedorder',
      xmlData,
      { headers: { 'Content-Type': 'application/xml' } }
    );

    const result = await xmlToObject(response.data);
    
    if (result.return_code === 'SUCCESS' && result.result_code === 'SUCCESS') {
      const prepayId = result.prepay_id;
      
      const payParams = {
        appId: wechatConfig.appId,
        timeStamp: String(Math.floor(Date.now() / 1000)),
        nonceStr: generateNonceStr(),
        package: `prepay_id=${prepayId}`,
        signType: 'MD5'
      };
      
      payParams.paySign = generateSign(payParams, wechatConfig.apiKey);

      return {
        success: true,
        isMock: false,
        paymentNo: result.prepay_id,
        prepayId: prepayId,
        payParams: payParams
      };
    } else {
      console.error('微信统一下单失败:', result);
      throw new Error(result.err_code_des || result.return_msg);
    }
  } catch (error) {
    console.error('创建微信支付失败:', error);
    throw error;
  }
};

const queryPayment = async (orderNo) => {
  if (!wechatConfig.mchId || !wechatConfig.apiKey) {
    return {
      success: true,
      isMock: true,
      trade_state: 'SUCCESS',
      transaction_id: 'MOCK_TXN_' + Date.now()
    };
  }

  const params = {
    appid: wechatConfig.appId,
    mch_id: wechatConfig.mchId,
    out_trade_no: orderNo,
    nonce_str: generateNonceStr()
  };

  params.sign = generateSign(params, wechatConfig.apiKey);

  try {
    const xmlData = objectToXml(params);
    
    const response = await axios.post(
      'https://api.mch.weixin.qq.com/pay/orderquery',
      xmlData,
      { headers: { 'Content-Type': 'application/xml' } }
    );

    const result = await xmlToObject(response.data);
    
    if (result.return_code === 'SUCCESS' && result.result_code === 'SUCCESS') {
      return {
        success: true,
        isMock: false,
        trade_state: result.trade_state,
        transaction_id: result.transaction_id,
        total_fee: result.total_fee,
        time_end: result.time_end
      };
    } else {
      console.error('查询订单失败:', result);
      throw new Error(result.err_code_des || result.return_msg);
    }
  } catch (error) {
    console.error('查询微信支付失败:', error);
    throw error;
  }
};

const closePayment = async (orderNo) => {
  if (!wechatConfig.mchId || !wechatConfig.apiKey) {
    return { success: true, isMock: true };
  }

  const params = {
    appid: wechatConfig.appId,
    mch_id: wechatConfig.mchId,
    out_trade_no: orderNo,
    nonce_str: generateNonceStr()
  };

  params.sign = generateSign(params, wechatConfig.apiKey);

  try {
    const xmlData = objectToXml(params);
    
    const response = await axios.post(
      'https://api.mch.weixin.qq.com/pay/closeorder',
      xmlData,
      { headers: { 'Content-Type': 'application/xml' } }
    );

    const result = await xmlToObject(response.data);
    
    if (result.return_code === 'SUCCESS' && result.result_code === 'SUCCESS') {
      return { success: true };
    } else {
      console.error('关闭订单失败:', result);
      throw new Error(result.err_code_des || result.return_msg);
    }
  } catch (error) {
    console.error('关闭微信支付失败:', error);
    throw error;
  }
};

const createRefund = async (orderNo, refundNo, totalAmount, refundAmount, reason = '') => {
  if (!wechatConfig.mchId || !wechatConfig.apiKey) {
    return {
      success: true,
      isMock: true,
      refund_id: 'MOCK_REFUND_' + Date.now()
    };
  }

  const params = {
    appid: wechatConfig.appId,
    mch_id: wechatConfig.mchId,
    nonce_str: generateNonceStr(),
    out_trade_no: orderNo,
    out_refund_no: refundNo,
    total_fee: Math.round(totalAmount * 100),
    refund_fee: Math.round(refundAmount * 100),
    refund_desc: reason || '用户申请退款'
  };

  params.sign = generateSign(params, wechatConfig.apiKey);

  try {
    const xmlData = objectToXml(params);
    
    const response = await axios.post(
      'https://api.mch.weixin.qq.com/secapi/pay/refund',
      xmlData,
      {
        headers: { 'Content-Type': 'application/xml' },
        httpsAgent: require('https').Agent({
          cert: wechatConfig.certPath ? require('fs').readFileSync(wechatConfig.certPath) : null,
          key: wechatConfig.keyPath ? require('fs').readFileSync(wechatConfig.keyPath) : null
        })
      }
    );

    const result = await xmlToObject(response.data);
    
    if (result.return_code === 'SUCCESS' && result.result_code === 'SUCCESS') {
      return {
        success: true,
        isMock: false,
        refund_id: result.refund_id
      };
    } else {
      console.error('申请退款失败:', result);
      throw new Error(result.err_code_des || result.return_msg);
    }
  } catch (error) {
    console.error('申请微信退款失败:', error);
    throw error;
  }
};

const verifyNotifySign = (params) => {
  const sign = params.sign;
  const calculatedSign = generateSign(params, wechatConfig.apiKey);
  return sign === calculatedSign;
};

const handleNotify = async (xmlData) => {
  try {
    const result = await xmlToObject(xmlData);
    
    if (result.return_code !== 'SUCCESS') {
      return { success: false, message: '支付失败' };
    }

    if (!verifyNotifySign(result)) {
      console.warn('支付回调签名验证失败');
      return { success: false, message: '签名验证失败' };
    }

    return {
      success: true,
      orderNo: result.out_trade_no,
      transactionId: result.transaction_id,
      amount: parseFloat(result.total_fee) / 100,
      timeEnd: result.time_end,
      openId: result.openid
    };
  } catch (error) {
    console.error('处理支付回调失败:', error);
    return { success: false, message: error.message };
  }
};

const generateSuccessResponse = () => {
  return objectToXml({
    return_code: 'SUCCESS',
    return_msg: 'OK'
  });
};

const generateFailResponse = (message = 'FAIL') => {
  return objectToXml({
    return_code: 'FAIL',
    return_msg: message
  });
};

module.exports = {
  createPayment,
  queryPayment,
  closePayment,
  createRefund,
  verifyNotifySign,
  handleNotify,
  generateSuccessResponse,
  generateFailResponse,
  generateSign
};
