<template>
  <div class="station-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">档口管理</h3>
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增档口
        </el-button>
      </div>

      <div class="station-cards">
        <el-row :gutter="20">
          <el-col :span="8" v-for="station in stationList" :key="station.id">
            <el-card shadow="hover" class="station-card">
              <div class="station-header">
                <div class="station-icon">
                  <span>{{ getStationIcon(station.code) }}</span>
                </div>
                <div class="station-basic">
                  <h4 class="station-name">{{ station.name }}</h4>
                  <span class="station-code">{{ station.code }}</span>
                </div>
              </div>
              
              <div class="station-stats">
                <div class="stat-item">
                  <span class="stat-label">待制作</span>
                  <span class="stat-value waiting">{{ station.stats?.pending || 0 }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">制作中</span>
                  <span class="stat-value preparing">{{ station.stats?.preparing || 0 }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">今日完成</span>
                  <span class="stat-value completed">{{ station.stats?.completed || 0 }}</span>
                </div>
              </div>

              <div class="station-info">
                <div class="info-row">
                  <span class="info-label">关联分类:</span>
                  <span class="info-value">{{ station.categoryCount || 0 }}个</span>
                </div>
                <div class="info-row">
                  <span class="info-label">排序:</span>
                  <span class="info-value">{{ station.sort }}</span>
                </div>
              </div>

              <div class="station-footer">
                <el-tag :type="station.status === 1 ? 'success' : 'info'" size="small">
                  {{ station.status === 1 ? '已启用' : '已禁用' }}
                </el-tag>
                <div class="card-actions">
                  <el-button type="primary" link size="small" @click="handleEdit(station)">编辑</el-button>
                  <el-button type="info" link size="small" @click="handleToggleStatus(station)">
                    {{ station.status === 1 ? '禁用' : '启用' }}
                  </el-button>
                  <el-button type="danger" link size="small" @click="handleDelete(station)">删除</el-button>
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑档口' : '新增档口'"
      width="500px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="stationFormRef"
        :model="stationForm"
        :rules="stationRules"
        label-width="100px"
      >
        <el-form-item label="档口名称" prop="name">
          <el-input v-model="stationForm.name" placeholder="如：凉菜间、热菜间" />
        </el-form-item>
        <el-form-item label="档口编码" prop="code">
          <el-input v-model="stationForm.code" placeholder="如：COLD, HOT, RICE" />
          <div class="form-tip">唯一标识，用于代码中识别不同档口</div>
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="stationForm.description"
            type="textarea"
            :rows="2"
            placeholder="档口描述说明"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="stationForm.sort" :min="0" :max="100" />
          <span class="form-tip">数字越小越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="stationForm.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
          <div class="form-tip">禁用后该档口将无法接收新订单</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getStationList, createStation, updateStation, deleteStation, updateStationStatus } from '@/api/station'

const stationList = ref([])
const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const stationFormRef = ref(null)

const stationForm = reactive({
  id: null,
  name: '',
  code: '',
  description: '',
  sort: 0,
  status: 1
})

const stationRules = {
  name: [{ required: true, message: '请输入档口名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入档口编码', trigger: 'blur' }]
}

const getStationIcon = (code) => {
  const icons = {
    COLD: '🥗',
    HOT: '🍳',
    RICE: '🍚',
    DRINK: '🧃',
    DESSERT: '🍰'
  }
  return icons[code?.toUpperCase()] || '🍽️'
}

const loadStationList = async () => {
  loading.value = true
  try {
    const res = await getStationList()
    if (res.success) {
      stationList.value = res.data.list || res.data || []
    }
  } catch (error) {
    console.error('Load station list error:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(stationForm, {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    sort: row.sort || 0,
    status: row.status
  })
  dialogVisible.value = true
}

const handleToggleStatus = async (row) => {
  const newStatus = row.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '禁用'
  
  try {
    const res = await updateStationStatus(row.id, newStatus)
    if (res.success) {
      ElMessage.success(`${action}成功`)
      loadStationList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Toggle status error:', error)
    ElMessage.error('操作失败')
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该档口吗？', '提示', {
      type: 'warning'
    })

    const res = await deleteStation(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadStationList()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Delete station error:', error)
    }
  }
}

const handleSubmit = async () => {
  const valid = await stationFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateStation(stationForm.id, stationForm)
    } else {
      res = await createStation(stationForm)
    }

    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadStationList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Submit station error:', error)
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  Object.assign(stationForm, {
    id: null,
    name: '',
    code: '',
    description: '',
    sort: 0,
    status: 1
  })
  stationFormRef.value?.resetFields()
}

onMounted(() => {
  loadStationList()
})
</script>

<style scoped>
.station-page {
  height: 100%;
}

.station-cards {
  padding: 10px 0;
}

.station-card {
  margin-bottom: 20px;
  transition: transform 0.3s;
}

.station-card:hover {
  transform: translateY(-4px);
}

.station-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.station-icon {
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  margin-right: 16px;
}

.station-basic {
  flex: 1;
}

.station-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.station-code {
  font-size: 13px;
  color: #999;
  font-family: monospace;
}

.station-stats {
  display: flex;
  justify-content: space-between;
  padding: 16px;
  background: #F5F7FA;
  border-radius: 8px;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 12px;
  color: #999;
  margin-bottom: 6px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
}

.stat-value.waiting {
  color: #FF6B6B;
}

.stat-value.preparing {
  color: #F59E0B;
}

.stat-value.completed {
  color: #10B981;
}

.station-info {
  margin-bottom: 16px;
  padding: 0 4px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-label {
  color: #999;
}

.info-value {
  color: #333;
  font-weight: 500;
}

.station-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 16px;
  border-top: 1px solid #EBEEF5;
}

.card-actions {
  display: flex;
  gap: 4px;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.dialog-footer {
  text-align: right;
}
</style>
