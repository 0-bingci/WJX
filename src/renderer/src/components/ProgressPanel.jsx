import { useEffect, useRef } from 'react'
import './ProgressPanel.css'

export default function ProgressPanel({ logs, running, result, total, onStop, onReset }) {
  const logRef = useRef(null)

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [logs])

  const latest = logs[logs.length - 1]
  const current = latest?.current ?? 0
  const success = latest?.success ?? 0
  const failed = latest?.failed ?? 0
  const percent = total > 0 ? Math.round((current / total) * 100) : 0

  function statusText() {
    if (!running) return result ? '全部完成' : '已停止'
    if (latest?.status === 'launching') return '正在启动浏览器...'
    if (latest?.status === 'loading') return `正在加载第 ${latest.current + 1} 份问卷...`
    return '正在填写中...'
  }

  function logLineText(log) {
    if (log.status === 'error') return `❌ 系统错误：${log.message}`
    if (log.status === 'launching') return '🚀 浏览器已启动，准备开始...'
    if (log.status === 'loading') return `⏳ 正在加载第 ${log.current + 1} 份...`
    if (log.status === 'success') return `✅ 第 ${log.current} 份 — 提交成功（成功 ${log.success} / 失败 ${log.failed}）`
    return `⚠️ 第 ${log.current} 份 — 提交失败（成功 ${log.success} / 失败 ${log.failed}）`
  }

  function logLineClass(log) {
    if (log.status === 'error' || log.status === 'failed') return 'log-line failed'
    if (log.status === 'success') return 'log-line success'
    return 'log-line info'
  }

  return (
    <div className="progress-panel">
      {/* 完成横幅 */}
      {!running && result && (
        <div className="result-banner">
          <div className="result-icon">🎉</div>
          <div className="result-title">全部填写完成！</div>
          <div className="result-detail">
            共 {result.total} 份 &nbsp;·&nbsp; 成功 <strong>{result.success}</strong> 份 &nbsp;·&nbsp; 失败 <strong>{result.failed}</strong> 份
          </div>
        </div>
      )}

      {/* 状态卡片 */}
      <div className="status-card">
        <div className="status-header">
          <span className={`status-dot ${running ? 'running' : 'idle'}`} />
          <span className="status-text">{statusText()}</span>
        </div>

        <div className="progress-bar-wrap">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
          <span className="progress-label">
            {current} / {total} &nbsp;({percent}%)
          </span>
        </div>

        <div className="stats-row">
          <div className="stat-item success">
            <span className="stat-num">{success}</span>
            <span className="stat-label">成功</span>
          </div>
          <div className="stat-item failed">
            <span className="stat-num">{failed}</span>
            <span className="stat-label">失败</span>
          </div>
          <div className="stat-item total">
            <span className="stat-num">{Math.max(0, total - current)}</span>
            <span className="stat-label">剩余</span>
          </div>
        </div>
      </div>

      {/* 日志 */}
      <div className="log-card">
        <div className="log-header">实时日志</div>
        <div className="log-body" ref={logRef}>
          {logs.length === 0 && <div className="log-empty">等待浏览器启动...</div>}
          {logs.map((log) => (
            <div key={log.id} className={logLineClass(log)}>
              {logLineText(log)}
            </div>
          ))}
        </div>
      </div>

      <div className="action-row">
        {running ? (
          <button className="btn-stop" onClick={onStop}>停止填写</button>
        ) : (
          <button className="btn-back" onClick={onReset}>返回配置</button>
        )}
      </div>
    </div>
  )
}
