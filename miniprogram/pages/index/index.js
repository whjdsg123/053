const app = getApp();

Page({
  data: {
    userInfo: null,
    tableInfo: null,
    banners: [],
    categories: [],
    hotDishes: [],
    recommendedDishes: [],
    currentPromotions: [],
    isLoggedIn: false,
    loading: true
  },

  onLoad(options) {
    if (options.tableId) {
      this.scanTable(options.tableId);
    }
    this.init();
  },

  onShow() {
    this.checkLoginStatus();
    this.loadData();
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  init() {
    this.setData({
      banners: [
        { image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E9%A4%90%E5%8E%85%E8%8F%9C%E5%93%81%E5%B9%BF%E5%91%8A%E6%A8%AA%E5%B9%85%20%E7%83%AD%E9%97%A8%E6%8E%A8%E8%8D%90%20%E7%BE%8E%E9%A3%9F&image_size=landscape_16_9', link: '' },
        { image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E6%96%B0%E5%93%81%E4%B8%8A%E5%B8%82%E6%8E%A8%E5%B9%BF%E5%9B%BE%E7%89%87%20%E5%B7%9D%E8%8F%9C%20%E7%BE%8E%E9%A3%9F&image_size=landscape_16_9', link: '' },
        { image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E4%BC%98%E6%83%A0%E6%B4%BB%E5%8A%A8%E6%A8%AA%E5%B9%85%20%E6%BB%A1%E5%87%8F%E4%BC%98%E6%83%A0%20%E9%A4%90%E5%8E%85&image_size=landscape_16_9', link: '' }
      ]
    });
  },

  checkLoginStatus() {
    const isLoggedIn = !!app.globalData.token && !!app.globalData.userInfo;
    this.setData({
      isLoggedIn,
      userInfo: app.globalData.userInfo,
      tableInfo: app.getTableInfo()
    });
  },

  async loadData() {
    this.setData({ loading: true });
    
    try {
      await Promise.all([
        this.loadCategories(),
        this.loadHotDishes(),
        this.loadRecommendedDishes(),
        this.loadPromotions()
      ]);
    } catch (error) {
      console.error('加载数据失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadCategories() {
    try {
      const result = await app.request({
        url: '/categories',
        method: 'GET',
        data: { status: 1 }
      });

      if (result.success) {
        this.setData({
          categories: result.data.list || result.data || []
        });
      }
    } catch (error) {
      console.error('加载分类失败:', error);
    }
  },

  async loadHotDishes() {
    try {
      const result = await app.request({
        url: '/dishes',
        method: 'GET',
        data: { isHot: true, status: 'available', pageSize: 8 }
      });

      if (result.success) {
        this.setData({
          hotDishes: result.data.list || result.data || []
        });
      }
    } catch (error) {
      console.error('加载热门菜品失败:', error);
    }
  },

  async loadRecommendedDishes() {
    try {
      const result = await app.request({
        url: '/dishes',
        method: 'GET',
        data: { isRecommended: true, status: 'available', pageSize: 8 }
      });

      if (result.success) {
        this.setData({
          recommendedDishes: result.data.list || result.data || []
        });
      }
    } catch (error) {
      console.error('加载推荐菜品失败:', error);
    }
  },

  async loadPromotions() {
    try {
      const result = await app.request({
        url: '/promotions/active',
        method: 'GET'
      });

      if (result.success) {
        this.setData({
          currentPromotions: result.data || []
        });
      }
    } catch (error) {
      console.error('加载活动失败:', error);
    }
  },

  async handleLogin() {
    wx.showLoading({ title: '登录中...' });
    
    try {
      await app.login();
      this.checkLoginStatus();
      wx.hideLoading();
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: error.message || '登录失败',
        icon: 'none'
      });
    }
  },

  async scanTable(tableId) {
    if (!tableId) {
      this.scanQRCode();
      return;
    }

    try {
      const result = await app.request({
        url: `/tables/qrcode/${tableId}`,
        method: 'GET'
      });

      if (result.success) {
        const tableInfo = result.data;
        app.setTableInfo(tableInfo);
        this.setData({ tableInfo });
        
        wx.showModal({
          title: '已扫码入座',
          content: `桌号: ${tableInfo.tableNumber}\n${tableInfo.tableName || ''}`,
          showCancel: false
        });
      }
    } catch (error) {
      wx.showToast({
        title: error.message || '扫码失败',
        icon: 'none'
      });
    }
  },

  scanQRCode() {
    wx.scanCode({
      success: (res) => {
        const result = res.result;
        console.log('扫码结果:', result);
        
        if (result.includes('tableId=')) {
          const tableId = result.match(/tableId=(\d+)/)?.[1];
          if (tableId) {
            this.scanTable(tableId);
          }
        } else {
          wx.showToast({
            title: '无效的二维码',
            icon: 'none'
          });
        }
      },
      fail: () => {
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        });
      }
    });
  },

  viewDish(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/menu/menu?dishId=${id}`
    });
  },

  addToCart(e) {
    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再点餐',
        success: (res) => {
          if (res.confirm) {
            this.handleLogin();
          }
        }
      });
      return;
    }

    const { dish } = e.currentTarget.dataset;
    
    app.addToCart({
      dishId: dish.id,
      dishName: dish.name,
      dishImage: dish.image,
      price: dish.discountPrice || dish.price,
      originalPrice: dish.price,
      spiciness: dish.spiciness,
      specification: null,
      quantity: 1
    });
  },

  goToMenu() {
    wx.switchTab({
      url: '/pages/menu/menu'
    });
  },

  goToCart() {
    wx.switchTab({
      url: '/pages/cart/cart'
    });
  },

  goToOrders() {
    if (!this.data.isLoggedIn) {
      this.handleLogin();
      return;
    }
    wx.switchTab({
      url: '/pages/orders/orders'
    });
  },

  goToQueue() {
    wx.navigateTo({
      url: '/pages/queue/queue'
    });
  },

  clearTable() {
    wx.showModal({
      title: '提示',
      content: '确定要清空桌号吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearTableInfo();
          this.setData({ tableInfo: null });
          wx.showToast({
            title: '已清空',
            icon: 'success'
          });
        }
      }
    });
  },

  onBannerTap(e) {
    const { index } = e.currentTarget.dataset;
    const banner = this.data.banners[index];
    if (banner.link) {
      wx.navigateTo({
        url: banner.link
      });
    }
  }
});
