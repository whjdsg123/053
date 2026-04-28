const app = getApp();

Page({
  data: {
    tabs: [
      { key: '', label: '全部', value: '' },
      { key: 'pending', label: '待支付', value: 'pending' },
      { key: 'confirmed', label: '制作中', value: 'confirmed' },
      { key: 'ready', label: '待取餐', value: 'ready' },
      { key: 'completed', label: '已完成', value: 'completed' }
    ],
    currentTab: '',
    orders: [],
    loading: true,
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoggedIn: false
  },

  onLoad() {
    this.checkLoginStatus();
  },

  onShow() {
    this.checkLoginStatus();
    if (this.data.isLoggedIn) {
      this.loadOrders(true);
    }
  },

  checkLoginStatus() {
    const isLoggedIn = !!app.globalData.token;
    this.setData({ isLoggedIn });
  },

  async loadOrders(refresh = false) {
    if (refresh) {
      this.setData({
        page: 1,
        orders: [],
        hasMore: true
      });
    }

    if (!this.data.hasMore) return;

    this.setData({ loading: true });

    try {
      const params = {
        page: this.data.page,
        pageSize: this.data.pageSize
      };

      if (this.data.currentTab) {
        params.status = this.data.currentTab;
      }

      const result = await app.request({
        url: '/users/orders',
        method: 'GET',
        data: params
      });

      if (result.success) {
        const { list, pagination } = result.data;
        
        this.setData({
          orders: refresh ? list : [...this.data.orders, ...list],
          hasMore: pagination.page < pagination.totalPages,
          page: this.data.page + 1
        });
      }
    } catch (error) {
      console.error('加载订单失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  switchTab(e) {
    const { key } = e.currentTarget.dataset;
    this.setData({
      currentTab: key
    });
    this.loadOrders(true);
  },

  viewOrderDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${id}`
    });
  },

  async cancelOrder(e) {
    const { id } = e.currentTarget.dataset;

    wx.showModal({
      title: '提示',
      content: '确定要取消这个订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await app.request({
              url: `/orders/${id}/cancel`,
              method: 'POST',
              data: { reason: '用户取消' }
            });

            if (result.success) {
              wx.showToast({
                title: '已取消',
                icon: 'success'
              });
              this.loadOrders(true);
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

  goToPayment(e) {
    const { id, orderNo, amount } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/payment/payment?orderId=${id}&orderNo=${orderNo}&amount=${amount}`
    });
  },

  goToLogin() {
    app.login().then(() => {
      this.checkLoginStatus();
      if (this.data.isLoggedIn) {
        this.loadOrders(true);
      }
    });
  },

  onPullDownRefresh() {
    this.loadOrders(true).then(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadOrders();
    }
  }
});
