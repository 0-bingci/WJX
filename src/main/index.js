const { app, BrowserWindow, ipcMain, shell } = require('electron')
const path = require('path')
const { runSurvey, stopSurvey, detectQuestions } = require('./automator')

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    title: '问卷星批量填写',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // 开发模式加载 vite dev server，生产模式加载打包文件
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  // 外部链接在默认浏览器打开
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  return win
}

app.whenReady().then(() => {
  const win = createWindow()

  // 开始填写
  ipcMain.handle('start-survey', async (event, config) => {
    try {
      const result = await runSurvey(config, (progress) => {
        win.webContents.send('progress-update', progress)
      })
      win.webContents.send('survey-complete', result)
      return { ok: true }
    } catch (err) {
      win.webContents.send('survey-error', { message: err.message })
      return { ok: false, error: err.message }
    }
  })

  // 停止填写
  ipcMain.handle('stop-survey', () => {
    stopSurvey()
    return { ok: true }
  })

  // 自动识别题目
  ipcMain.handle('detect-questions', async (_, url) => {
    try {
      const questions = await detectQuestions(url)
      return { ok: true, questions }
    } catch (err) {
      return { ok: false, error: err.message }
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
