const { chromium } = require('playwright-core')

let browser = null
let isRunning = false

async function launchBrowser() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({
        channel,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      })
    } catch (_) {
      // 当前 channel 不可用，尝试下一个
    }
  }
  throw new Error('未找到可用浏览器，请安装 Chrome 或 Edge')
}

/**
 * 按比例随机选择一个索引
 * @param {number[]} ratios - 比例数组，如 [0.4, 0.6]
 * @returns {number} 选中的索引
 */
function weightedRandom(ratios) {
  const total = ratios.reduce((sum, r) => sum + r, 0)
  let rand = Math.random() * total
  for (let i = 0; i < ratios.length; i++) {
    rand -= ratios[i]
    if (rand <= 0) return i
  }
  return ratios.length - 1
}

/**
 * 根据配置生成一份答案
 * @param {object[]} questions
 * @returns {object[]} answers
 */
function generateAnswers(questions) {
  return questions.map((q) => {
    if (q.type === 'radio') {
      const idx = weightedRandom(q.ratios)
      return { topic: q.topic, type: 'radio', value: idx }
    }

    if (q.type === 'checkbox') {
      // 每个选项独立按比例决定是否选中
      const selected = q.options
        .map((_, i) => (Math.random() < (q.ratios[i] || 0.5) ? i : null))
        .filter((i) => i !== null)
      // 保证至少选一个
      if (selected.length === 0) selected.push(0)
      return { topic: q.topic, type: 'checkbox', value: selected }
    }

    if (q.type === 'text') {
      const idx = weightedRandom(q.ratios)
      return { topic: q.topic, type: 'text', value: q.options[idx] }
    }

    if (q.type === 'scale') {
      const idx = weightedRandom(q.ratios)
      return { topic: q.topic, type: 'scale', value: idx }
    }

    return null
  }).filter(Boolean)
}

/**
 * 填写一份问卷
 * @param {object} page - Playwright page
 * @param {object[]} answers
 */
async function fillOnce(page, answers) {
  for (const answer of answers) {
    const questionSel = `div.field[topic="${answer.topic}"]`
    const questionEl = page.locator(questionSel)

    // 随机延迟模拟人工操作 (300~800ms)
    await page.waitForTimeout(300 + Math.random() * 500)

    if (answer.type === 'radio') {
      const options = questionEl.locator('a.jqradio')
      const count = await options.count()
      if (answer.value < count) {
        await options.nth(answer.value).click()
      }
    }

    if (answer.type === 'checkbox') {
      const options = questionEl.locator('a.jqcheck')
      for (const idx of answer.value) {
        const count = await options.count()
        if (idx < count) {
          await options.nth(idx).click()
        }
      }
    }

    if (answer.type === 'text') {
      const textarea = questionEl.locator('textarea')
      await textarea.fill(answer.value)
    }

    if (answer.type === 'scale') {
      // 量表题：通常是一排数字按钮
      const options = questionEl.locator('a.scale-item, li.scale-item, .scalable a')
      const count = await options.count()
      if (answer.value < count) {
        await options.nth(answer.value).click()
      }
    }
  }

  // 提交
  await page.waitForTimeout(500 + Math.random() * 500)
  const submitBtn = page.locator('#ctlNext')
  await submitBtn.click()

  // 等待提交完成（出现感谢页或跳转）
  await page.waitForTimeout(2000 + Math.random() * 1000)
}

/**
 * 主函数：批量提交问卷
 * @param {object} config - { url, count, questions }
 * @param {Function} onProgress - 进度回调 ({ current, total, status })
 */
async function runSurvey(config, onProgress) {
  isRunning = true
  const { url, count, questions } = config

  onProgress({ current: 0, total: count, status: 'launching', success: 0, failed: 0 })
  browser = await launchBrowser()

  let success = 0
  let failed = 0

  for (let i = 0; i < count; i++) {
    if (!isRunning) break

    const context = await browser.newContext({
      userAgent: randomUA(),
      viewport: { width: 1280, height: 800 }
    })
    const page = await context.newPage()

    onProgress({ current: i, total: count, status: 'loading', success, failed })

    try {
      await page.goto(url, { timeout: 30000, waitUntil: 'domcontentloaded' })
      await page.waitForSelector('div.field', { timeout: 15000 })

      const answers = generateAnswers(questions)
      await fillOnce(page, answers)

      success++
      onProgress({ current: i + 1, total: count, status: 'success', success, failed })
    } catch (err) {
      failed++
      onProgress({
        current: i + 1,
        total: count,
        status: 'failed',
        success,
        failed,
        error: err.message
      })
    } finally {
      await context.close()
    }

    // 每次提交后随机等待 2~5 秒
    if (i < count - 1 && isRunning) {
      await new Promise((r) => setTimeout(r, 2000 + Math.random() * 3000))
    }
  }

  await browser.close()
  browser = null
  isRunning = false

  return { success, failed, total: count }
}

function stopSurvey() {
  isRunning = false
  if (browser) {
    browser.close()
    browser = null
  }
}

function randomUA() {
  const uas = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36 Edg/118.0.0.0'
  ]
  return uas[Math.floor(Math.random() * uas.length)]
}

/**
 * 自动识别问卷题目结构
 * @param {string} url - 问卷链接
 * @returns {object[]} 识别到的题目列表
 */
async function detectQuestions(url) {
  const browser = await launchBrowser()
  const context = await browser.newContext({ userAgent: randomUA() })
  const page = await context.newPage()

  try {
    await page.goto(url, { timeout: 30000, waitUntil: 'domcontentloaded' })
    await page.waitForSelector('div.field[topic]', { timeout: 15000 })

    const questions = await page.evaluate(() => {
      function evenRatios(n) {
        const base = Math.round((1 / n) * 100) / 100
        const arr = Array(n).fill(base)
        const diff = Math.round((1 - arr.reduce((s, v) => s + v, 0)) * 100) / 100
        arr[0] = Math.round((arr[0] + diff) * 100) / 100
        return arr
      }

      const fields = document.querySelectorAll('div.field[topic]')
      const result = []

      fields.forEach((field) => {
        const topic = parseInt(field.getAttribute('topic'))
        const rawType = (field.getAttribute('type') || '').toLowerCase()

        // 获取题目标题（去掉序号前缀）
        const titleEl = field.querySelector('.field-label, h4, .title, p.title')
        const title = titleEl
          ? titleEl.textContent.trim().replace(/^\d+[.、\s]+/, '').trim()
          : `第 ${topic} 题`

        let qType = 'radio'
        let options = []

        // 单选
        const radioEls = field.querySelectorAll('a.jqradio')
        // 多选
        const checkEls = field.querySelectorAll('a.jqcheck')
        // 量表
        const scaleEls = field.querySelectorAll('.scalable a, a.scale-item, li.scale-item a')
        // 填空
        const textEl = field.querySelector('textarea, input[type="text"].quota')
        // 下拉
        const selectEl = field.querySelector('select')

        // 从 a.jqcheck/a.jqradio 的父容器里找 div.label，因为 a 本身是空标签
        function getLabelText(el) {
          const wrapper = el.closest('.ui-checkbox, .ui-radio, li, .label-wrap')
          if (wrapper) {
            const label = wrapper.querySelector('.label, .opt-label')
            if (label) return label.textContent.trim()
          }
          return el.textContent.trim()
        }

        if (scaleEls.length > 0 || rawType === 'scale') {
          qType = 'scale'
          options = Array.from(scaleEls).map((el) => el.textContent.trim()).filter(Boolean)
          if (options.length === 0) options = ['1', '2', '3', '4', '5']
        } else if (checkEls.length > 0 || rawType === 'checkbox') {
          qType = 'checkbox'
          options = Array.from(checkEls).map(getLabelText).filter(Boolean)
        } else if (radioEls.length > 0 || rawType === 'radio') {
          qType = 'radio'
          options = Array.from(radioEls).map(getLabelText).filter(Boolean)
        } else if (selectEl) {
          qType = 'radio'
          options = Array.from(selectEl.options)
            .filter((o) => o.value)
            .map((o) => o.text.trim())
        } else if (textEl || rawType === 'text' || rawType === 'textarea') {
          qType = 'text'
          options = ['非常满意', '比较满意', '一般', '不太满意']
        } else {
          return // 跳过无法识别的题型（如矩阵、分页符等）
        }

        if (options.length === 0) return

        result.push({
          topic,
          type: qType,
          title,
          options,
          ratios: evenRatios(options.length)
        })
      })

      return result
    })

    return questions
  } finally {
    await browser.close()
  }
}

module.exports = { runSurvey, stopSurvey, detectQuestions }
