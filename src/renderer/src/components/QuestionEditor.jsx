import { useState } from 'react'
import './QuestionEditor.css'

const TYPE_OPTIONS = [
  { value: 'radio', label: '单选题' },
  { value: 'checkbox', label: '多选题' },
  { value: 'text', label: '填空题' },
  { value: 'scale', label: '量表题' }
]

function initState(initial) {
  if (initial) return JSON.parse(JSON.stringify(initial))
  return {
    topic: 1,
    type: 'radio',
    options: ['选项1', '选项2'],
    ratios: [0.5, 0.5]
  }
}

export default function QuestionEditor({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(() => initState(initial))
  const [error, setError] = useState('')

  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  // 切换题型时重置选项
  const handleTypeChange = (type) => {
    if (type === 'scale') {
      setForm((f) => ({
        ...f,
        type,
        options: ['1', '2', '3', '4', '5'],
        ratios: [0.2, 0.2, 0.2, 0.2, 0.2]
      }))
    } else if (type === 'text') {
      setForm((f) => ({
        ...f,
        type,
        options: ['答案1', '答案2'],
        ratios: [0.5, 0.5]
      }))
    } else {
      setForm((f) => ({
        ...f,
        type,
        options: ['选项1', '选项2'],
        ratios: [0.5, 0.5]
      }))
    }
  }

  const addOption = () => {
    const n = form.options.length + 1
    const newOptions = [...form.options, `选项${n}`]
    const newRatios = evenRatios(newOptions.length)
    setForm((f) => ({ ...f, options: newOptions, ratios: newRatios }))
  }

  const removeOption = (i) => {
    if (form.options.length <= 2) return
    const newOptions = form.options.filter((_, idx) => idx !== i)
    const newRatios = evenRatios(newOptions.length)
    setForm((f) => ({ ...f, options: newOptions, ratios: newRatios }))
  }

  const updateOption = (i, val) => {
    const options = [...form.options]
    options[i] = val
    setForm((f) => ({ ...f, options }))
  }

  const updateRatio = (i, val) => {
    const ratios = [...form.ratios]
    ratios[i] = Number(val)
    setForm((f) => ({ ...f, ratios }))
  }

  // 自动平均剩余比例
  const autoBalance = () => {
    const even = evenRatios(form.options.length)
    setForm((f) => ({ ...f, ratios: even }))
  }

  const handleSave = () => {
    setError('')
    if (!form.topic || form.topic < 1) {
      setError('题目编号必须 ≥ 1')
      return
    }
    if (form.options.some((o) => !o.trim())) {
      setError('选项内容不能为空')
      return
    }
    const total = form.ratios.reduce((s, r) => s + Number(r), 0)
    if (form.type !== 'checkbox' && Math.abs(total - 1) > 0.01) {
      setError(`比例之和须为 1，当前为 ${total.toFixed(2)}`)
      return
    }
    onSave(form)
  }

  const totalRatio = form.ratios.reduce((s, r) => s + Number(r), 0)
  const isScale = form.type === 'scale'
  const isText = form.type === 'text'

  return (
    <div className="modal-mask" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{initial ? '编辑题目' : '添加题目'}</h3>
          <button className="close-btn" onClick={onCancel}>✕</button>
        </div>

        <div className="modal-body">
          {/* 题目编号 + 类型 */}
          <div className="field-row">
            <div className="field-item">
              <label>题目编号（第几题）</label>
              <input
                type="number"
                min={1}
                value={form.topic}
                onChange={(e) => setField('topic', Number(e.target.value))}
              />
            </div>
            <div className="field-item">
              <label>题目类型</label>
              <select value={form.type} onChange={(e) => handleTypeChange(e.target.value)}>
                {TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 选项 + 比例 */}
          <div className="options-header">
            <span>{isText ? '预设答案' : isScale ? '刻度选项' : '选项'}</span>
            <span>{form.type === 'checkbox' ? '选中概率' : '比例'}</span>
          </div>

          <div className="options-list">
            {form.options.map((opt, i) => (
              <div key={i} className="option-row">
                <input
                  className="opt-input"
                  value={opt}
                  disabled={isScale}
                  onChange={(e) => updateOption(i, e.target.value)}
                  placeholder={isText ? `答案 ${i + 1}` : `选项 ${i + 1}`}
                />
                <div className="ratio-cell">
                  <input
                    type="number"
                    className="ratio-input"
                    min={0}
                    max={1}
                    step={0.05}
                    value={form.ratios[i]}
                    onChange={(e) => updateRatio(i, e.target.value)}
                  />
                  <span className="ratio-pct">
                    {Math.round(Number(form.ratios[i]) * 100)}%
                  </span>
                </div>
                {!isScale && (
                  <button
                    className="remove-btn"
                    onClick={() => removeOption(i)}
                    disabled={form.options.length <= 2}
                    title="删除"
                  >✕</button>
                )}
              </div>
            ))}
          </div>

          {!isScale && (
            <button className="btn-add-opt" onClick={addOption}>+ 添加选项</button>
          )}

          {/* 比例汇总 */}
          {form.type !== 'checkbox' && (
            <div className={`ratio-sum ${Math.abs(totalRatio - 1) > 0.01 ? 'bad' : 'good'}`}>
              比例合计：{totalRatio.toFixed(2)}
              {Math.abs(totalRatio - 1) > 0.01 && (
                <button className="btn-balance" onClick={autoBalance}>平均分配</button>
              )}
            </div>
          )}

          {error && <div className="error-msg">{error}</div>}
        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onCancel}>取消</button>
          <button className="btn-confirm" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  )
}

function evenRatios(n) {
  const base = Math.floor((1 / n) * 100) / 100
  const arr = Array(n).fill(base)
  // 修正精度误差
  const diff = Math.round((1 - arr.reduce((s, v) => s + v, 0)) * 100) / 100
  arr[0] = Math.round((arr[0] + diff) * 100) / 100
  return arr
}
