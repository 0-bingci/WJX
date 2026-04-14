import { useState, useEffect, useRef } from 'react'
import ConfigPanel from './components/ConfigPanel'
import ProgressPanel from './components/ProgressPanel'
import './App.css'

const defaultConfig = {
  url: '',
  count: 50,
  questions: []
}

export default function App() {
  const [config, setConfig] = useState(defaultConfig)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const [logs, setLogs] = useState([])
  const [result, setResult] = useState(null)
  const cleanupRef = useRef([])

  useEffect(() => {
    const offProgress = window.api.onProgress((data) => {
      setLogs((prev) => [
        ...prev,
        {
          id: Date.now(),
          current: data.current,
          total: data.total,
          status: data.status,
          success: data.success,
          failed: data.failed
        }
      ])
    })

    const offComplete = window.api.onComplete((data) => {
      setResult(data)
      setRunning(false)
      setDone(true)
    })

    const offError = window.api.onError((data) => {
      setLogs((prev) => [...prev, { id: Date.now(), status: 'error', message: data.message }])
      setRunning(false)
    })

    cleanupRef.current = [offProgress, offComplete, offError]
    return () => cleanupRef.current.forEach((fn) => fn?.())
  }, [])

  const handleStart = async () => {
    if (!config.url) return alert('请填写问卷链接')
    if (config.questions.length === 0) return alert('请至少添加一道题目')
    setLogs([])
    setResult(null)
    setDone(false)
    setRunning(true)
    await window.api.startSurvey(config)
  }

  const handleStop = async () => {
    await window.api.stopSurvey()
    setRunning(false)
  }

  const handleReset = () => {
    setDone(false)
    setLogs([])
    setResult(null)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>问卷星批量填写</h1>
        <span className="version">v1.0</span>
      </header>

      <main className="app-body">
        {!running && !done && (
          <ConfigPanel config={config} onChange={setConfig} onStart={handleStart} />
        )}

        {(running || done) && (
          <ProgressPanel
            logs={logs}
            running={running}
            result={result}
            total={config.count}
            onStop={handleStop}
            onReset={handleReset}
          />
        )}
      </main>
    </div>
  )
}
