// AI速读组件 — 样式完全还原自 news_cms_v4_ai_summary.html
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface Props {
  title: string;
  content: string;
  lead: string;
  excerpt: string;
  articleId?: number;
}

type State = 'idle' | 'loading' | 'captcha' | 'done' | 'error';

function getOrCreateSessionId(articleId: number): string {
  if (typeof window === 'undefined') return '';
  const key = `ai_session_${articleId}`;
  let sid = sessionStorage.getItem(key);
  if (!sid) {
    sid = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(key, sid);
  }
  return sid;
}

export default function AiSummary({ title, content, lead, excerpt, articleId }: Props) {
  const [state, setState]   = useState<State>('idle');
  const [errMsg, setErrMsg] = useState('');
  const [fromCache, setFromCache] = useState(false);
  const [regenCount, setRegenCount] = useState(0);
  const regenLimit = 2;

  // Streaming display state
  const [summaryHtml, setSummaryHtml]     = useState('');
  const [commentaryText, setCommentaryText] = useState('');
  const [keywords, setKeywords]           = useState<string[]>([]);
  const [streamCursor, setStreamCursor]   = useState<'summary'|'commentary'|''>('');

  // Captcha state
  const [captchaChallenge, setCaptchaChallenge] = useState('');
  const [captchaToken, setCaptchaToken]   = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaError, setCaptchaError]   = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [passToken, setPassToken]         = useState('');

  const sessionIdRef = useRef('');

  useEffect(() => {
    if (articleId) {
      const sid = getOrCreateSessionId(articleId);
      sessionIdRef.current = sid;
      fetch(`/api/ai-summary?id=${articleId}&session=${encodeURIComponent(sid)}`)
        .then(r => r.json())
        .then(({ cache, regen_count }) => {
          setRegenCount(regen_count ?? 0);
          if (cache) {
            applyFinalText(cache);
            setState('done');
            setFromCache(true);
          }
        })
        .catch(() => {});
    }
  }, [articleId]);

  function applyFinalText(text: string) {
    const s1 = text.indexOf('【三点速读】');
    const s2 = text.indexOf('【编辑观点】');
    const s3 = text.indexOf('【关键词】');
    if (s1 !== -1) {
      const raw = text.slice(s1 + 7, s2 !== -1 ? s2 : text.length).trim();
      setSummaryHtml(formatSummaryHtml(raw));
    }
    if (s2 !== -1) {
      setCommentaryText(text.slice(s2 + 7, s3 !== -1 ? s3 : text.length).trim());
    }
    if (s3 !== -1) {
      setKeywords(text.slice(s3 + 5).trim().split(/[,，、]/).map(k => k.trim()).filter(Boolean).slice(0, 5));
    }
    setStreamCursor('');
  }

  function applyStreamText(text: string) {
    const s1 = text.indexOf('【三点速读】');
    const s2 = text.indexOf('【编辑观点】');
    const s3 = text.indexOf('【关键词】');

    if (s1 !== -1) {
      const end = s2 !== -1 ? s2 : text.length;
      const raw = text.slice(s1 + 7, end).trim();
      setSummaryHtml(formatSummaryHtml(raw));
      setStreamCursor(s2 === -1 ? 'summary' : '');
    }
    if (s2 !== -1) {
      const end = s3 !== -1 ? s3 : text.length;
      setCommentaryText(text.slice(s2 + 7, end).trim());
      setStreamCursor(s3 === -1 ? 'commentary' : '');
      if (s1 !== -1) setStreamCursor('commentary');
    }
  }

  function formatSummaryHtml(raw: string): string {
    return raw
      .replace(/①/g, '<br>① ')
      .replace(/②/g, '<br>② ')
      .replace(/③/g, '<br>③ ')
      .replace(/^<br>/, '');
  }

  const fetchCaptcha = useCallback(async () => {
    setCaptchaAnswer(''); setCaptchaError('');
    const res  = await fetch('/api/ai-captcha');
    const json = await res.json();
    setCaptchaChallenge(json.challenge);
    setCaptchaToken(json.token);
  }, []);

  const submitCaptcha = async () => {
    setCaptchaLoading(true); setCaptchaError('');
    try {
      const res  = await fetch('/api/ai-captcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: captchaToken, answer: Number(captchaAnswer) }),
      });
      const json = await res.json();
      if (!json.ok) {
        setCaptchaError(json.error || '验证失败');
        fetchCaptcha();
        return;
      }
      setPassToken(json.pass_token);
      setState('loading');
      await callGenerate(true, json.pass_token);
    } finally {
      setCaptchaLoading(false);
    }
  };

  const callGenerate = async (forceRefresh: boolean, pt?: string) => {
    setErrMsg(''); setFromCache(false);
    setSummaryHtml(''); setCommentaryText(''); setKeywords([]);
    try {
      const res = await fetch('/api/ai-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, content, lead, excerpt,
          article_id: articleId,
          force_refresh: forceRefresh,
          session_id: sessionIdRef.current,
          pass_token: pt ?? passToken,
        }),
      });
      const json = await res.json();

      if (res.status === 429 && json.error === 'CAPTCHA_REQUIRED') {
        setState('captcha');
        await fetchCaptcha();
        return;
      }
      if (!res.ok) { setErrMsg(json.error || '请求失败'); setState('error'); return; }

      applyFinalText(json.result ?? '');
      setState('done');
      setFromCache(json.cached ?? false);
      if (forceRefresh) setRegenCount(prev => prev + 1);

    } catch (err) {
      setErrMsg((err as Error).message); setState('error');
    }
  };

  const handleGenerate = () => { setState('loading'); callGenerate(false); };

  const handleRegen = async () => {
    if (!confirm('重新生成将消耗 API Token，确认继续？')) return;
    if (articleId) await fetch(`/api/ai-summary?id=${articleId}`, { method: 'DELETE' });
    setState('loading');
    await callGenerate(true);
  };

  const regenLeft = Math.max(0, regenLimit - regenCount);

  // ── Inline styles (pixel-perfect match to the HTML reference) ──────────────

  const widgetStyle: React.CSSProperties = {
    background: '#fff',
    border: '1px solid #E5E5E0',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  };
  const headStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '12px 14px',
    borderBottom: '1px solid #E5E5E0',
    background: 'linear-gradient(135deg,#1a1a1a 0%,#2d2d2a 100%)',
  };
  const iconStyle: React.CSSProperties = {
    width: 22, height: 22, borderRadius: 5,
    background: 'linear-gradient(135deg,#B91C1C,#7c3aed)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  };
  const bodyStyle: React.CSSProperties = { padding: '12px 14px' };

  const sectionLabelStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 5,
    fontSize: 9, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase',
    color: '#9A9A92', marginBottom: 7,
  };
  const sectionBarStyle: React.CSSProperties = {
    width: 3, height: 10, borderRadius: 2, background: '#B91C1C', flexShrink: 0,
  };
  const summaryTextStyle: React.CSSProperties = {
    fontFamily: "'Noto Serif SC', Georgia, serif",
    fontSize: '.78rem', lineHeight: 1.8,
    color: '#3D3D3A', marginBottom: 12, minHeight: 20,
  };
  const commentaryWrapStyle: React.CSSProperties = {
    background: 'linear-gradient(135deg,#fef2f2,#fdf8f8)',
    border: '1px solid #fecaca',
    borderRadius: 6, padding: '10px 11px', marginBottom: 10,
  };
  const commentaryLabelStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 4,
    fontSize: 9, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase',
    color: '#B91C1C', marginBottom: 6,
  };
  const commentaryTextStyle: React.CSSProperties = {
    fontFamily: "'Noto Serif SC', Georgia, serif",
    fontSize: '.75rem', lineHeight: 1.75, color: '#3D3D3A', minHeight: 16,
  };
  const tagsRowStyle: React.CSSProperties = {
    display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 5,
  };
  const tagStyle: React.CSSProperties = {
    fontSize: 10, color: '#B91C1C',
    border: '1px solid #fecaca', borderRadius: 99,
    padding: '2px 8px', background: '#fef2f2',
  };
  const refreshBtnStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4,
    fontSize: 10, color: '#9A9A92', cursor: 'pointer',
    background: 'none', border: 'none', padding: 0, width: '100%',
    marginTop: 8,
  };
  const generateBtnStyle: React.CSSProperties = {
    width: '100%', padding: '9px 0',
    background: '#B91C1C', color: '#fff',
    border: 'none', borderRadius: 6,
    fontFamily: "'Noto Sans SC', system-ui, sans-serif",
    fontSize: 12, fontWeight: 500,
    cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
  };
  const hintStyle: React.CSSProperties = {
    fontSize: 11, color: '#9A9A92', textAlign: 'center', marginTop: 8, lineHeight: 1.5,
  };

  const cursorSpan = (
    <span style={{
      display: 'inline-block', width: 1, height: '.85em',
      background: '#6B6B63', marginLeft: 1, verticalAlign: 'text-bottom',
      animation: 'ai-blink .7s step-end infinite',
    }} />
  );

  return (
    <>
      <style>{`
        @keyframes ai-pulse{0%,100%{opacity:.3;transform:scale(1)}50%{opacity:1;transform:scale(1.2)}}
        @keyframes ai-blink{0%,100%{opacity:1}50%{opacity:0}}
        .ai-dot-1{animation:ai-pulse 1.2s ease-in-out infinite}
        .ai-dot-2{animation:ai-pulse 1.2s ease-in-out infinite;animation-delay:.2s}
        .ai-dot-3{animation:ai-pulse 1.2s ease-in-out infinite;animation-delay:.4s}
        .ai-refresh-btn:hover{color:#B91C1C !important}
        .ai-gen-btn:hover{background:#991B1B !important}
        .ai-gen-btn:disabled{background:#ccc !important;cursor:not-allowed !important}
      `}</style>

      <div style={widgetStyle}>
        {/* Header */}
        <div style={headStyle}>
          <div style={iconStyle}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/>
              <path d="M12 8v4l3 3"/>
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#fff', letterSpacing: '-.01em' }}>AI 速读</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,.45)', marginTop: 1 }}>由 Claude 生成 · 仅供参考</div>
          </div>
          {fromCache && state === 'done' && (
            <span style={{ fontSize: 9, background: 'rgba(255,255,255,.1)', color: 'rgba(255,255,255,.5)', borderRadius: 3, padding: '2px 6px' }}>
              已缓存
            </span>
          )}
        </div>

        <div style={bodyStyle}>

          {/* ── Idle ─────────────────────────────────── */}
          {state === 'idle' && (
            <div>
              <button
                className="ai-gen-btn"
                style={generateBtnStyle}
                onClick={handleGenerate}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
                生成 AI 点评
              </button>
              <p style={hintStyle}>一键生成本文摘要<br />与深度观点点评</p>
            </div>
          )}

          {/* ── Loading ───────────────────────────────── */}
          {state === 'loading' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
              <div style={{ display: 'flex', gap: 3 }}>
                {[1,2,3].map(n => (
                  <div key={n} className={`ai-dot-${n}`} style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: '#B91C1C', opacity: .3,
                  }} />
                ))}
              </div>
              <span style={{ fontSize: 11, color: '#9A9A92' }}>Claude 正在阅读全文…</span>
            </div>
          )}

          {/* ── Captcha ───────────────────────────────── */}
          {state === 'captcha' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#111' }}>本文重新生成已达 {regenLimit} 次上限</p>
                  <p style={{ fontSize: 10, color: '#9A9A92' }}>完成验证后可继续</p>
                </div>
              </div>
              <div style={{ background: '#F4F4F0', borderRadius: 6, padding: '10px 16px', marginBottom: 10, textAlign: 'center' }}>
                <p style={{ fontSize: 10, color: '#9A9A92', marginBottom: 4 }}>请计算</p>
                <p style={{ fontSize: 22, fontWeight: 700, color: '#111', letterSpacing: '.05em' }}>{captchaChallenge || '加载中…'}</p>
              </div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                <input
                  type="number" value={captchaAnswer}
                  onChange={e => setCaptchaAnswer(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && captchaAnswer && submitCaptcha()}
                  placeholder="输入答案"
                  autoFocus
                  style={{ flex: 1, border: '1px solid #E5E5E0', borderRadius: 5, padding: '5px 10px', fontSize: 13, outline: 'none', textAlign: 'center', fontFamily: 'inherit' }}
                />
                <button
                  onClick={submitCaptcha}
                  disabled={!captchaAnswer || captchaLoading}
                  style={{ padding: '5px 12px', background: '#B91C1C', color: '#fff', border: 'none', borderRadius: 5, fontSize: 11, cursor: 'pointer', fontWeight: 500, opacity: (!captchaAnswer || captchaLoading) ? .5 : 1 }}
                >
                  {captchaLoading ? '验证中…' : '确认'}
                </button>
              </div>
              {captchaError && <p style={{ fontSize: 11, color: '#ef4444', textAlign: 'center', marginBottom: 4 }}>{captchaError}</p>}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button onClick={fetchCaptcha} style={{ fontSize: 10, color: '#9A9A92', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 4v6h6"/><path d="M23 20v-6h-6"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>
                  换一题
                </button>
                <button onClick={() => setState('done')} style={{ fontSize: 10, color: '#9A9A92', background: 'none', border: 'none', cursor: 'pointer' }}>取消</button>
              </div>
            </div>
          )}

          {/* ── Error ─────────────────────────────────── */}
          {state === 'error' && (
            <div>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 5, padding: '8px 10px', fontSize: 11, color: '#ef4444', marginBottom: 8, lineHeight: 1.5 }}>
                {errMsg}
              </div>
              <button onClick={() => setState('idle')} style={{ fontSize: 10, color: '#9A9A92', background: 'none', border: 'none', cursor: 'pointer' }}>← 返回</button>
            </div>
          )}

          {/* ── Done ──────────────────────────────────── */}
          {state === 'done' && (
            <div>
              {/* 三点速读 */}
              {(summaryHtml || streamCursor === 'summary') && (
                <div>
                  <div style={sectionLabelStyle}>
                    <div style={sectionBarStyle} />
                    三点速读
                  </div>
                  <div
                    style={summaryTextStyle}
                    dangerouslySetInnerHTML={{
                      __html: summaryHtml + (streamCursor === 'summary'
                        ? '<span style="display:inline-block;width:1px;height:.85em;background:#6B6B63;margin-left:1px;vertical-align:text-bottom;animation:ai-blink .7s step-end infinite"></span>'
                        : '')
                    }}
                  />
                </div>
              )}

              {/* 编辑观点 */}
              {(commentaryText || streamCursor === 'commentary') && (
                <div style={commentaryWrapStyle}>
                  <div style={commentaryLabelStyle}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="#B91C1C">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                    编辑观点
                  </div>
                  <div style={commentaryTextStyle}>
                    {commentaryText}
                    {streamCursor === 'commentary' && cursorSpan}
                  </div>
                </div>
              )}

              {/* 关键词 */}
              {keywords.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={sectionLabelStyle}>
                    <div style={sectionBarStyle} />
                    AI 提取关键词
                  </div>
                  <div style={tagsRowStyle}>
                    {keywords.map(k => (
                      <span key={k} style={tagStyle}>#{k}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* 重新生成 */}
              <button
                className="ai-refresh-btn"
                style={refreshBtnStyle}
                onClick={handleRegen}
                title="消耗 Token，重新生成"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M1 4v6h6"/><path d="M23 20v-6h-6"/>
                  <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15"/>
                </svg>
                重新生成{regenLeft > 0 ? ` (剩余 ${regenLeft} 次)` : ''}
              </button>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
