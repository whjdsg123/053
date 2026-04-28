const app = getApp();

Page({
  data: {
    cart: [],
    cartTotal: { totalQuantity: 0, totalAmount: 0 },
    tableInfo: null,
    isLoggedIn: false,
    peopleCount: 1,
    remark: '',
    submitting: false
  },

  onLoad(options) {
    this.init();
  },

  onShow() {
    this.checkLoginStatus();
    this.loadCart();
  },

  init() {
    this.setData({
      tableInfo: app.getTableInfo()
    });
  },

  checkLoginStatus() {
    const isLoggedIn = !!app.globalData.token;
    this.setData({ isLoggedIn });
  },

  loadCart() {
    const cart = app.globalData.cart;
    const cartTotal = app.getCartTotal();
    
    this.setData({
      cart,
      cartTotal
    });
  },

  decreaseQuantity(e) {
    const { cartId } = e.currentTarget.dataset;
    const item = this.data.cart.find(c => c.cartId === cartId);
    
    if (item) {
      if (item.quantity > 1) {
        app.updateCartItem(cartId, item.quantity - 1);
      } else {
        app.removeFromCart(cartId);
      }
      this.loadCart();
    }
  },

  increaseQuantity(e) {
    const { cartId } = e.currentTarget.dataset;
    const item = this.data.cart.find(c => c.cartId === cartId);
    
    if (item) {
      app.updateCartItem(cartId, item.quantity + 1);
      this.loadCart();
    }
  },

  removeItem(e) {
    const { cartId } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '提示',
      content: '确定要移除这个菜品吗？',
      success: (res) => {
        if (res.confirm) {
          app.removeFromCart(cartId);
          this.loadCart();
        }
      }
    });
  },

  onPeopleCountChange(e) {
    const { value } = e.detail;
    this.setData({ peopleCount: parseInt(value) });
  },

  onRemarkInput(e) {
    const { value } = e.detail;
    this.setData({ remark: value });
  },

  async submitOrder() {
    if (this.data.submitting) return;

    if (this.data.cart.length === 0) {
      wx.showToast({
        title: '购物车为空',
        icon: 'none'
      });
      return;
    }

    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再下单',
        success: (res) => {
          if (res.confirm) {
            app.login().then(() => {
              this.checkLoginStatus();
            });
          }
        }
      });
      return;
    }

    wx.showModal({
      title: '确认下单',
      content: `共${this.data.cartTotal.totalQuantity}件商品，合计¥${this.data.cartTotal.totalAmount}`,
      success: async (res) => {
        if (res.confirm) {
          this.doSubmitOrder();
        }
      }
    });
  },

  async doSubmitOrder() {
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中...' });

    try {
      const tableInfo = this.data.tableInfo;
      const orderData = {
        tableId: tableInfo?.id,
        tableNumber: tableInfo?.tableNumber,
        items: this.data.cart.map(item => ({
          dishId: item.dishId,
          quantity: item.quantity,
          specification: item.specification,
          specificationText: item.specificationText,
          remark: item.remark
        })),
        peopleCount: this.data.peopleCount,
        remark: this.data.remark
      };

      const result = await app.request({
        url: '/orders',
        method: 'POST',
        data: orderData
      });

      if (result.success) {
        const { orderId, orderNo, payableAmount } = result.data;
        
        app.clearCart();
        this.loadCart();

        wx.hideLoading();
        
        wx.redirectTo({
          url: `/pages/payment/payment?orderId=${orderId}&orderNo=${orderNo}&amount=${payableAmount}`
        });
      } else {
        wx.hideLoading();
        wx.showToast({
          title: result.message || '下单失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: error.message || '下单失败',
        icon: 'none'
      });
    } finally {
      this.setData({ submitting: false });
    }
  },

  goToMenu() {
    wx.switchTab({
      url: '/pages/menu/menu'
    });
  },

  goToLogin() {
    app.login().then(() => {
      this.checkLoginStatus();
    });
  }
});
