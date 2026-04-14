import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  // 开始填写
  startSurvey: (config) => ipcRenderer.invoke('start-survey', config),
  // 停止填写
  stopSurvey: () => ipcRenderer.invoke('stop-survey'),
  // 监听进度更新
  onProgress: (callback) => {
    ipcRenderer.on('progress-update', (_, data) => callback(data))
    return () => ipcRenderer.removeAllListeners('progress-update')
  },
  // 监听完成
  onComplete: (callback) => {
    ipcRenderer.on('survey-complete', (_, data) => callback(data))
    return () => ipcRenderer.removeAllListeners('survey-complete')
  },
  // 监听错误
  onError: (callback) => {
    ipcRenderer.on('survey-error', (_, data) => callback(data))
    return () => ipcRenderer.removeAllListeners('survey-error')
  },
  // 自动识别题目
  detectQuestions: (url) => ipcRenderer.invoke('detect-questions', url)
})
