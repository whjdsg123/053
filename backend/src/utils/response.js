const response = {
  success(data = null, message = '操作成功') {
    return {
      code: 200,
      success: true,
      message,
      data,
      timestamp: Date.now()
    };
  },

  error(message = '操作失败', code = 500, data = null) {
    return {
      code,
      success: false,
      message,
      data,
      timestamp: Date.now()
    };
  },

  paginate(list, total, page, pageSize) {
    return {
      list,
      pagination: {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        total: parseInt(total),
        totalPages: Math.ceil(total / pageSize)
      }
    };
  }
};

module.exports = response;
