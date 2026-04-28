const app = getApp();

Page({
  data: {
    orderId: null,
    order: null,
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ orderId: parseInt(options.id) });
      this.loadOrderDetail(options.id);
    }
  },

  async loadOrderDetail(orderId) {
    this.setData({ loading: true });

    try {
      const result = await app.request({
        url: `/orders/${orderId}`,
        method: 'GET'
      });

      if (result.success) {
        this.setData({
          order: result.data
        });
      }
    } catch (error) {
      console.error('加载订单详情失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  getStatusText(status) {
    const statusMap = {
      'pending': '待支付',
      'confirmed': '已确认',
      'preparing': '制作中',
      'ready': '待取餐',
      'completed': '已完成',
      'cancelled': '已取消',
      'refunded': '已退款'
    };
    return statusMap[status] || status;
  },

  getStatusIcon(status) {
    const iconMap = {
      'pending': '⏳',
      'confirmed': '✅',
      'preparing': '👨‍🍳',
      'ready': '🍽️',
      'completed': '🎉',
      'cancelled': '❌',
      'refunded': '💰'
    };
    return iconMap[status] || '📋';
  },

  getPaymentStatusText(status) {
    const statusMap = {
      'unpaid': '待支付',
      'paid': '已支付',
      'refunded': '已退款'
    };
    return statusMap[status] || status;
  },

  async cancelOrder() {
    wx.showModal({
      title: '提示',
      content: '确定要取消这个订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await app.request({
              url: `/orders/${this.data.orderId}/cancel`,
              method: 'POST',
              data: { reason: '用户取消' }
            });

            if (result.success) {
              wx.showToast({
                title: '已取消',
                icon: 'success'
              });
              this.loadOrderDetail(this.data.orderId);
            }
          } catch (error) {
            wx.showToast({
              title: error.message || '取消失败',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  goToPayment() {
    const order = this.data.order;
    wx.navigateTo({
      url: `/pages/payment/payment?orderId=${order.id}&orderNo=${order.orderNo}&amount=${order.payableAmount || order.totalAmount}`
    });
  },

  callShop() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567'
    });
  },

  onPullDownRefresh() {
    this.loadOrderDetail(this.data.orderId).then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
