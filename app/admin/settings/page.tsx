// Generated: 2026-03-14 14:00
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface SettingsForm {
  anthropic_api_key: string;
  site_name: string;
  site_description: string;
  ai_summary_enabled: string;
  ai_summary_prompt: string;
  twitter_api_key: string;
  twitter_api_secret: string;
  twitter_access_token: string;
  twitter_access_secret: string;
  telegram_bot_token: string;
  telegram_chat_id: string;
  facebook_page_id: string;
  facebook_page_token: string;
  home_hero_count: string;
  home_sidebar_count: string;
  home_featured_count: string;
  home_grid_count: string;
  home_list_count: string;
}

const DEFAULT_FORM: SettingsForm = {
  anthropic_api_key: '',
  site_name: '',
  site_description: '',
  ai_summary_enabled: '1',
  ai_summary_prompt: '',
  twitter_api_key: '',
  twitter_api_secret: '',
  twitter_access_token: '',
  twitter_access_secret: '',
  telegram_bot_token: '',
  telegram_chat_id: '',
  facebook_page_id: '',
  facebook_page_token: '',
  home_hero_count: '1',
  home_sidebar_count: '5',
  home_featured_count: '2',
  home_grid_count: '9',
  home_list_count: '6',
};

export default function SettingsPage() {
  const [form, setForm]       = useState<SettingsForm>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [saved, setSaved]     = useState(false);
  const [error, setError]     = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [socialStatus, setSocialStatus] = useState<Record<string, { ok: boolean; error?: string }>>({});
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => { setForm(prev => ({ ...prev, ...data })); })
      .catch(() => setError('加载设置失败'))
      .finally(() => setLoading(false));
  }, []);

  const set = (key: keyof SettingsForm, value: string) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true); setError(''); setSaved(false); setTestResult(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error || '保存失败');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const checkSocialStatus = async () => {
    setCheckingStatus(true);
    try {
      const res = await fetch('/api/social/status');
      setSocialStatus(await res.json());
    } catch { /* ignore */ } finally {
      setCheckingStatus(false);
    }
  };

  const testApiKey = async () => {
    if (!form.anthropic_api_key || form.anthropic_api_key.startsWith('••')) {
      setTestResult({ ok: false, msg: '请先填入 API Key' });
      return;
    }
    setTesting(true); setTestResult(null);
    try {
      // Save first, then trigger a minimal AI request
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anthropic_api_key: form.anthropic_api_key }),
      });
      const res = await fetch('/api/ai-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'API 连通性测试', content: '测试内容', lead: '' }),
      });
      if (res.ok) {
        setTestResult({ ok: true, msg: 'API Key 有效，连接成功 ✓' });
      } else {
        const j = await res.json().catch(() => ({}));
        setTestResult({ ok: false, msg: j.error || `连接失败 (${res.status})` });
      }
    } catch {
      setTestResult({ ok: false, msg: '网络错误，请检查服务器' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="text-sm text-gray-400 font-sans">加载中…</div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-sans text-2xl font-bold text-ink">站点设置</h1>
          <p className="font-sans text-sm text-ink-muted mt-1">配置 API Key 和站点基本信息</p>
        </div>
        <Link href="/admin" className="font-sans text-sm text-ink-muted hover:text-accent transition-colors">
          ← 仪表盘
        </Link>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 text-sm font-sans px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Section: AI */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border bg-admin-bg flex items-center gap-3">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-red-700 to-purple-600 flex items-center justify-center flex-shrink-0">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
            </svg>
          </div>
          <div>
            <p className="font-sans text-sm font-semibold text-ink">AI 速读配置</p>
            <p className="font-sans text-xs text-ink-muted">由 Anthropic Claude 提供能力</p>
          </div>
          {/* Enable toggle */}
          <div className="ml-auto flex items-center gap-2">
            <span className="font-sans text-xs text-ink-muted">
              {form.ai_summary_enabled === '1' ? '已启用' : '已关闭'}
            </span>
            <button
              onClick={() => set('ai_summary_enabled', form.ai_summary_enabled === '1' ? '0' : '1')}
              className={`relative w-9 h-5 rounded-full transition-colors ${form.ai_summary_enabled === '1' ? 'bg-accent' : 'bg-border'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.ai_summary_enabled === '1' ? 'translate-x-4' : ''}`} />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* API Key */}
          <div>
            <label className="block font-sans text-xs font-semibold text-ink uppercase tracking-wider mb-2">
              Anthropic API Key
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={form.anthropic_api_key}
                  onChange={e => set('anthropic_api_key', e.target.value)}
                  placeholder="sk-ant-api03-…"
                  className="w-full border border-border rounded-lg px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-accent outline-none pr-10"
                />
                <button
                  onClick={() => setShowKey(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
                  title={showKey ? '隐藏' : '显示'}
                >
                  {showKey ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
              <button
                onClick={testApiKey}
                disabled={testing}
                className="flex-shrink-0 px-4 py-2.5 border border-border rounded-lg font-sans text-sm text-ink-secondary hover:border-accent hover:text-accent transition-colors disabled:opacity-50"
              >
                {testing ? '测试中…' : '测试连接'}
              </button>
            </div>

            {/* Test result */}
            {testResult && (
              <div className={`mt-2 text-xs font-sans px-3 py-2 rounded-md ${testResult.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                {testResult.msg}
              </div>
            )}

            <p className="font-sans text-xs text-ink-muted mt-2 leading-relaxed">
              前往{' '}
              <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                console.anthropic.com
              </a>{' '}
              获取 API Key。Key 加密存储于本地 SQLite，不会上传到任何第三方服务。
            </p>
          </div>

          {/* Custom prompt */}
          <div>
            <label className="block font-sans text-xs font-semibold text-ink uppercase tracking-wider mb-1">
              自定义提示词 <span className="text-ink-muted font-normal normal-case tracking-normal">（留空使用默认）</span>
            </label>
            <p className="font-sans text-xs text-ink-muted mb-2">
              可用变量：<code className="bg-paper2 px-1 rounded">{'{{title}}'}</code> 文章标题 &nbsp;
              <code className="bg-paper2 px-1 rounded">{'{{content}}'}</code> 正文内容
            </p>
            <textarea
              value={form.ai_summary_prompt}
              onChange={e => set('ai_summary_prompt', e.target.value)}
              rows={4}
              placeholder="留空则使用内置默认 prompt，输出三点速读 + 编辑观点 + 关键词"
              className="w-full border border-border rounded-lg px-3.5 py-2.5 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-accent outline-none resize-none"
            />
          </div>

          {/* Model info */}
          <div className="bg-paper2 border border-border rounded-lg p-3.5 text-xs font-sans text-ink-muted space-y-1">
            <p className="font-semibold text-ink-secondary text-xs mb-1.5">默认使用模型</p>
            <div className="flex items-center justify-between">
              <span>AI 速读生成</span>
              <code className="bg-paper2 px-1.5 py-0.5 rounded text-ink">claude-haiku-4-5</code>
            </div>
            <div className="flex items-center justify-between">
              <span>成本估算（每次）</span>
              <span>约 $0.0002 — $0.001</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section: Site info */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border bg-admin-bg">
          <p className="font-sans text-sm font-semibold text-ink">站点基本信息</p>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block font-sans text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">网站名称</label>
            <input
              type="text"
              value={form.site_name}
              onChange={e => set('site_name', e.target.value)}
              className="w-full border border-border rounded-lg px-3.5 py-2.5 font-sans text-sm text-ink focus:border-accent outline-none"
            />
          </div>
          <div>
            <label className="block font-sans text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">网站描述</label>
            <textarea
              value={form.site_description}
              onChange={e => set('site_description', e.target.value)}
              rows={2}
              className="w-full border border-border rounded-lg px-3.5 py-2.5 font-sans text-sm text-ink focus:border-accent outline-none resize-none"
            />
            <p className="font-sans text-xs text-ink-muted mt-1">用于 SEO meta description 和页脚</p>
          </div>
        </div>
      </div>

      {/* Section: Homepage layout */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border bg-admin-bg">
          <p className="font-sans text-sm font-semibold text-ink">首页布局设置</p>
          <p className="font-sans text-xs text-ink-muted mt-0.5">控制首页各区块显示的文章数量，设为 0 可隐藏该区块</p>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
            {([
              ['home_hero_count',     '头条大图',     '1–3，建议 1',  1, 3],
              ['home_sidebar_count',  '侧边快讯列表', '0–10，建议 5', 0, 10],
              ['home_featured_count', '重点报道双列', '0–6，建议 2',  0, 6],
              ['home_grid_count',     '卡片网格区',   '0–18，建议 9', 0, 18],
              ['home_list_count',     '深度阅读列表', '0–20，建议 6', 0, 20],
            ] as const).map(([key, label, hint, min, max]) => (
              <div key={key}>
                <label className="block font-sans text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                  {label}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={min} max={max}
                    value={form[key as keyof SettingsForm]}
                    onChange={e => set(key as keyof SettingsForm, String(Math.max(min, Math.min(max, Number(e.target.value) || 0))))}
                    className="w-20 border border-border rounded-lg px-3 py-2 font-sans text-sm text-ink focus:border-accent outline-none text-center"
                  />
                  <span className="font-sans text-xs text-ink-muted">{hint}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 bg-stone-50 dark:bg-white/5 border border-border rounded-lg p-3.5 text-xs font-sans text-ink-muted">
            <span className="font-semibold text-ink-secondary">排列顺序：</span>
            头条大图 → 侧边快讯 → 重点报道 → 卡片网格 → 深度阅读列表，文章按最新发布时间依次填充各区块，不重复。
          </div>
        </div>
      </div>

      {/* Section: Social media */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border bg-admin-bg">
          <p className="font-sans text-sm font-semibold text-ink">社交媒体 API 配置</p>
          <p className="font-sans text-xs text-ink-muted mt-0.5">用于队列自动发布到 X、Telegram、Facebook</p>
        </div>
        <div className="p-5 space-y-5">

          {/* Twitter / X */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-4 h-4 rounded bg-black flex items-center justify-center">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </div>
              <span className="font-sans text-xs font-semibold text-ink">X (Twitter) — OAuth 1.0a User Context</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {([['twitter_api_key','API Key'],['twitter_api_secret','API Secret'],['twitter_access_token','Access Token'],['twitter_access_secret','Access Token Secret']] as const).map(([key,label])=>(
                <div key={key}>
                  <label className="font-sans text-xs text-ink-muted mb-1 block">{label}</label>
                  <input type="password" value={(form as Record<string,string>)[key]}
                    onChange={e => set(key as keyof SettingsForm, e.target.value)}
                    placeholder="••••••••"
                    className="w-full border border-border rounded px-2.5 py-2 font-mono text-xs text-ink focus:border-accent outline-none"/>
                </div>
              ))}
            </div>
            <p className="font-sans text-xs text-ink-muted mt-2">
              前往 <a href="https://developer.twitter.com/en/portal/dashboard" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">developer.twitter.com</a> 创建 App，需开通 Write 权限
            </p>
          </div>

          <div className="border-t border-border" />

          {/* Telegram */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-4 h-4 rounded flex items-center justify-center" style={{background:'#229ED9'}}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="white"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.167 14.02l-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.981.539z"/></svg>
              </div>
              <span className="font-sans text-xs font-semibold text-ink">Telegram Bot API 7.x</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-sans text-xs text-ink-muted mb-1 block">Bot Token</label>
                <input type="password" value={form.telegram_bot_token}
                  onChange={e => set('telegram_bot_token', e.target.value)}
                  placeholder="1234567890:AAH…"
                  className="w-full border border-border rounded px-2.5 py-2 font-mono text-xs text-ink focus:border-accent outline-none"/>
              </div>
              <div>
                <label className="font-sans text-xs text-ink-muted mb-1 block">Channel / Chat ID</label>
                <input type="text" value={form.telegram_chat_id}
                  onChange={e => set('telegram_chat_id', e.target.value)}
                  placeholder="@yourchannel 或 -100xxxxxxx"
                  className="w-full border border-border rounded px-2.5 py-2 font-mono text-xs text-ink focus:border-accent outline-none"/>
              </div>
            </div>
            <p className="font-sans text-xs text-ink-muted mt-2">
              通过 @BotFather 创建 Bot，将 Bot 添加为频道管理员，Chat ID 填频道用户名（@xxx）或数字 ID
            </p>
          </div>

          <div className="border-t border-border" />

          {/* Facebook */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-4 h-4 rounded flex items-center justify-center" style={{background:'#1877F2'}}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="white"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </div>
              <span className="font-sans text-xs font-semibold text-ink">Facebook Graph API v21.0</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-sans text-xs text-ink-muted mb-1 block">Page ID</label>
                <input type="text" value={form.facebook_page_id}
                  onChange={e => set('facebook_page_id', e.target.value)}
                  placeholder="123456789"
                  className="w-full border border-border rounded px-2.5 py-2 font-mono text-xs text-ink focus:border-accent outline-none"/>
              </div>
              <div>
                <label className="font-sans text-xs text-ink-muted mb-1 block">Page Access Token</label>
                <input type="password" value={form.facebook_page_token}
                  onChange={e => set('facebook_page_token', e.target.value)}
                  placeholder="EAAxxxxxxx…"
                  className="w-full border border-border rounded px-2.5 py-2 font-mono text-xs text-ink focus:border-accent outline-none"/>
              </div>
            </div>
            <p className="font-sans text-xs text-ink-muted mt-2">
              前往 <a href="https://developers.facebook.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">developers.facebook.com</a> → Graph API Explorer 获取 Page Access Token，需 <code className="bg-paper2 px-1 rounded">pages_manage_posts</code> 权限
            </p>
          </div>
        </div>
      </div>

      {/* Section: Social status */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border bg-admin-bg flex items-center justify-between">
          <p className="font-sans text-sm font-semibold text-ink">社交平台连接状态</p>
          <button onClick={checkSocialStatus} disabled={checkingStatus}
            className="font-sans text-xs px-3 py-1.5 border border-border rounded hover:border-accent hover:text-accent transition-colors disabled:opacity-50">
            {checkingStatus ? '检测中…' : '立即检测'}
          </button>
        </div>
        <div className="p-5 space-y-3">
          {(['twitter', 'telegram', 'facebook'] as const).map((platform) => {
            const status = socialStatus[platform];
            const labels: Record<string, string> = { twitter: 'X (Twitter)', telegram: 'Telegram', facebook: 'Facebook' };
            return (
              <div key={platform} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="font-sans text-sm text-ink">{labels[platform]}</span>
                {!status ? (
                  <span className="font-sans text-xs text-ink-muted">未检测</span>
                ) : status.ok ? (
                  <span className="font-sans text-xs text-green-600 flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    连接正常
                  </span>
                ) : (
                  <span className="font-sans text-xs text-red-500 flex items-center gap-1 max-w-[240px] text-right">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    {status.error || '连接失败'}
                  </span>
                )}
              </div>
            );
          })}
          <p className="font-sans text-xs text-ink-muted">点击「立即检测」验证 API 凭证是否有效</p>
        </div>
      </div>

      {/* Section: Backup */}
      <div className="bg-paper border border-border rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border bg-admin-bg">
          <p className="font-sans text-sm font-semibold text-ink">数据备份</p>
          <p className="font-sans text-xs text-ink-muted mt-0.5">导出所有文章、分类、标签、媒体记录（不含 API Key）</p>
        </div>
        <div className="p-5 flex items-center gap-4">
          <a href="/api/backup" download
            className="inline-flex items-center gap-2 font-sans text-sm px-4 py-2.5 bg-ink text-white rounded hover:bg-ink/80 transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            下载 JSON 备份
          </a>
          <p className="font-sans text-xs text-ink-muted">备份文件包含所有内容数据，可用于迁移或恢复</p>
        </div>
      </div>

      {/* Save button */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 bg-accent text-white font-sans text-sm font-medium rounded-lg hover:bg-accent-dark transition-colors disabled:opacity-50"
        >
          {saving ? '保存中…' : saved ? '✓ 已保存' : '保存设置'}
        </button>
        {saved && (
          <span className="font-sans text-sm text-green-600">设置已更新</span>
        )}
      </div>
    </div>
  );
}
