<template>
  <div class="category-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">分类管理</h3>
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增分类
        </el-button>
      </div>

      <div class="category-grid">
        <el-card
          v-for="cat in categoryList"
          :key="cat.id"
          shadow="hover"
          class="category-card"
        >
          <div class="card-header">
            <div class="category-icon" :style="{ backgroundColor: cat.color || '#409EFF' }">
              <span>{{ cat.icon || '📋' }}</span>
            </div>
            <div class="card-actions">
              <el-dropdown trigger="click">
                <el-button type="primary" link>
                  <el-icon><MoreFilled /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="handleEdit(cat)">编辑</el-dropdown-item>
                    <el-dropdown-item @click="handleToggleStatus(cat)">
                      {{ cat.status === 1 ? '禁用' : '启用' }}
                    </el-dropdown-item>
                    <el-dropdown-item divided @click="handleDelete(cat)" class="text-danger">删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
          <div class="card-body">
            <h4 class="category-name">{{ cat.name }}</h4>
            <div class="category-stats">
              <span>菜品数量: {{ cat.dishCount || 0 }}</span>
            </div>
            <div class="category-meta">
              <span>排序: {{ cat.sort }}</span>
              <span class="station-info">
                档口: {{ cat.station?.name || '未关联' }}
              </span>
            </div>
          </div>
          <div class="card-footer">
            <el-tag :type="cat.status === 1 ? 'success' : 'info'" size="small">
              {{ cat.status === 1 ? '已启用' : '已禁用' }}
            </el-tag>
          </div>
        </el-card>
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑分类' : '新增分类'"
      width="500px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="categoryFormRef"
        :model="categoryForm"
        :rules="categoryRules"
        label-width="100px"
      >
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="关联档口" prop="stationId">
          <el-select v-model="categoryForm.stationId" placeholder="请选择关联档口" style="width: 100%">
            <el-option
              v-for="station in stations"
              :key="station.id"
              :label="station.name"
              :value="station.id"
            />
          </el-select>
          <div class="form-tip">关联后，该分类下的菜品订单会自动发送到对应档口</div>
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="categoryForm.icon" placeholder="请输入emoji图标" maxlength="2">
            <template #prepend>
              <span>{{ categoryForm.icon || '📋' }}</span>
            </template>
          </el-input>
          <div class="form-tip">支持emoji图标，如：🍜、🥗、🍚</div>
        </el-form-item>
        <el-form-item label="颜色">
          <el-color-picker v-model="categoryForm.color" />
          <span class="color-preview" :style="{ backgroundColor: categoryForm.color }"></span>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="categoryForm.sort" :min="0" :max="100" />
          <span class="form-tip">数字越小越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="categoryForm.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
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
import { getCategoryList, createCategory, updateCategory, deleteCategory, updateCategoryStatus } from '@/api/category'
import { getStationList } from '@/api/station'

const categoryList = ref([])
const stations = ref([])
const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const categoryFormRef = ref(null)

const categoryForm = reactive({
  id: null,
  name: '',
  stationId: null,
  icon: '📋',
  color: '#409EFF',
  sort: 0,
  status: 1
})

const categoryRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

const loadCategoryList = async () => {
  loading.value = true
  try {
    const res = await getCategoryList()
    if (res.success) {
      categoryList.value = res.data.list || res.data || []
    }
  } catch (error) {
    console.error('Load category list error:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const loadStations = async () => {
  try {
    const res = await getStationList({ status: 1 })
    if (res.success) {
      stations.value = res.data.list || res.data || []
    }
  } catch (error) {
    console.error('Load stations error:', error)
  }
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(categoryForm, {
    id: row.id,
    name: row.name,
    stationId: row.stationId,
    icon: row.icon || '📋',
    color: row.color || '#409EFF',
    sort: row.sort || 0,
    status: row.status
  })
  dialogVisible.value = true
}

const handleToggleStatus = async (row) => {
  const newStatus = row.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '禁用'
  
  try {
    const res = await updateCategoryStatus(row.id, newStatus)
    if (res.success) {
      ElMessage.success(`${action}成功`)
      loadCategoryList()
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
    await ElMessageBox.confirm('确定要删除该分类吗？', '提示', {
      type: 'warning'
    })

    const res = await deleteCategory(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadCategoryList()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Delete category error:', error)
    }
  }
}

const handleSubmit = async () => {
  const valid = await categoryFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateCategory(categoryForm.id, categoryForm)
    } else {
      res = await createCategory(categoryForm)
    }

    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadCategoryList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Submit category error:', error)
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  Object.assign(categoryForm, {
    id: null,
    name: '',
    stationId: null,
    icon: '📋',
    color: '#409EFF',
    sort: 0,
    status: 1
  })
  categoryFormRef.value?.resetFields()
}

onMounted(() => {
  loadStations()
  loadCategoryList()
})
</script>

<style scoped>
.category-page {
  height: 100%;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.category-card {
  transition: transform 0.3s, box-shadow 0.3s;
}

.category-card:hover {
  transform: translateY(-4px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.category-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.card-body {
  margin-bottom: 16px;
}

.category-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.category-stats {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.category-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #999;
}

.station-info {
  text-align: right;
}

.card-footer {
  padding-top: 12px;
  border-top: 1px solid #EBEEF5;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.color-preview {
  display: inline-block;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  vertical-align: middle;
  margin-left: 8px;
  border: 1px solid #DCDFE6;
}

.text-danger {
  color: #FF4D4F;
}

.dialog-footer {
  text-align: right;
}
</style>
