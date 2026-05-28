import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useNoteStore = defineStore('note', () => {
  const currentNote = ref(null)
  const mode = ref('edit') // 'edit' | 'view'
  const loading = ref(false)
  const error = ref('')

  const shareLink = computed(() => {
    if (!currentNote.value) return ''
    return `${window.location.origin}${window.location.pathname}#/note/${currentNote.value.key}`
  })

  async function loadNote(key) {
    loading.value = true
    error.value = ''
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(key)}`)
      const data = await res.json()
      if (!data.exists) {
        error.value = '该便签不存在'
        currentNote.value = null
        return null
      }
      currentNote.value = data
      return data
    } catch (e) {
      error.value = '网络错误，请稍后重试'
      return null
    } finally {
      loading.value = false
    }
  }

  async function createNote(key, text = '', editable = true) {
    loading.value = true
    error.value = ''
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, text, editable }),
      })
      const data = await res.json()
      if (!res.ok) {
        error.value = data.error || '创建失败'
        return null
      }
      return data
    } catch (e) {
      error.value = '网络错误，请稍后重试'
      return null
    } finally {
      loading.value = false
    }
  }

  async function saveText(key, text) {
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(key)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      return res.ok
    } catch {
      return false
    }
  }

  async function updateEditable(key, editable) {
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(key)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editable }),
      })
      if (res.ok && currentNote.value) {
        currentNote.value.editable = editable
      }
      return res.ok
    } catch {
      return false
    }
  }

  async function uploadFiles(key, formData) {
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(key)}/files`, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        error.value = data.error || '上传失败'
        return null
      }
      if (currentNote.value) {
        currentNote.value.files = data.files
      }
      return data
    } catch (e) {
      error.value = '上传失败'
      return null
    }
  }

  async function deleteFile(key, fileId) {
    try {
      const res = await fetch(`/api/files/${encodeURIComponent(key)}/${fileId}`, {
        method: 'DELETE',
      })
      if (res.ok && currentNote.value) {
        currentNote.value.files = currentNote.value.files.filter(f => f.id !== fileId)
      }
      return res.ok
    } catch {
      return false
    }
  }

  async function deleteNote(key) {
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(key)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        currentNote.value = null
      }
      return res.ok
    } catch {
      return false
    }
  }

  function setMode(m) {
    mode.value = m
  }

  function reset() {
    currentNote.value = null
    mode.value = 'edit'
    loading.value = false
    error.value = ''
  }

  return {
    currentNote, mode, loading, error, shareLink,
    loadNote, createNote, saveText, updateEditable,
    uploadFiles, deleteFile, deleteNote,
    setMode, reset,
  }
})
