import { useState } from 'react'
import QuestionEditor from './QuestionEditor'
import './ConfigPanel.css'

export default function ConfigPanel({ config, onChange, onStart }) {
  const [showEditor, setShowEditor] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)
  const [detecting, setDetecting] = useState(false)
  const [detectMsg, setDetectMsg] = useState(null) // { type: 'success'|'error', text }

  const updateField = (key, val) => onChange({ ...config, [key]: val })

  // 自动识别题目
  const handleDetect = async () => {
    if (!config.url) return setDetectMsg({ type: 'error', text: '请先填写问卷链接' })
    setDetecting(true)
    setDetectMsg(null)
    const res = await window.api.detectQuestions(config.url)
    setDetecting(false)
    if (res.ok && res.questions.length > 0) {
      onChange({ ...config, questions: res.questions })
      setDetectMsg({ type: 'success', text: `识别成功，共 ${res.questions.length} 道题，比例已默认均分，可手动调整` })
    } else if (res.ok && res.questions.length === 0) {
      setDetectMsg({ type: 'error', text: '未识别到题目，请检查链接是否正确或问卷是否公开' })
    } else {
      setDetectMsg({ type: 'error', text: `识别失败：${res.error}` })
    }
  }

  const handleSaveQuestion = (question) => {
    const questions = [...config.questions]
    if (editingIndex !== null) {
      questions[editingIndex] = question
    } else {
      questions.push(question)
    }
    onChange({ ...config, questions })
    setShowEditor(false)
    setEditingIndex(null)
  }

  const handleEdit = (index) => { setEditingIndex(index); setShowEditor(true) }
  const handleDelete = (index) => onChange({ ...config, questions: config.questions.filter((_, i) => i !== index) })
  const handleAdd = () => { setEditingIndex(null); setShowEditor(true) }

  const typeLabel = { radio: '单选', checkbox: '多选', text: '填空', scale: '量表' }

  return (
    <div className="config-panel">
      {/* 基本设置 */}
      <section className="card">
        <h2 className="card-title">基本设置</h2>
        <div className="form-row">
          <label>问卷链接</label>
          <div className="input-with-btn">
            <input
              type="text"
              placeholder="https://www.wjx.cn/vm/xxxxxxx.aspx"
              value={config.url}
              onChange={(e) => { updateField('url', e.target.value); setDetectMsg(null) }}
            />
            <button
              className="btn-detect"
              onClick={handleDetect}
              disabled={detecting}
            >
              {detecting ? (
                <span className="detecting-text">
                  <span className="spin">⟳</span> 识别中...
                </span>
              ) : '自动识别题目'}
            </button>
          </div>
        </div>

        {detectMsg && (
          <div className={`detect-msg ${detectMsg.type}`}>{detectMsg.text}</div>
        )}

        <div className="form-row">
          <label>填写份数</label>
          <input
            type="number"
            min={1}
            max={500}
            value={config.count}
            onChange={(e) => updateField('count', Number(e.target.value))}
            style={{ width: 120 }}
          />
        </div>
      </section>

      {/* 题目配置 */}
      <section className="card">
        <div className="card-title-row">
          <h2 className="card-title">题目配置</h2>
          <button className="btn-primary" onClick={handleAdd}>+ 手动添加</button>
        </div>

        {config.questions.length === 0 ? (
          <div className="empty-tip">
            填入链接后点击「自动识别题目」，或手动添加
          </div>
        ) : (
          <div className="question-list">
            {config.questions.map((q, i) => (
              <div key={i} className="question-item">
                <div className="q-info">
                  <span className="q-index">Q{q.topic}</span>
                  <span className="q-type">{typeLabel[q.type]}</span>
                  <div className="q-detail">
                    {q.title && <span className="q-title">{q.title}</span>}
                    <span className="q-options">
                      {q.type === 'text'
                        ? `${q.options.length} 个预设答案`
                        : q.options.map((opt, oi) => `${opt}(${Math.round(q.ratios[oi] * 100)}%)`).join(' · ')}
                    </span>
                  </div>
                </div>
                <div className="q-actions">
                  <button className="btn-ghost" onClick={() => handleEdit(i)}>编辑比例</button>
                  <button className="btn-danger" onClick={() => handleDelete(i)}>删除</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 开始按钮 */}
      <div className="action-row">
        <button className="btn-start" onClick={onStart}>开始填写</button>
      </div>

      {showEditor && (
        <QuestionEditor
          initial={editingIndex !== null ? config.questions[editingIndex] : null}
          onSave={handleSaveQuestion}
          onCancel={() => { setShowEditor(false); setEditingIndex(null) }}
        />
      )}
    </div>
  )
}
