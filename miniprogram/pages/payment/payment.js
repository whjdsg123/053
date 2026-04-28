const app = getApp();

Page({
  data: {
    orderId: null,
    orderNo: '',
    amount: 0,
    paymentMethod: 'wechat',
    paying: false,
    orderInfo: null
  },

  onLoad(options) {
    this.setData({
      orderId: options.orderId ? parseInt(options.orderId) : null,
      orderNo: options.orderNo || '',
      amount: options.amount ? parseFloat(options.amount) : 0
    });

    if (options.orderId) {
      this.loadOrderInfo(options.orderId);
    }
  },

  async loadOrderInfo(orderId) {
    try {
      const result = await app.request({
        url: `/orders/${orderId}`,
        method: 'GET'
      });

      if (result.success) {
        this.setData({
          orderInfo: result.data
        });
      }
    } catch (error) {
      console.error('加载订单信息失败:', error);
    }
  },

  selectPaymentMethod(e) {
    const { method } = e.currentTarget.dataset;
    this.setData({
      paymentMethod: method
    });
  },

  async confirmPayment() {
    if (this.data.paying) return;

    wx.showModal({
      title: '确认支付',
      content: `确认支付 ¥${this.data.amount} 吗？`,
      success: async (res) => {
        if (res.confirm) {
          this.doPayment();
        }
      }
    });
  },

  async doPayment() {
    this.setData({ paying: true });
    wx.showLoading({ title: '支付中...' });

    try {
      const result = await app.request({
        url: '/payments/pay',
        method: 'POST',
        data: {
          paymentId: this.data.orderInfo?.payment?.id || this.data.orderId,
          password: '123456'
        }
      });

      wx.hideLoading();

      if (result.success) {
        wx.showToast({
          title: '支付成功',
          icon: 'success',
          duration: 2000
        });

        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/order-detail/order-detail?id=${this.data.orderId}`
          });
        }, 2000);
      } else {
        wx.showToast({
          title: result.message || '支付失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: error.message || '支付失败',
        icon: 'none'
      });
    } finally {
      this.setData({ paying: false });
    }
  },

  goToOrders() {
    wx.redirectTo({
      url: '/pages/orders/orders'
    });
  },

  goToMenu() {
    wx.switchTab({
      url: '/pages/menu/menu'
    });
  }
});
