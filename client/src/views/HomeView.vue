<template>
  <div class="home">
    <!-- Hero Section -->
    <header class="hero">
      <div class="hero-inner">
        <div class="logo-icon">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect x="8" y="6" width="32" height="36" rx="4" fill="var(--primary)" opacity="0.15"/>
            <rect x="12" y="10" width="24" height="28" rx="3" fill="white" stroke="var(--primary)" stroke-width="2"/>
            <line x1="18" y1="18" x2="30" y2="18" stroke="var(--primary)" stroke-width="2" stroke-linecap="round"/>
            <line x1="18" y1="24" x2="30" y2="24" stroke="var(--primary)" stroke-width="2" stroke-linecap="round"/>
            <line x1="18" y1="30" x2="26" y2="30" stroke="var(--primary)" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>
        <h1 class="hero-title">云便签</h1>
        <p class="hero-subtitle">简单、安全的在线数据暂存与传输工具</p>
      </div>
    </header>

    <!-- Main Action Card -->
    <section class="action-section">
      <div class="action-card">
        <div class="tab-bar">
          <button
            class="tab"
            :class="{ active: activeTab === 'create' }"
            @click="activeTab = 'create'"
          >
            <span class="tab-icon">✦</span>
            创建新便签
          </button>
          <button
            class="tab"
            :class="{ active: activeTab === 'access' }"
            @click="activeTab = 'access'"
          >
            <span class="tab-icon">↗</span>
            访问已有便签
          </button>
        </div>

        <div class="tab-content">
          <p v-if="activeTab === 'create'" class="tab-desc">
            输入自定义密钥，或留空自动生成，创建一个全新的云便签
          </p>
          <p v-else class="tab-desc">
            输入密钥直接访问已有的云便签
          </p>

          <div class="key-input-group">
            <div class="key-field">
              <label class="field-label">便签密钥</label>
              <input
                v-model="keyInput"
                type="text"
                placeholder="输入密钥或留空自动生成..."
                class="key-input"
                maxlength="100"
                @keyup.enter="handleEnter"
              />
            </div>
            <button class="enter-btn" @click="handleEnter" :disabled="isLoading">
              <span v-if="isLoading" class="spinner"></span>
              <span v-else>{{ activeTab === 'create' ? '创建并进入' : '查看云便签' }}</span>
            </button>
          </div>

          <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>

          <div class="key-hint">
            <span class="hint-icon">💡</span>
            密钥是访问便签的唯一凭证，请妥善保管。如密钥已存在则直接进入已有便签。
          </div>
        </div>
      </div>
    </section>

    <!-- Usage Guide -->
    <section class="guide-section">
      <h2 class="section-title">使用说明</h2>
      <p class="section-desc">快速了解云便签的核心功能</p>

      <div class="guide-grid">
        <div class="guide-card">
          <div class="guide-icon" style="--icon-bg: #eef1ff; --icon-color: #4f6ef7;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </div>
          <h3>文本编辑</h3>
          <p>支持富文本内容的编辑与保存，可随时更新便签内容，最大支持50000字符</p>
        </div>

        <div class="guide-card">
          <div class="guide-icon" style="--icon-bg: #fef3c7; --icon-color: #f59e0b;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
            </svg>
          </div>
          <h3>文件上传</h3>
          <p>支持图片、音频、文档、压缩包等多种格式，单文件最大20MB</p>
        </div>

        <div class="guide-card">
          <div class="guide-icon" style="--icon-bg: #ecfdf5; --icon-color: #10b981;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
            </svg>
          </div>
          <h3>分享链接</h3>
          <p>每个便签拥有唯一分享链接，可灵活控制是否允许他人修改内容</p>
        </div>

        <div class="guide-card">
          <div class="guide-icon" style="--icon-bg: #fef2f2; --icon-color: #ef4444;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h3>密钥访问</h3>
          <p>通过唯一密钥访问便签，安全便捷，无需注册登录即可使用</p>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="home-footer">
      <p>云便签 — 轻量、便捷的在线数据暂存工具</p>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useNoteStore } from '../stores/noteStore'

const router = useRouter()
const store = useNoteStore()

const keyInput = ref('')
const activeTab = ref('create')
const isLoading = ref(false)
const errorMsg = ref('')

function generateRandomKey() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  const arr = new Uint8Array(8)
  crypto.getRandomValues(arr)
  for (const b of arr) {
    result += chars[b % chars.length]
  }
  return result
}

async function handleEnter() {
  errorMsg.value = ''
  const rawKey = keyInput.value.trim()

  if (activeTab.value === 'create') {
    // Create new note mode
    const key = rawKey || generateRandomKey()
    isLoading.value = true
    try {
      // Try to create
      const result = await store.createNote(key)
      if (result) {
        router.push({ name: 'note', params: { key: result.key }, query: { from: 'home' } })
      } else if (store.error.includes('已存在')) {
        // Note exists, go directly
        router.push({ name: 'note', params: { key }, query: { from: 'home' } })
      } else {
        errorMsg.value = store.error || '创建失败'
      }
    } finally {
      isLoading.value = false
    }
  } else {
    // Access existing note mode
    if (!rawKey) {
      errorMsg.value = '请输入便签密钥'
      return
    }
    isLoading.value = true
    try {
      const note = await store.loadNote(rawKey)
      if (note) {
        router.push({ name: 'note', params: { key: rawKey }, query: { from: 'home' } })
      } else {
        errorMsg.value = store.error || '便签不存在'
      }
    } finally {
      isLoading.value = false
    }
  }
}
</script>

<style scoped>
.home {
  min-height: 100vh;
  padding-bottom: 3rem;
}

/* ─── Hero ──────────────────────────────────── */
.hero {
  text-align: center;
  padding: 4rem 1.5rem 3rem;
  background: linear-gradient(135deg, #4f6ef7 0%, #7c5bf5 50%, #a855f7 100%);
  color: white;
  position: relative;
  overflow: hidden;
}

.hero-inner {
  position: relative;
  z-index: 1;
}

.logo-icon {
  display: inline-flex;
  padding: 12px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 16px;
  margin-bottom: 1.25rem;
  backdrop-filter: blur(8px);
}

.logo-icon svg rect:first-child { fill: rgba(255,255,255,0.3); }
.logo-icon svg rect:nth-child(2) { fill: rgba(255,255,255,0.9); stroke: white; }
.logo-icon svg line { stroke: white; }

.hero-title {
  font-size: 2.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}

.hero-subtitle {
  font-size: 1.1rem;
  opacity: 0.9;
  font-weight: 400;
}

/* ─── Action Section ────────────────────────── */
.action-section {
  max-width: 600px;
  margin: 2rem auto 0;
  padding: 0 1.5rem;
  position: relative;
  z-index: 2;
}

.action-card {
  background: var(--card-bg);
  border-radius: var(--radius);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.tab-bar {
  display: flex;
  border-bottom: 1px solid var(--border);
}

.tab {
  flex: 1;
  padding: 1rem;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text-light);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: all 0.2s;
  position: relative;
}

.tab:hover {
  color: var(--primary);
  background: var(--primary-light);
}

.tab.active {
  color: var(--primary);
}

.tab.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 1rem;
  right: 1rem;
  height: 2px;
  background: var(--primary);
  border-radius: 2px 2px 0 0;
}

.tab-icon {
  font-size: 0.85rem;
}

.tab-content {
  padding: 1.75rem;
}

.tab-desc {
  font-size: 0.9rem;
  color: var(--text-light);
  margin-bottom: 1.25rem;
}

.key-input-group {
  display: flex;
  gap: 0.75rem;
  align-items: flex-end;
}

.key-field {
  flex: 1;
}

.field-label {
  display: block;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-light);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.4rem;
}

.key-input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 1rem;
  transition: border-color 0.2s;
  outline: none;
  background: var(--card-bg);
}

.key-input:focus {
  border-color: var(--primary);
}

.key-input::placeholder {
  color: var(--text-lighter);
}

.enter-btn {
  padding: 0.75rem 1.5rem;
  background: var(--primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  min-width: 130px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.enter-btn:hover:not(:disabled) {
  background: var(--primary-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(79, 110, 247, 0.35);
}

.enter-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-text {
  margin-top: 0.75rem;
  color: var(--danger);
  font-size: 0.875rem;
  padding: 0.5rem 0.75rem;
  background: var(--danger-light);
  border-radius: var(--radius-xs);
}

.key-hint {
  margin-top: 1rem;
  font-size: 0.8rem;
  color: var(--text-lighter);
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
  line-height: 1.5;
}

.hint-icon {
  flex-shrink: 0;
  font-size: 0.85rem;
}

/* ─── Guide Section ─────────────────────────── */
.guide-section {
  max-width: 800px;
  margin: 3rem auto 0;
  padding: 0 1.5rem;
}

.section-title {
  text-align: center;
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 0.25rem;
}

.section-desc {
  text-align: center;
  color: var(--text-light);
  font-size: 0.95rem;
  margin-bottom: 2rem;
}

.guide-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.guide-card {
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 1.5rem;
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s, box-shadow 0.2s;
}

.guide-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}

.guide-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--icon-bg);
  color: var(--icon-color);
  margin-bottom: 1rem;
}

.guide-card h3 {
  font-size: 1.05rem;
  font-weight: 600;
  margin-bottom: 0.4rem;
}

.guide-card p {
  font-size: 0.875rem;
  color: var(--text-light);
  line-height: 1.6;
}

/* ─── Footer ────────────────────────────────── */
.home-footer {
  text-align: center;
  padding: 3rem 1.5rem 0;
  color: var(--text-lighter);
  font-size: 0.85rem;
}

/* ─── Responsive ────────────────────────────── */
@media (max-width: 640px) {
  .hero {
    padding: 2.5rem 1.5rem 2rem;
  }

  .hero-title {
    font-size: 2rem;
  }

  .key-input-group {
    flex-direction: column;
    align-items: stretch;
  }

  .enter-btn {
    width: 100%;
  }

  .guide-grid {
    grid-template-columns: 1fr;
  }
}
</style>
