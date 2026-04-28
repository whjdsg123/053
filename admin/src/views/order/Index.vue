<template>
  <div class="order-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">订单管理</h3>
        <div class="header-actions">
          <el-button type="primary" @click="handleExport">
            <el-icon><Download /></el-icon>
            导出订单
          </el-button>
        </div>
      </div>

      <div class="search-bar">
        <el-form :inline="true" :model="searchForm">
          <el-form-item label="订单号">
            <el-input v-model="searchForm.orderNo" placeholder="请输入订单号" clearable />
          </el-form-item>
          <el-form-item label="桌号">
            <el-input v-model="searchForm.tableNumber" placeholder="请输入桌号" clearable />
          </el-form-item>
          <el-form-item label="订单状态">
            <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
              <el-option label="待支付" value="pending" />
              <el-option label="已支付" value="confirmed" />
              <el-option label="制作中" value="preparing" />
              <el-option label="已完成" value="completed" />
              <el-option label="已取消" value="cancelled" />
            </el-select>
          </el-form-item>
          <el-form-item label="下单时间">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-table
        :data="orderList"
        v-loading="loading"
        stripe
        style="width: 100%"
        @row-click="handleViewDetail"
      >
        <el-table-column prop="orderNo" label="订单号" width="180">
          <template #default="{ row }">
            <span class="order-no">{{ row.orderNo }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="tableNumber" label="桌号" width="80" align="center">
          <template #default="{ row }">
            <el-tag size="small">{{ row.tableNumber || '-' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="guestCount" label="用餐人数" width="90" align="center">
          <template #default="{ row }">
            <span>{{ row.guestCount || 1 }}人</span>
          </template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="订单金额" width="120" align="right">
          <template #default="{ row }">
            <span class="amount">¥{{ row.totalAmount?.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="discountAmount" label="优惠金额" width="100" align="right">
          <template #default="{ row }">
            <span class="discount">-¥{{ row.discountAmount?.toFixed(2) || '0.00' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="payAmount" label="实付金额" width="120" align="right">
          <template #default="{ row }">
            <span class="pay-amount">¥{{ row.payAmount?.toFixed(2) || row.totalAmount?.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="订单状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="paymentStatus" label="支付状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.paymentStatus === 'paid' ? 'success' : 'info'" size="small">
              {{ row.paymentStatus === 'paid' ? '已支付' : '待支付' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="下单时间" width="160">
          <template #default="{ row }">
            <span>{{ formatTime(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="table-actions">
              <el-button type="primary" link size="small" @click.stop="handleViewDetail(row)">
                详情
              </el-button>
              <el-button
                v-if="row.status === 'pending'"
                type="success"
                link
                size="small"
                @click.stop="handleConfirm(row)"
              >
                确认接单
              </el-button>
              <el-button
                v-if="row.status === 'pending' || row.status === 'confirmed'"
                type="danger"
                link
                size="small"
                @click.stop="handleCancel(row)"
              >
                取消订单
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <el-dialog
      v-model="detailDialogVisible"
      title="订单详情"
      width="700px"
    >
      <div v-if="currentOrder" class="order-detail">
        <div class="detail-section">
          <h4 class="section-title">基本信息</h4>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="订单号">{{ currentOrder.orderNo }}</el-descriptions-item>
            <el-descriptions-item label="桌号">{{ currentOrder.tableNumber || '-' }}</el-descriptions-item>
            <el-descriptions-item label="用餐人数">{{ currentOrder.guestCount || 1 }}人</el-descriptions-item>
            <el-descriptions-item label="下单时间">{{ formatTime(currentOrder.createdAt) }}</el-descriptions-item>
            <el-descriptions-item label="订单状态">
              <el-tag :type="getStatusType(currentOrder.status)" size="small">
                {{ getStatusText(currentOrder.status) }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="支付状态">
              <el-tag :type="currentOrder.paymentStatus === 'paid' ? 'success' : 'info'" size="small">
                {{ currentOrder.paymentStatus === 'paid' ? '已支付' : '待支付' }}
              </el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <h4 class="section-title">订单商品</h4>
          <el-table :data="currentOrder.items" stripe size="small">
            <el-table-column prop="dishName" label="菜品名称" min-width="150" />
            <el-table-column prop="specification" label="规格" width="80">
              <template #default="{ row }">
                <span>{{ row.specification || '-' }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="spiciness" label="辣度" width="70">
              <template #default="{ row }">
                <span v-if="row.spiciness > 0">{{ '🌶️'.repeat(row.spiciness) }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="quantity" label="数量" width="70" align="center" />
            <el-table-column prop="price" label="单价" width="90" align="right">
              <template #default="{ row }">
                <span>¥{{ row.price?.toFixed(2) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="subtotal" label="小计" width="90" align="right">
              <template #default="{ row }">
                <span>¥{{ (row.price * row.quantity)?.toFixed(2) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="cookStatus" label="制作状态" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="getCookStatusType(row.cookStatus)" size="small">
                  {{ getCookStatusText(row.cookStatus) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div class="detail-section">
          <h4 class="section-title">金额明细</h4>
          <div class="amount-detail">
            <div class="amount-row">
              <span class="amount-label">商品总额</span>
              <span class="amount-value">¥{{ currentOrder.totalAmount?.toFixed(2) }}</span>
            </div>
            <div class="amount-row" v-if="currentOrder.discountAmount > 0">
              <span class="amount-label">优惠金额</span>
              <span class="amount-value discount">-¥{{ currentOrder.discountAmount?.toFixed(2) }}</span>
            </div>
            <div class="amount-row total">
              <span class="amount-label">实付金额</span>
              <span class="amount-value">¥{{ (currentOrder.payAmount || currentOrder.totalAmount)?.toFixed(2) }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section" v-if="currentOrder.remark">
          <h4 class="section-title">订单备注</h4>
          <div class="remark-content">{{ currentOrder.remark }}</div>
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button v-if="currentOrder?.status === 'pending'" type="success" @click="handleConfirm(currentOrder)">
            确认接单
          </el-button>
          <el-button v-if="currentOrder?.status === 'pending' || currentOrder?.status === 'confirmed'" type="danger" @click="handleCancel(currentOrder)">
            取消订单
          </el-button>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderList, getOrder, updateOrderStatus } from '@/api/order'
import dayjs from 'dayjs'

const loading = ref(false)
const detailDialogVisible = ref(false)
const currentOrder = ref(null)

const searchForm = reactive({
  orderNo: '',
  tableNumber: '',
  status: ''
})

const dateRange = ref([])
const orderList = ref([])

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    confirmed: 'primary',
    preparing: 'info',
    completed: 'success',
    cancelled: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待支付',
    confirmed: '已支付',
    preparing: '制作中',
    completed: '已完成',
    cancelled: '已取消'
  }
  return texts[status] || status
}

const getCookStatusType = (status) => {
  const types = {
    pending: 'info',
    preparing: 'warning',
    completed: 'success'
  }
  return types[status] || 'info'
}

const getCookStatusText = (status) => {
  const texts = {
    pending: '待制作',
    preparing: '制作中',
    completed: '已完成'
  }
  return texts[status] || status
}

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

const loadOrderList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...searchForm
    }

    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dayjs(dateRange.value[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(dateRange.value[1]).format('YYYY-MM-DD')
    }

    const res = await getOrderList(params)
    if (res.success) {
      orderList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    }
  } catch (error) {
    console.error('Load order list error:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadOrderList()
}

const handleReset = () => {
  searchForm.orderNo = ''
  searchForm.tableNumber = ''
  searchForm.status = ''
  dateRange.value = []
  pagination.page = 1
  loadOrderList()
}

const handlePageChange = () => {
  loadOrderList()
}

const handleViewDetail = async (row) => {
  try {
    const res = await getOrder(row.id)
    if (res.success) {
      currentOrder.value = res.data
      detailDialogVisible.value = true
    }
  } catch (error) {
    console.error('Load order detail error:', error)
    ElMessage.error('加载详情失败')
  }
}

const handleConfirm = async (order) => {
  try {
    await ElMessageBox.confirm('确定要确认该订单吗？', '提示', {
      type: 'warning'
    })

    const res = await updateOrderStatus(order.id, 'confirmed')
    if (res.success) {
      ElMessage.success('确认成功')
      detailDialogVisible.value = false
      loadOrderList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Confirm order error:', error)
    }
  }
}

const handleCancel = async (order) => {
  try {
    await ElMessageBox.confirm('确定要取消该订单吗？', '提示', {
      type: 'warning'
    })

    const res = await updateOrderStatus(order.id, 'cancelled')
    if (res.success) {
      ElMessage.success('取消成功')
      detailDialogVisible.value = false
      loadOrderList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Cancel order error:', error)
    }
  }
}

const handleExport = () => {
  ElMessage.info('导出功能开发中...')
}

onMounted(() => {
  loadOrderList()
})
</script>

<style scoped>
.order-page {
  height: 100%;
}

.search-bar {
  margin-bottom: 16px;
}

.order-no {
  font-family: monospace;
  font-size: 13px;
}

.amount {
  font-weight: 600;
  color: #333;
}

.discount {
  color: #FF6B6B;
}

.pay-amount {
  font-weight: 700;
  color: #FF6B6B;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.order-detail {
  padding: 10px 0;
}

.detail-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #EBEEF5;
}

.amount-detail {
  background: #F5F7FA;
  border-radius: 8px;
  padding: 16px;
}

.amount-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
}

.amount-row:last-child {
  margin-bottom: 0;
}

.amount-row.total {
  font-size: 16px;
  font-weight: 600;
  padding-top: 12px;
  border-top: 1px dashed #DCDFE6;
}

.amount-label {
  color: #666;
}

.amount-value {
  color: #333;
}

.amount-value.discount {
  color: #FF6B6B;
}

.remark-content {
  padding: 12px;
  background: #F5F7FA;
  border-radius: 4px;
  color: #666;
  line-height: 1.6;
}

.dialog-footer {
  text-align: right;
}
</style>
