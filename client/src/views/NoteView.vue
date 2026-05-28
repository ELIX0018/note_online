<template>
  <div class="note-page">
    <!-- Top Bar -->
    <header class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" @click="goHome" title="返回首页">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5"/><polyline points="12 19 12 12 5 12"/><path d="M12 5l-7 7 7 7"/>
          </svg>
        </button>
        <div class="topbar-title">
          <h1>云便签</h1>
          <span class="note-key-badge" :title="noteKey">
            密钥: {{ noteKey }}
          </span>
        </div>
      </div>
      <div class="topbar-right">
        <div v-if="store.currentNote" class="mode-toggle">
          <button
            class="mode-btn"
            :class="{ active: store.mode === 'edit' }"
            @click="switchMode('edit')"
            :disabled="!isCreator && !store.currentNote.editable"
          >编辑</button>
          <button
            class="mode-btn"
            :class="{ active: store.mode === 'view' }"
            @click="switchMode('view')"
          >查看</button>
        </div>
        <button v-if="store.mode === 'edit'" class="primary-btn" @click="saveAll" :disabled="saving">
          {{ saving ? '保存中...' : '保存' }}
        </button>
        <button v-if="isCreator" class="icon-btn danger-btn" @click="confirmDelete" title="删除便签">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- Loading / Error / Content -->
    <div v-if="store.loading" class="state-container">
      <div class="spinner-lg"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="!store.currentNote" class="state-container">
      <div class="empty-icon">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--text-lighter)" stroke-width="1.5" stroke-linecap="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="9" y1="15" x2="15" y2="15"/>
        </svg>
      </div>
      <h2>便签不存在</h2>
      <p>该密钥对应的便签尚未创建或已被删除</p>
      <button class="primary-btn" @click="goHome">返回首页</button>
    </div>

    <main v-else class="note-main">
      <div class="note-layout">
        <!-- Content Area -->
        <div class="content-area">
          <!-- Text Editor / Viewer -->
          <section class="card text-card">
            <div class="card-header">
              <h2 class="card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                文本内容
              </h2>
              <span class="char-count" :class="{ warn: charCount > MAX_TEXT * 0.9 }">
                {{ charCount }} / {{ MAX_TEXT.toLocaleString() }}
              </span>
            </div>
            <div class="card-body">
              <textarea
                v-if="store.mode === 'edit'"
                v-model="text"
                class="note-textarea"
                placeholder="在此输入便签内容..."
                :maxlength="MAX_TEXT"
              ></textarea>
              <div v-else class="note-view">
                <pre>{{ text || '（暂无内容）' }}</pre>
              </div>
            </div>
          </section>

          <!-- File Section -->
          <section class="card file-card">
            <div class="card-header">
              <h2 class="card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                </svg>
                附件文件
              </h2>
              <span class="file-count">{{ fileCount }} 个文件</span>
            </div>
            <div class="card-body">
              <!-- Upload Area (edit mode only) -->
              <div
                v-if="store.mode === 'edit'"
                class="upload-zone"
                :class="{ dragging: isDragging }"
                @dragover.prevent="isDragging = true"
                @dragleave.prevent="isDragging = false"
                @drop.prevent="handleDrop"
                @click="$refs.fileInput.click()"
              >
                <input
                  ref="fileInput"
                  type="file"
                  multiple
                  class="hidden-input"
                  :accept="ACCEPT_TYPES"
                  @change="handleFileSelect"
                />
                <div class="upload-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <p class="upload-text">点击或拖拽文件至此区域上传</p>
                <p class="upload-hint">支持图片、音频、文档、压缩包，单文件最大 {{ MAX_SIZE_MB }}MB</p>
              </div>

              <!-- Uploading Progress -->
              <div v-if="uploading" class="upload-progress">
                <div class="progress-bar">
                  <div class="progress-fill"></div>
                </div>
                <span>上传中...</span>
              </div>

              <!-- File List -->
              <div v-if="store.currentNote.files && store.currentNote.files.length" class="file-list">
                <div
                  v-for="file in store.currentNote.files"
                  :key="file.id"
                  class="file-item"
                >
                  <div class="file-info">
                    <span class="file-type-badge" :class="getFileCategory(file.type)">
                      {{ getFileLabel(file.type) }}
                    </span>
                    <div class="file-meta">
                      <span class="file-name" :title="file.name">{{ file.name }}</span>
                      <span class="file-size">{{ formatSize(file.size) }}</span>
                    </div>
                  </div>
                  <div class="file-actions">
                    <button class="action-btn" @click="downloadFile(file)" title="下载">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                    </button>
                    <button
                      v-if="store.mode === 'edit'"
                      class="action-btn delete-action"
                      @click="removeFile(file)"
                      title="删除"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <div v-else-if="store.mode !== 'edit'" class="empty-files">
                <p>暂无附件文件</p>
              </div>
            </div>
          </section>
        </div>

        <!-- Sidebar -->
        <aside class="sidebar">
          <!-- Share Link Card -->
          <div class="card sidebar-card">
            <h3 class="sidebar-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
              </svg>
              分享链接
            </h3>
            <div class="share-link-box">
              <input
                type="text"
                :value="shareLink"
                readonly
                class="share-input"
                @click="$event.target.select()"
              />
              <button class="copy-btn" @click="copyLink" :title="copied ? '已复制' : '复制链接'">
                <svg v-if="!copied" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2" stroke-linecap="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </button>
            </div>
          </div>

          <!-- Settings Card -->
          <div class="card sidebar-card">
            <h3 class="sidebar-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
              设置
            </h3>
            <div class="setting-row">
              <span class="setting-label">允许通过链接修改</span>
              <button
                v-if="isCreator"
                class="toggle-switch"
                :class="{ on: store.currentNote.editable }"
                @click="toggleEditable"
              >
                <span class="toggle-knob"></span>
              </button>
              <span v-else class="perm-badge" :class="{ on: store.currentNote.editable }">
                {{ store.currentNote.editable ? '已开放' : '已锁定' }}
              </span>
            </div>
            <p class="setting-hint">
              {{ store.currentNote.editable
                ? '持有链接的人可以编辑此便签'
                : '持有链接的人只能查看此便签' }}
            </p>
          </div>

          <!-- Info Card -->
          <div class="card sidebar-card">
            <h3 class="sidebar-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
              便签信息
            </h3>
            <div class="info-rows">
              <div class="info-row">
                <span class="info-label">创建时间</span>
                <span class="info-value">{{ formatTime(store.currentNote.createdAt) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">更新时间</span>
                <span class="info-value">{{ formatTime(store.currentNote.updatedAt) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">附件数量</span>
                <span class="info-value">{{ fileCount }} 个</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>

    <!-- Toast -->
    <Transition name="toast">
      <div v-if="toastMsg" class="toast" :class="toastType">
        {{ toastMsg }}
      </div>
    </Transition>

    <!-- Delete Confirm Modal -->
    <Transition name="modal">
      <div v-if="showDeleteModal" class="modal-overlay" @click.self="showDeleteModal = false">
        <div class="modal-box">
          <h3>确认删除</h3>
          <p>确定要删除此便签吗？删除后所有内容将无法恢复。</p>
          <div class="modal-actions">
            <button class="modal-btn cancel" @click="showDeleteModal = false">取消</button>
            <button class="modal-btn danger" @click="handleDelete">确认删除</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useNoteStore } from '../stores/noteStore'

const MAX_SIZE = 20 * 1024 * 1024
const MAX_SIZE_MB = 20
const MAX_TEXT = 50000

const ACCEPT_TYPES = [
  'image/*', 'audio/*',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv',
  '.zip', '.rar', '.7z', '.gz', '.tar',
].join(',')

const route = useRoute()
const router = useRouter()
const store = useNoteStore()

const noteKey = computed(() => route.params.key)
const shareLink = computed(() => store.shareLink)

const text = ref('')
const isDragging = ref(false)
const saving = ref(false)
const uploading = ref(false)
const copied = ref(false)
const toastMsg = ref('')
const toastType = ref('success')
const showDeleteModal = ref(false)
const isCreator = ref(false)

const charCount = computed(() => text.value.length)
const fileCount = computed(() => store.currentNote?.files?.length || 0)

// ─── Helpers ─────────────────────────────────
function formatSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function formatTime(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

function getFileCategory(mime) {
  if (!mime) return 'other'
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('audio/')) return 'audio'
  if (
    mime.includes('pdf') || mime.includes('word') || mime.includes('document') ||
    mime.includes('excel') || mime.includes('spreadsheet') || mime.includes('powerpoint') ||
    mime.includes('presentation') || mime.includes('text/')
  ) return 'doc'
  return 'archive'
}

function getFileLabel(mime) {
  const cat = getFileCategory(mime)
  return { image: '图片', audio: '音频', doc: '文档', archive: '压缩' }[cat] || '文件'
}

function showToast(msg, type = 'success') {
  toastMsg.value = msg
  toastType.value = type
  setTimeout(() => { toastMsg.value = '' }, 2500)
}

// ─── Actions ─────────────────────────────────
function goHome() {
  store.reset()
  router.push({ name: 'home' })
}

function switchMode(m) {
  if (m === 'edit' && !isCreator.value && !store.currentNote?.editable) return
  store.setMode(m)
}

async function saveAll() {
  saving.value = true
  try {
    const ok = await store.saveText(noteKey.value, text.value)
    showToast(ok ? '保存成功' : '保存失败', ok ? 'success' : 'error')
  } finally {
    saving.value = false
  }
}

async function toggleEditable() {
  const newVal = !store.currentNote.editable
  const ok = await store.updateEditable(noteKey.value, newVal)
  if (ok) {
    showToast(newVal ? '已开启链接编辑权限' : '已关闭链接编辑权限')
    // Only switch visitors to view mode when editing is disabled.
    // The creator always retains edit access regardless of this setting.
    if (!newVal && !isCreator.value && store.mode === 'edit') {
      store.setMode('view')
    }
  }
}

async function handleFileSelect(e) {
  const files = Array.from(e.target.files)
  if (!files.length) return
  await uploadFiles(files)
  e.target.value = ''
}

async function handleDrop(e) {
  isDragging.value = false
  const files = Array.from(e.dataTransfer.files)
  if (!files.length) return
  await uploadFiles(files)
}

async function uploadFiles(files) {
  // Validate files
  for (const f of files) {
    if (f.size > MAX_SIZE) {
      showToast(`文件 "${f.name}" 超过 ${MAX_SIZE_MB}MB 限制`, 'error')
      return
    }
  }
  uploading.value = true
  const formData = new FormData()
  for (const f of files) {
    formData.append('files', f)
  }
  const result = await store.uploadFiles(noteKey.value, formData)
  uploading.value = false
  if (result) {
    showToast(`成功上传 ${files.length} 个文件`)
  } else {
    showToast(store.error || '上传失败', 'error')
  }
}

async function downloadFile(file) {
  const url = `/api/files/${encodeURIComponent(noteKey.value)}/${file.id}`
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

async function removeFile(file) {
  const ok = await store.deleteFile(noteKey.value, file.id)
  showToast(ok ? '文件已删除' : '删除失败', ok ? 'success' : 'error')
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareLink.value)
    copied.value = true
    showToast('链接已复制到剪贴板')
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // Fallback
    const input = document.querySelector('.share-input')
    input?.select()
    document.execCommand('copy')
    copied.value = true
    showToast('链接已复制到剪贴板')
    setTimeout(() => { copied.value = false }, 2000)
  }
}

function confirmDelete() {
  showDeleteModal.value = true
}

async function handleDelete() {
  showDeleteModal.value = false
  const ok = await store.deleteNote(noteKey.value)
  if (ok) {
    showToast('便签已删除')
    goHome()
  } else {
    showToast('删除失败', 'error')
  }
}

// ─── Lifecycle ───────────────────────────────
onMounted(async () => {
  // Determine if user is the creator (entered from home page) or a visitor (via share link)
  isCreator.value = route.query.from === 'home'

  const note = await store.loadNote(noteKey.value)
  if (note) {
    text.value = note.text || ''
    if (isCreator.value) {
      // Creator can always edit
      store.setMode('edit')
    } else if (!note.editable) {
      // Visitor when editable=false → view only
      store.setMode('view')
    } else {
      // Visitor when editable=true → can edit
      store.setMode('edit')
    }
  }
})
</script>

<style scoped>
.note-page {
  min-height: 100vh;
  background: var(--bg);
}

/* ─── Topbar ────────────────────────────────── */
.topbar {
  background: var(--card-bg);
  border-bottom: 1px solid var(--border);
  padding: 0 1.5rem;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: var(--shadow-sm);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.topbar-title h1 {
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.2;
}

.note-key-badge {
  font-size: 0.75rem;
  color: var(--text-lighter);
  background: var(--bg);
  padding: 1px 8px;
  border-radius: 4px;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-block;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.icon-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: var(--bg);
  border-radius: var(--radius-xs);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-light);
  transition: all 0.15s;
}

.icon-btn:hover {
  background: var(--border);
  color: var(--text);
}

.danger-btn:hover {
  background: var(--danger-light);
  color: var(--danger);
}

.mode-toggle {
  display: flex;
  background: var(--bg);
  border-radius: var(--radius-xs);
  padding: 2px;
}

.mode-btn {
  padding: 5px 14px;
  border: none;
  background: none;
  border-radius: 5px;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  color: var(--text-light);
  transition: all 0.15s;
}

.mode-btn.active {
  background: var(--card-bg);
  color: var(--primary);
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.mode-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.primary-btn {
  padding: 6px 18px;
  background: var(--primary);
  color: white;
  border: none;
  border-radius: var(--radius-xs);
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.15s;
}

.primary-btn:hover:not(:disabled) {
  background: var(--primary-dark);
}

.primary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* ─── State Containers ──────────────────────── */
.state-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 60px);
  gap: 1rem;
  color: var(--text-light);
}

.state-container h2 {
  font-size: 1.3rem;
  color: var(--text);
}

.spinner-lg {
  width: 36px;
  height: 36px;
  border: 3px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* ─── Layout ────────────────────────────────── */
.note-main {
  padding: 1.5rem;
  max-width: 1200px;
  margin: 0 auto;
}

.note-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 1.5rem;
  align-items: start;
}

.content-area {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* ─── Cards ─────────────────────────────────── */
.card {
  background: var(--card-bg);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--border-light);
}

.card-title {
  font-size: 0.95rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text);
}

.card-title svg {
  color: var(--primary);
}

.card-body {
  padding: 1.25rem;
}

.char-count {
  font-size: 0.8rem;
  color: var(--text-lighter);
  font-variant-numeric: tabular-nums;
}

.char-count.warn {
  color: var(--danger);
}

.file-count {
  font-size: 0.8rem;
  color: var(--text-lighter);
}

/* ─── Text Editor ───────────────────────────── */
.note-textarea {
  width: 100%;
  min-height: 300px;
  border: none;
  outline: none;
  resize: vertical;
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--text);
  font-family: inherit;
}

.note-textarea::placeholder {
  color: var(--text-lighter);
}

.note-view {
  min-height: 120px;
}

.note-view pre {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--text);
  margin: 0;
}

/* ─── File Upload ───────────────────────────── */
.upload-zone {
  border: 2px dashed var(--border);
  border-radius: var(--radius-sm);
  padding: 2rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
}

.upload-zone:hover,
.upload-zone.dragging {
  border-color: var(--primary);
  background: var(--primary-light);
}

.upload-icon {
  color: var(--text-lighter);
  margin-bottom: 0.5rem;
}

.upload-zone:hover .upload-icon,
.upload-zone.dragging .upload-icon {
  color: var(--primary);
}

.upload-text {
  font-size: 0.9rem;
  color: var(--text-light);
  margin-bottom: 0.25rem;
}

.upload-hint {
  font-size: 0.8rem;
  color: var(--text-lighter);
}

.hidden-input {
  display: none;
}

.upload-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 0;
  font-size: 0.85rem;
  color: var(--primary);
}

.progress-bar {
  flex: 1;
  height: 4px;
  background: var(--border);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--primary);
  border-radius: 2px;
  animation: progress 1.5s ease-in-out infinite;
}

@keyframes progress {
  0% { width: 0%; margin-left: 0; }
  50% { width: 60%; margin-left: 20%; }
  100% { width: 0%; margin-left: 100%; }
}

/* ─── File List ─────────────────────────────── */
.file-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-top: 1rem;
}

.file-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border-light);
}

.file-item:last-child {
  border-bottom: none;
}

.file-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  flex: 1;
}

.file-type-badge {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  white-space: nowrap;
  flex-shrink: 0;
}

.file-type-badge.image { background: #eef1ff; color: #4f6ef7; }
.file-type-badge.audio { background: #fef3c7; color: #d97706; }
.file-type-badge.doc { background: #ecfdf5; color: #059669; }
.file-type-badge.archive { background: #f3e8ff; color: #9333ea; }
.file-type-badge.other { background: var(--bg); color: var(--text-light); }

.file-meta {
  min-width: 0;
}

.file-name {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 280px;
}

.file-size {
  font-size: 0.75rem;
  color: var(--text-lighter);
}

.file-actions {
  display: flex;
  gap: 0.25rem;
  flex-shrink: 0;
}

.action-btn {
  width: 30px;
  height: 30px;
  border: none;
  background: none;
  border-radius: var(--radius-xs);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-light);
  transition: all 0.15s;
}

.action-btn:hover {
  background: var(--bg);
  color: var(--primary);
}

.action-btn.delete-action:hover {
  background: var(--danger-light);
  color: var(--danger);
}

.empty-files {
  text-align: center;
  padding: 2rem;
  color: var(--text-lighter);
  font-size: 0.9rem;
}

/* ─── Sidebar ───────────────────────────────── */
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.sidebar-card {
  padding: 1.25rem;
}

.sidebar-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-light);
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.sidebar-title svg {
  color: var(--primary);
}

/* Share Link */
.share-link-box {
  display: flex;
  gap: 0.5rem;
}

.share-input {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  font-size: 0.8rem;
  color: var(--text);
  background: var(--bg);
  outline: none;
  cursor: text;
  min-width: 0;
}

.share-input:focus {
  border-color: var(--primary);
}

.copy-btn {
  width: 34px;
  height: 34px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  border-radius: var(--radius-xs);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-light);
  transition: all 0.15s;
  flex-shrink: 0;
}

.copy-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

/* Settings */
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.setting-label {
  font-size: 0.875rem;
  color: var(--text);
}

.toggle-switch {
  width: 44px;
  height: 24px;
  border: none;
  border-radius: 12px;
  background: var(--border);
  cursor: pointer;
  position: relative;
  transition: background 0.2s;
  flex-shrink: 0;
  padding: 0;
}

.toggle-switch.on {
  background: var(--primary);
}

.toggle-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px rgba(0,0,0,0.15);
  transition: transform 0.2s;
}

.toggle-switch.on .toggle-knob {
  transform: translateX(20px);
}

.perm-badge {
  font-size: 0.8rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 10px;
  background: var(--border);
  color: var(--text-light);
}

.perm-badge.on {
  background: var(--success-light);
  color: var(--success);
}

.setting-hint {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--text-lighter);
  line-height: 1.5;
}

/* Info Rows */
.info-rows {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.825rem;
}

.info-label {
  color: var(--text-lighter);
}

.info-value {
  color: var(--text);
  font-weight: 500;
}

/* ─── Toast ─────────────────────────────────── */
.toast {
  position: fixed;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  font-weight: 500;
  box-shadow: var(--shadow-lg);
  z-index: 1000;
}

.toast.success {
  background: var(--success);
  color: white;
}

.toast.error {
  background: var(--danger);
  color: white;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(1rem);
}

/* ─── Modal ─────────────────────────────────── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 500;
  backdrop-filter: blur(4px);
}

.modal-box {
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 2rem;
  max-width: 400px;
  width: 90%;
  box-shadow: var(--shadow-lg);
}

.modal-box h3 {
  font-size: 1.15rem;
  margin-bottom: 0.75rem;
}

.modal-box p {
  font-size: 0.9rem;
  color: var(--text-light);
  line-height: 1.6;
  margin-bottom: 1.5rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.modal-btn {
  padding: 0.5rem 1.25rem;
  border: none;
  border-radius: var(--radius-xs);
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.15s;
}

.modal-btn.cancel {
  background: var(--bg);
  color: var(--text-light);
}

.modal-btn.cancel:hover {
  background: var(--border);
}

.modal-btn.danger {
  background: var(--danger);
  color: white;
}

.modal-btn.danger:hover {
  background: #dc2626;
}

.modal-enter-active,
.modal-leave-active {
  transition: all 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-box,
.modal-leave-to .modal-box {
  transform: scale(0.95);
}

/* ─── Responsive ────────────────────────────── */
@media (max-width: 860px) {
  .note-layout {
    grid-template-columns: 1fr;
  }

  .sidebar {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .sidebar-card {
    flex: 1;
    min-width: 250px;
  }

  .file-name {
    max-width: 180px;
  }
}

@media (max-width: 640px) {
  .topbar {
    padding: 0 1rem;
  }

  .note-main {
    padding: 1rem;
  }

  .note-textarea {
    min-height: 200px;
  }

  .sidebar {
    flex-direction: column;
  }

  .sidebar-card {
    min-width: unset;
  }
}
</style>
