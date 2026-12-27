const SEL_SCAN = (s, fn) => {
  let depth = 0
  let quote = ''
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = ''
      continue
    }
    if (ch === '\\') {
      i++
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    else if (fn(i, ch, depth) === false) return i
  }
  return -1
}
const splitTop = (s) => {
  const out = []
  let from = 0
  SEL_SCAN(s, (i, ch, d) => {
    if (ch === ',' && d === 0) {
      out.push(s.slice(from, i).trim())
      from = i + 1
    }
  })
  out.push(s.slice(from).trim())
  return out
}
const subjectAt = (s) => {
  let at = 0
  SEL_SCAN(s, (i, ch, d) => {
    if (d === 0 && (ch === ' ' || ch === '>' || ch === '+' || ch === '~')) at = i + 1
  })
  return at
}
function specificity(s) {
  const sp = [0, 0, 0]
  const add = (v) => v.forEach((n, k) => (sp[k] += n))
  const re = /::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?|#[\w-]+|\.(?:\\.|[\w-])+|\[[^\]]*\]|\*|[a-zA-Z][\w-]*/g
  for (const [tok] of s.matchAll(re)) {
    const fn = /^:(is|not|has|where)\((.*)\)$/s.exec(tok)
    if (fn) {
      if (fn[1] !== 'where') {
        const each = splitTop(fn[2]).map(specificity)
        add(each.reduce((a, b) => (cmpSpec(b, a) > 0 ? b : a), [0, 0, 0]))
      }
    } else if (tok.startsWith('::')) sp[2]++
    else if (tok[0] === '#') sp[0]++
    else if (tok[0] === '.' || tok[0] === '[' || tok[0] === ':') sp[1]++
    else if (tok !== '*') sp[2]++
  }
  return sp
}
const cmpSpec = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
const bucketable = (arg) => /^[\w#.-]/.test(arg.slice(subjectAt(arg)))
function expandSubject(sel) {
  const at = subjectAt(sel)
  const subject = sel.slice(at)
  if (!subject.startsWith(':is(')) return [sel]
  let depth = 0
  let end = -1
  for (let i = 3, q = ''; i < subject.length; i++) {
    const ch = subject[i]
    if (q) {
      if (ch === '\\') i++
      else if (ch === q) q = ''
    } else if (ch === '"' || ch === "'") q = ch
    else if (ch === '\\') i++
    else if (ch === '(') depth++
    else if (ch === ')' && --depth === 0) {
      end = i
      break
    }
  }
  if (end < 0) return [sel]
  const args = splitTop(subject.slice(4, end))
  if (args.length < 2 || !args.every(bucketable)) return [sel]
  const prefix = sel.slice(0, at)
  const rest = subject.slice(end + 1)
  const complexOk = /(^|[\s>+~])body(\[[^\]]*\])*\s+$/.test(prefix) && !/[>+~]\s*$/.test(prefix)
  if (!complexOk && args.some((a) => subjectAt(a) > 0)) return [sel]
  const specs = args.map(specificity)
  const top = specs.reduce((a, b) => (cmpSpec(b, a) > 0 ? b : a))
  const out = args.map((a, k) => {
    const pad = [':not(#rl-none)', ':not(.rl-none)', ':not(rl-none)'].map((p, c) => p.repeat(Math.max(0, top[c] - specs[k][c]))).join('')
    return prefix + a + pad + rest
  })
  return out
}
export function splitSubjectIs(text) {
  let out = ''
  let from = 0
  const stack = []
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '/' && text[i + 1] === '*') i = text.indexOf('*/', i + 2) + 1 || text.length
    else if (ch === ';' && stack.at(-1) !== 'decl') {
      out += text.slice(from, i + 1)
      from = i + 1
    } else if (ch === '{') {
      const prelude = text.slice(from, i)
      const head = prelude.trim()
      const top = stack.at(-1)
      if (head.startsWith('@')) {
        stack.push(/^@(media|supports|container|layer|scope|document)\b/.test(head) ? 'group' : /^@(-webkit-)?keyframes\b/.test(head) ? 'frames' : 'decl')
        out += prelude + '{'
      } else if (top === 'frames' || top === 'decl') {
        stack.push('decl')
        out += prelude + '{'
      } else {
        stack.push('decl')
        const lead = prelude.slice(0, prelude.length - prelude.trimStart().length)
        out += lead + splitTop(head.replace(/\/\*[\s\S]*?\*\//g, '').trim()).flatMap(expandSubject).join(', ') + ' {'
      }
      from = i + 1
    } else if (ch === '}') {
      stack.pop()
      out += text.slice(from, i + 1)
      from = i + 1
    }
  }
  return out + text.slice(from)
}

export function expandSkinCss(css) {
  const targets = []
  const marked = css.replace(/\[class~="(rl:[^"]+)"\]/g, (_, ref) => '.__rl_target_' + (targets.push(ref) - 1))
  return splitSubjectIs(marked).replace(/\.__rl_target_(\d+)/g, (_, i) => '[class~="' + targets[Number(i)] + '"]')
}
