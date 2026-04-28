<template>
  <div class="statistics-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">数据统计</h3>
        <div class="header-actions">
          <el-select v-model="timeRange" placeholder="选择时间范围" style="width: 180px" @change="handleTimeRangeChange">
            <el-option label="今日" value="today" />
            <el-option label="昨日" value="yesterday" />
            <el-option label="本周" value="week" />
            <el-option label="本月" value="month" />
            <el-option label="自定义" value="custom" />
          </el-select>
          <el-date-picker
            v-if="timeRange === 'custom'"
            v-model="customRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            @change="loadStatistics"
          />
          <el-button type="primary" @click="loadStatistics">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </div>

      <div class="stats-cards">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="card-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
                <el-icon><Money /></el-icon>
              </div>
              <div class="card-info">
                <div class="card-value">¥{{ overview.totalRevenue?.toFixed(2) || '0.00' }}</div>
                <div class="card-label">总销售额</div>
                <div class="card-trend" :class="overview.revenueTrend >= 0 ? 'up' : 'down'">
                  <el-icon><TrendCharts v-if="overview.revenueTrend >= 0" /><TrendCharts v-else style="transform: rotate(180deg)" /></el-icon>
                  {{ Math.abs(overview.revenueTrend || 0) }}% 较上期
                </div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="card-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
                <el-icon><Document /></el-icon>
              </div>
              <div class="card-info">
                <div class="card-value">{{ overview.totalOrders || 0 }}</div>
                <div class="card-label">订单总数</div>
                <div class="card-trend" :class="overview.orderTrend >= 0 ? 'up' : 'down'">
                  <el-icon><TrendCharts v-if="overview.orderTrend >= 0" /><TrendCharts v-else style="transform: rotate(180deg)" /></el-icon>
                  {{ Math.abs(overview.orderTrend || 0) }}% 较上期
                </div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="card-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
                <el-icon><User /></el-icon>
              </div>
              <div class="card-info">
                <div class="card-value">{{ overview.totalCustomers || 0 }}</div>
                <div class="card-label">服务客人数</div>
                <div class="card-trend" :class="overview.customerTrend >= 0 ? 'up' : 'down'">
                  <el-icon><TrendCharts v-if="overview.customerTrend >= 0" /><TrendCharts v-else style="transform: rotate(180deg)" /></el-icon>
                  {{ Math.abs(overview.customerTrend || 0) }}% 较上期
                </div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="card-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
                <el-icon><Clock /></el-icon>
              </div>
              <div class="card-info">
                <div class="card-value">{{ overview.avgCookTime || 0 }}分钟</div>
                <div class="card-label">平均出餐时长</div>
                <div class="card-trend" :class="overview.cookTimeTrend <= 0 ? 'up' : 'down'">
                  <el-icon><TrendCharts v-if="overview.cookTimeTrend <= 0" /><TrendCharts v-else style="transform: rotate(180deg)" /></el-icon>
                  {{ Math.abs(overview.cookTimeTrend || 0) }}% {{ overview.cookTimeTrend <= 0 ? '效率提升' : '效率下降' }}
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <div class="charts-section">
        <el-row :gutter="20">
          <el-col :span="16">
            <el-card shadow="hover" class="chart-card">
              <template #header>
                <div class="card-header">
                  <span>销售趋势</span>
                  <el-radio-group v-model="salesChartType" size="small">
                    <el-radio-button value="amount">金额</el-radio-button>
                    <el-radio-button value="count">订单数</el-radio-button>
                  </el-radio-group>
                </div>
              </template>
              <div ref="salesChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
          <el-col :span="8">
            <el-card shadow="hover" class="chart-card">
              <template #header>
                <span>分类销售占比</span>
              </template>
              <div ref="categoryChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <div class="charts-section">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-card shadow="hover" class="chart-card">
              <template #header>
                <div class="card-header">
                  <span>热门菜品排行 Top 10</span>
                  <el-select v-model="dishRankType" size="small" placeholder="排序方式" @change="updateDishRank">
                    <el-option label="按销量" value="sales" />
                    <el-option label="按销售额" value="revenue" />
                  </el-select>
                </div>
              </template>
              <div ref="dishRankChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
          <el-col :span="12">
            <el-card shadow="hover" class="chart-card">
              <template #header>
                <div class="card-header">
                  <span>出餐时长分析</span>
                  <el-select v-model="cookTimeType" size="small" placeholder="统计维度" @change="updateCookTimeChart">
                    <el-option label="按时段" value="hour" />
                    <el-option label="按档口" value="station" />
                  </el-select>
                </div>
              </template>
              <div ref="cookTimeChartRef" class="chart-container"></div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <div class="tables-section">
        <el-card shadow="hover">
          <template #header>
            <span>详细数据报表</span>
          </template>
          <el-tabs v-model="detailTab">
            <el-tab-pane label="订单明细" name="orders">
              <el-table :data="orderDetailList" stripe style="width: 100%" size="small">
                <el-table-column prop="orderNo" label="订单号" width="180" />
                <el-table-column prop="tableNumber" label="桌号" width="80" align="center" />
                <el-table-column prop="totalAmount" label="订单金额" width="100" align="right">
                  <template #default="{ row }">
                    <span>¥{{ row.totalAmount?.toFixed(2) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="status" label="状态" width="90">
                  <template #default="{ row }">
                    <el-tag size="small">{{ getStatusText(row.status) }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="createdAt" label="下单时间" width="160">
                  <template #default="{ row }">
                    <span>{{ formatTime(row.createdAt) }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
            <el-tab-pane label="菜品销售明细" name="dishes">
              <el-table :data="dishDetailList" stripe style="width: 100%" size="small">
                <el-table-column prop="dishName" label="菜品名称" min-width="150" />
                <el-table-column prop="categoryName" label="分类" width="100" />
                <el-table-column prop="quantity" label="销售数量" width="100" align="center" sortable />
                <el-table-column prop="revenue" label="销售额" width="120" align="right" sortable>
                  <template #default="{ row }">
                    <span>¥{{ row.revenue?.toFixed(2) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="avgPrice" label="客单价" width="100" align="right">
                  <template #default="{ row }">
                    <span>¥{{ row.avgPrice?.toFixed(2) }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, computed } from 'vue'
import * as echarts from 'echarts'
import { getStatistics, getSalesTrend, getHotDishes, getCookTimeStatistics } from '@/api/statistics'
import dayjs from 'dayjs'

const timeRange = ref('today')
const customRange = ref([])
const salesChartType = ref('amount')
const dishRankType = ref('sales')
const cookTimeType = ref('hour')
const detailTab = ref('orders')

const salesChartRef = ref(null)
const categoryChartRef = ref(null)
const dishRankChartRef = ref(null)
const cookTimeChartRef = ref(null)

let salesChart = null
let categoryChart = null
let dishRankChart = null
let cookTimeChart = null

const overview = reactive({
  totalRevenue: 125680.50,
  revenueTrend: 12.5,
  totalOrders: 328,
  orderTrend: 8.2,
  totalCustomers: 856,
  customerTrend: 6.8,
  avgCookTime: 15,
  cookTimeTrend: -3.2
})

const salesTrendData = ref({
  labels: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'],
  amounts: [1200, 800, 500, 3200, 5600, 4200, 1800, 600, 400, 2800, 6500, 5800, 3200, 1500],
  counts: [12, 8, 5, 32, 56, 42, 18, 6, 4, 28, 65, 58, 32, 15]
})

const categoryData = ref([
  { name: '热菜', value: 45600 },
  { name: '凉菜', value: 18900 },
  { name: '主食', value: 12500 },
  { name: '饮品', value: 8900 },
  { name: '甜点', value: 5200 }
])

const hotDishes = ref([
  { name: '宫保鸡丁', sales: 256, revenue: 12800 },
  { name: '糖醋里脊', sales: 198, revenue: 11880 },
  { name: '红烧肉', sales: 176, revenue: 14080 },
  { name: '麻婆豆腐', sales: 168, revenue: 5040 },
  { name: '鱼香肉丝', sales: 154, revenue: 7700 },
  { name: '水煮鱼', sales: 132, revenue: 13200 },
  { name: '回锅肉', sales: 128, revenue: 7680 },
  { name: '炒饭', sales: 116, revenue: 3480 },
  { name: '可乐', sales: 98, revenue: 588 },
  { name: '紫菜蛋花汤', sales: 86, revenue: 1720 }
])

const cookTimeData = ref({
  hours: ['10:00', '11:00', '12:00', '13:00', '17:00', '18:00', '19:00', '20:00'],
  times: [12, 15, 18, 16, 14, 17, 20, 15],
  stations: ['凉菜间', '热菜间', '主食间', '饮品间'],
  stationTimes: [8, 18, 15, 5]
})

const orderDetailList = ref([])
const dishDetailList = ref([])

const colors = ['#667eea', '#f5576c', '#4facfe', '#43e97b', '#f093fb']

const getStatusText = (status) => {
  const texts = { pending: '待支付', confirmed: '已支付', preparing: '制作中', completed: '已完成', cancelled: '已取消' }
  return texts[status] || status
}

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

const initSalesChart = () => {
  if (!salesChartRef.value) return
  salesChart = echarts.init(salesChartRef.value)
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: salesTrendData.value.labels
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: (value) => salesChartType.value === 'amount' ? `¥${value}` : value
      }
    },
    series: [{
      name: salesChartType.value === 'amount' ? '销售额' : '订单数',
      type: 'line',
      smooth: true,
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(102, 126, 234, 0.3)' },
          { offset: 1, color: 'rgba(102, 126, 234, 0.05)' }
        ])
      },
      lineStyle: { color: '#667eea', width: 2 },
      itemStyle: { color: '#667eea' },
      data: salesChartType.value === 'amount' ? salesTrendData.value.amounts : salesTrendData.value.counts
    }]
  }
  
  salesChart.setOption(option)
  window.addEventListener('resize', () => salesChart.resize())
}

const initCategoryChart = () => {
  if (!categoryChartRef.value) return
  categoryChart = echarts.init(categoryChartRef.value)
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: ¥{c} ({d}%)'
    },
    legend: { orient: 'vertical', left: 'left', top: 'center' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['60%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      labelLine: { show: false },
      data: categoryData.value.map((item, index) => ({
        name: item.name,
        value: item.value,
        itemStyle: { color: colors[index % colors.length] }
      }))
    }]
  }
  
  categoryChart.setOption(option)
  window.addEventListener('resize', () => categoryChart.resize())
}

const initDishRankChart = () => {
  if (!dishRankChartRef.value) return
  dishRankChart = echarts.init(dishRankChartRef.value)
  
  const data = dishRankType.value === 'sales' 
    ? hotDishes.value.map(d => ({ name: d.name, value: d.sales }))
    : hotDishes.value.map(d => ({ name: d.name, value: d.revenue }))
  
  data.sort((a, b) => b.value - a.value)
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const item = params[0]
        return `${item.name}<br/>${dishRankType.value === 'sales' ? '销量' : '销售额'}: ${dishRankType.value === 'sales' ? item.value : '¥' + item.value.toFixed(2)}`
      }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'value',
      axisLabel: {
        formatter: (value) => dishRankType.value === 'revenue' ? `¥${value}` : value
      }
    },
    yAxis: {
      type: 'category',
      data: data.map(d => d.name).reverse(),
      axisLabel: { fontSize: 12 }
    },
    series: [{
      type: 'bar',
      data: data.map(d => d.value).reverse(),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#667eea' },
          { offset: 1, color: '#764ba2' }
        ]),
        borderRadius: [0, 4, 4, 0]
      }
    }]
  }
  
  dishRankChart.setOption(option)
  window.addEventListener('resize', () => dishRankChart.resize())
}

const initCookTimeChart = () => {
  if (!cookTimeChartRef.value) return
  cookTimeChart = echarts.init(cookTimeChartRef.value)
  
  const data = cookTimeType.value === 'hour' 
    ? { xAxis: cookTimeData.value.hours, data: cookTimeData.value.times }
    : { xAxis: cookTimeData.value.stations, data: cookTimeData.value.stationTimes }
  
  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: '{b}<br/>出餐时长: {c}分钟'
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.xAxis
    },
    yAxis: {
      type: 'value',
      name: '分钟',
      axisLabel: { formatter: '{value}分' }
    },
    series: [{
      type: 'bar',
      data: data.data,
      barWidth: '50%',
      itemStyle: {
        color: (params) => {
          const value = params.value
          if (value <= 10) return '#10B981'
          if (value <= 20) return '#F59E0B'
          return '#FF6B6B'
        },
        borderRadius: [4, 4, 0, 0]
      }
    }],
    markLine: {
      data: [{ yAxis: 15, label: { formatter: '标准线 15分' } }]
    }
  }
  
  cookTimeChart.setOption(option)
  window.addEventListener('resize', () => cookTimeChart.resize())
}

const updateDishRank = () => {
  nextTick(() => initDishRankChart())
}

const updateCookTimeChart = () => {
  nextTick(() => initCookTimeChart())
}

const loadStatistics = async () => {
  try {
    const params = { range: timeRange.value }
    if (timeRange.value === 'custom' && customRange.value.length === 2) {
      params.startDate = customRange.value[0]
      params.endDate = customRange.value[1]
    }

    const [trendRes, dishesRes, cookTimeRes] = await Promise.all([
      getSalesTrend(params),
      getHotDishes(params),
      getCookTimeStatistics(params)
    ])

    if (trendRes.success && trendRes.data) {
      salesTrendData.value = trendRes.data
    }
    if (dishesRes.success && dishesRes.data) {
      hotDishes.value = dishesRes.data.list || dishesRes.data
    }
    if (cookTimeRes.success && cookTimeRes.data) {
      cookTimeData.value = cookTimeRes.data
    }

    nextTick(() => {
      initSalesChart()
      initCategoryChart()
      initDishRankChart()
      initCookTimeChart()
    })
  } catch (error) {
    console.error('Load statistics error:', error)
    nextTick(() => {
      initSalesChart()
      initCategoryChart()
      initDishRankChart()
      initCookTimeChart()
    })
  }
}

const handleTimeRangeChange = () => {
  loadStatistics()
}

onMounted(() => {
  nextTick(() => {
    loadStatistics()
  })
})
</script>

<style scoped>
.statistics-page {
  height: 100%;
  overflow-y: auto;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.stats-cards {
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  padding: 16px;
}

.card-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20px;
}

.card-icon .el-icon {
  font-size: 32px;
  color: #fff;
}

.card-info {
  flex: 1;
}

.card-value {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  margin-bottom: 4px;
}

.card-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 6px;
}

.card-trend {
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.card-trend.up {
  color: #10B981;
}

.card-trend.down {
  color: #FF6B6B;
}

.charts-section {
  margin-bottom: 24px;
}

.chart-card {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-container {
  height: 350px;
  width: 100%;
}

.tables-section {
  margin-bottom: 24px;
}

:deep(.el-tabs__header) {
  margin-bottom: 16px;
}
</style>
