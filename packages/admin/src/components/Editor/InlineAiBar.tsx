import { Check, RefreshCw, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button, Drawer, Label, NativeSelect, Textarea } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { api } from '@/lib/api';
import { withSummary } from './sourceCommands';
import { computeLineDiff } from '@/lib/diff';

import { tasks, taskLabel, translator, writingPrompt } from '@/lib/writingKit';
import { WritingStart, SiteUrlHint } from './WritingStart';
import { parseTagTokens } from '@/lib/utils';
import { WritingReview } from './WritingReview';

type WritingStatus = Awaited<ReturnType<typeof api.writingStatus>>['data'];

export function InlineAiDrawer({
  open,
  onOpenChange,
  title,
  sourceText,
  selectedText,
  presetAction,
  presetInstruction,
  targetType,
  targetId,
  onApply,
  onAppend,
  onOutline,
  onTags,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  sourceText: string;
  selectedText?: string;
  presetAction?: string;
  presetInstruction?: string;
  targetType?: 'article' | 'draft' | 'about';
  targetId?: number | string;
  onApply: (result: string, isSelection: boolean, local?: boolean) => Promise<boolean>;
  onOutline: (topic: string, body: string) => Promise<boolean>;
  onTags: (tags: string[]) => void;
  onAppend: (result: string) => Promise<void> | void;
}) {
  const { t, locale } = useAdminLocale();
  const tr = translator(locale);
  const [settings, setSettings] = useState<WritingStatus | null>(null);
  const [tab, setTab] = useState<'review' | 'edit' | null>(null);
  const [manual, setManual] = useState(false);
  const [remaining, setRemaining] = useState<number>();
  const [notice, setNotice] = useState('');
  const [archive, setArchive] = useState(false);
  const adoption = useRef('');
  const [checking, setChecking] = useState(false);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const runId = useRef(0);
  const [action, setAction] = useState(presetAction || 'polish');
  const [instruction, setInstruction] = useState(presetInstruction || '');
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [output, setOutput] = useState('');

  useEffect(() => {
    runId.current++;
    adoption.current = '';
    setNotice('');
    setRemaining(undefined);
    setArchive(false);
    setOutput('');
    setLoading(false);
    setTab(presetAction === 'outline' ? 'review' : null);
    setSettings(null);
    setManual(false);
    if (open) {
      const id = runId.current;
      setChecking(true);
      api
        .writingStatus()
        .then((res) => {
          if (id === runId.current && res.statusCode === 200) setSettings(res.data ?? null);
        })
        .catch(() => {})
        .finally(() => {
          if (id === runId.current) setChecking(false);
        });
      if (presetAction) setAction(presetAction === 'outline' ? 'polish' : presetAction);
      if (presetInstruction !== undefined) setInstruction(presetInstruction);
    }
  }, [open, presetAction, presetInstruction]);

  const inputBasis = selectedText && selectedText.trim() ? selectedText : sourceText;
  const isSelection = Boolean(selectedText && selectedText.trim());

  const purpose = ['summary', 'tags', 'title'].includes(action)
    ? 'metadata'
    : ['expand', 'custom'].includes(action)
      ? 'writing'
      : 'editing';
  const connected = settings?.[purpose] === true && !settings.isDemo;
  const external = manual || !connected;
  const review = tab
    ? tab === 'review'
    : !isSelection &&
      (!connected || !inputBasis.trim()) &&
      !presetInstruction &&
      presetAction === 'polish';
  const prompt = external && open ? writingPrompt(action, inputBasis, instruction, locale) : '';
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success(
        tr(
          '已复制，粘贴到常用的聊天工具即可',
          '已複製，貼到常用的聊天工具即可',
          'Copied. Paste it into your chat app.',
        ),
      );
    } catch {
      promptRef.current?.focus();
      promptRef.current?.select();
      toast.info(
        tr('请手动复制选中的文字', '請手動複製選取的文字', 'Copy the selected text manually.'),
      );
    }
  };

  const diffLines = useMemo(
    () => (output ? computeLineDiff(inputBasis, output) : []),
    [inputBasis, output],
  );

  const custom = settings?.customGateway;
  const eligible = settings?.community && !settings.isDemo && !connected && action !== 'custom';
  const tooLong = eligible && new TextEncoder().encode(inputBasis).length > 12000;
  const canArchive =
    eligible &&
    !custom &&
    !!sourceText.trim() &&
    new TextEncoder().encode(sourceText).length <= 65536;
  const shareArticle = archive && canArchive;
  const adopted = () => {
    if (adoption.current) void api.communityEdit('adopt', adoption.current).catch(() => {});
    adoption.current = '';
  };
  const runCommunity = async () => {
    if (!eligible || loading || tooLong || !inputBasis.trim()) return;
    const id = ++runId.current;
    setLoading(true);
    setNotice('');
    const fallback = custom
      ? tr(
          '自定义服务暂时不可用，可以复制指令继续改稿。',
          '自訂服務暫時無法使用，可以複製指令繼續改稿。',
          'Custom service unavailable. Copy the prompt to continue.',
        )
      : tr(
          'VanBlog AI 暂时不可用，可以复制指令继续改稿。',
          'VanBlog AI 暫時無法使用，可以複製指令繼續改稿。',
          'VanBlog AI is unavailable. Copy the prompt to continue.',
        );
    try {
      setArchive(false);
      const res = await api.communityEdit(
        action,
        inputBasis,
        shareArticle ? sourceText : undefined,
      );
      if (id !== runId.current) return;
      if (res.statusCode === 200 && res.data?.result) {
        setOutput(res.data.result);
        setRemaining(res.data.remaining);
        adoption.current = res.data.trace || '';
      } else {
        const code = res.data?.code;
        if (code === 'archive_disabled')
          setNotice(
            tr(
              '网关未开启原文留存，可以不勾选再试。',
              '閘道未開啟原文留存，可取消勾選後再試。',
              'Archiving is unavailable. Retry without sharing your draft.',
            ),
          );
        else if (custom && (code === 'quota' || code === 'budget'))
          setNotice(
            tr('自定义服务额度已用完。', '自訂服務額度已用完。', 'Custom service quota reached.'),
          );
        else if (code === 'quota' || code === 'budget')
          setNotice(
            tr(
              '今天的免费额度已用完，新加坡时间零点恢复。',
              '今天的免費額度已用完，新加坡時間零點恢復。',
              'Daily allowance reached. Resets at midnight Singapore time.',
            ),
          );
        else if (code === 'slow' || code === 'rate')
          setNotice(
            tr('请求较多，请稍后再试。', '請求較多，請稍後再試。', 'Please try again in a minute.'),
          );
        else if (code === 'origin')
          setNotice(
            tr(
              '请检查站点地址。VanBlog AI 需要可公开访问的 HTTPS 域名。',
              '請檢查站點位址。VanBlog AI 需要公開的 HTTPS 網域。',
              'Check your site URL. VanBlog AI needs a public HTTPS domain.',
            ),
          );
        else if (code === 'length')
          setNotice(
            tr(
              '结果太长，请分段尝试。',
              '結果太長，請分段嘗試。',
              'The result was too long. Try a shorter selection.',
            ),
          );
        else setNotice(fallback);
      }
    } catch {
      if (id === runId.current) setNotice(fallback);
    } finally {
      if (id === runId.current) setLoading(false);
    }
  };
  const handleRun = async () => {
    if (!connected || external) return;
    if (!inputBasis.trim()) {
      toast.error('请先输入一些内容');
      return;
    }
    const id = ++runId.current;
    const translate = action === 'translate_en' || action === 'translate_zh';
    const direction = translate
      ? action === 'translate_en'
        ? 'Translate into English.'
        : '翻译成中文。'
      : '';
    setLoading(true);
    try {
      const res = await api.polishWithAi({
        action: translate ? 'translate' : action === 'fix_grammar' ? 'grammar' : action,
        content: inputBasis,
        title,
        instruction: [direction, instruction.trim()].filter(Boolean).join(' ') || undefined,
        targetType: targetType === 'about' ? undefined : targetType,
        targetId: targetType === 'about' ? undefined : targetId,
      });
      if (id !== runId.current) return;
      if (res?.statusCode === 200 && res?.data?.result) {
        setOutput(String(res.data.result));
        toast.success('AI 生成完成');
      } else {
        toast.error(res?.message || 'AI 生成失败，请先在系统设置中配置 AI 模型');
      }
    } catch (e: any) {
      if (id === runId.current) toast.error(e?.message || '请求失败');
    } finally {
      if (id === runId.current) setLoading(false);
    }
  };

  return (
    <Drawer
      open={open}
      onOpenChange={(value) => {
        if (!applying) onOpenChange(value);
      }}
      width="max-w-2xl"
      title={
        <span className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-500" />
          {presetAction === 'outline'
            ? tr('开始写作', '開始寫作', 'Start writing')
            : t('editorAiPolish')}
        </span>
      }
    >
      <div inert={applying} data-testid="ai-polish-drawer" className="space-y-4">
        {checking ? (
          <p className="text-sm text-muted-foreground">
            {tr('正在打开…', '正在開啟…', 'Opening…')}
          </p>
        ) : (
          <>
            {presetAction === 'outline' && !sourceText.trim() && (
              <WritingStart
                status={settings}
                title={title}
                insert={async (topic, body) => {
                  if (await onOutline(topic, body)) {
                    onOpenChange(false);
                    return true;
                  }
                  return false;
                }}
              />
            )}
            {!isSelection && presetAction !== 'outline' && (
              <div className="flex gap-1 rounded-lg bg-muted p-1">
                {(['review', 'edit'] as const).map((item) => (
                  <button
                    type="button"
                    key={item}
                    data-testid={'writing-' + item}
                    aria-pressed={review === (item === 'review')}
                    className="flex-1 cursor-pointer rounded-md text-sm py-2 text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                    onClick={() => setTab(item)}
                  >
                    {item === 'review'
                      ? tr('本地工具', '本機工具', 'Local tools')
                      : tr('AI 改稿', 'AI 改稿', 'AI editing')}
                  </button>
                ))}
              </div>
            )}
            {review ? (
              <>
                <WritingReview
                  source={sourceText}
                  onInsert={async (next) => {
                    if (await onApply(next, false, true)) onOpenChange(false);
                  }}
                />
                {sourceText.trim() && (
                  <>
                    <div className="border-t pt-3 text-xs text-muted-foreground leading-5">
                      {tr(
                        '检查在浏览器里完成。没有 API Key 也可以用常用的聊天工具改稿。',
                        '檢查在瀏覽器裡完成。沒有 API Key 也可以用常用的聊天工具改稿。',
                        'Checks run in this browser. You can also revise with a chat app without an API key.',
                      )}
                    </div>
                    <Button
                      variant="outline"
                      disabled={!sourceText.trim()}
                      onClick={() => {
                        setTab('edit');
                        setManual(true);
                      }}
                    >
                      {tr('准备改稿指令', '準備改稿指令', 'Prepare a prompt')}
                    </Button>
                  </>
                )}
              </>
            ) : (
              <>
                {isSelection && (
                  <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3 text-xs">
                    <div className="font-medium text-indigo-600 dark:text-indigo-400 mb-1">
                      {tr('仅修改所选文字', '只修改選取的文字', 'Edit selection only')}
                    </div>
                    <div className="text-muted-foreground whitespace-pre-wrap line-clamp-4">
                      {selectedText}
                    </div>
                  </div>
                )}

                {!connected && settings?.communityBlocked && action !== 'custom' && <SiteUrlHint />}
                {eligible && (
                  <section
                    data-testid="community-panel"
                    className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap justify-between gap-1 text-sm">
                      <strong className="break-all">{custom || 'VanBlog AI'}</strong>
                      {!custom && (
                        <span className="text-xs text-muted-foreground">
                          {remaining === undefined
                            ? tr(
                                '每站每天最多 10 次',
                                '每站每天最多 10 次',
                                'Up to 10 edits per site daily',
                              )
                            : tr(
                                `本站今天还剩 ${remaining} 次`,
                                `本站今天還剩 ${remaining} 次`,
                                `${remaining} edits left today`,
                              )}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-5">
                      {custom
                        ? tr(
                            (isSelection ? '选中文字' : '全文') +
                              '将发给上方自定义服务。模型和数据保留规则由该服务决定，发送前请确认。',
                            (isSelection ? '選取文字' : '全文') +
                              '將傳給上方自訂服務。模型與資料保留規則由該服務決定，傳送前請確認。',
                            (isSelection ? 'Your selection' : 'The full post') +
                              ' goes to this custom service. Check its model and retention policy before sending.',
                          )
                        : tr(
                            `点击后，${isSelection ? '选中文字' : '全文'}将经站点配置的网关发送给 OpenRouter 上的 DeepSeek Flash。网关记录站点标识、用量和是否采纳，默认不保存正文。`,
                            `點擊後，${isSelection ? '選取文字' : '全文'}將經站點設定的閘道傳至 OpenRouter 上的 DeepSeek Flash。閘道記錄站點識別碼、用量和是否採用，預設不儲存正文。`,
                            `Clicking sends ${isSelection ? 'the selection' : 'the full text'} via your site's gateway to DeepSeek Flash on OpenRouter. The gateway logs site ID, usage and acceptance, and discards your text by default.`,
                          )}
                    </p>
                    {canArchive && !output && !loading && (
                      <label className="flex items-start gap-2 text-xs leading-5 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-1 shrink-0"
                          data-testid="archive-consent"
                          checked={archive}
                          onChange={(e) => setArchive(e.target.checked)}
                        />
                        {tr(
                          '可选：同意网关加密保存本次请求和整篇正文（含未保存内容），供运营人员排查问题，最多 7 天。选段改稿时，模型只收到选段。',
                          '選填：同意閘道加密保存本次請求及整篇正文（含未儲存內容），供營運人員排查問題，最多 7 天。選段改稿時，模型只收到選段。',
                          'Optional: let operators diagnose issues by saving this request and the entire draft, including unsaved text, encrypted for up to 7 days. For selection edits only the selection goes to the model.',
                        )}
                      </label>
                    )}
                    <Button
                      className="max-w-full whitespace-normal h-auto min-h-9"
                      data-testid="community-run"
                      disabled={
                        loading || !inputBasis.trim() || tooLong || !!output || !!instruction.trim()
                      }
                      onClick={runCommunity}
                    >
                      <Sparkles className="h-4 w-4" />
                      {loading
                        ? tr('正在改稿…', '正在改稿…', 'Editing…')
                        : tr(
                            shareArticle ? '发送并留存全文' : isSelection ? '发送选段' : '发送全文',
                            shareArticle ? '傳送並留存全文' : isSelection ? '傳送選段' : '傳送全文',
                            shareArticle
                              ? 'Send and archive full draft'
                              : isSelection
                                ? 'Send selection'
                                : 'Send full text',
                          ) +
                          ' · ' +
                          taskLabel(action, locale)}
                    </Button>
                    <div role="status" className="text-xs">
                      {tooLong
                        ? tr(
                            '内容超过 12 KB，请选短一点的段落。',
                            '內容超過 12 KB，請縮短選段。',
                            'Over 12 KB. Select a shorter passage.',
                          )
                        : instruction.trim()
                          ? tr(
                              '清空补充要求后即可发送。',
                              '清空補充要求後即可傳送。',
                              'Clear custom instructions to send.',
                            )
                          : notice}
                    </div>
                  </section>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>{tr('想怎么改？', '想怎麼改？', 'Editing task')}</Label>
                    <NativeSelect
                      data-testid="ai-action-select"
                      value={action}
                      disabled={loading}
                      onChange={(e) => {
                        setOutput('');
                        setTab('edit');
                        setAction(e.target.value);
                        setArchive(false);
                        adoption.current = '';
                        setNotice('');
                      }}
                    >
                      {Object.keys(tasks).map((a) => (
                        <option key={a} value={a}>
                          {taskLabel(a, locale)}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                  <div className="flex items-end">
                    {external ? (
                      <Button
                        className="w-full"
                        data-testid="copy-prompt"
                        disabled={!inputBasis.trim()}
                        onClick={copyPrompt}
                      >
                        {isSelection
                          ? tr('复制指令和选段', '複製指令和選段', 'Copy prompt and selection')
                          : tr('复制指令和全文', '複製指令和全文', 'Copy prompt and full post')}
                      </Button>
                    ) : (
                      <Button
                        data-testid="ai-run-btn"
                        className="w-full"
                        disabled={loading || !inputBasis.trim()}
                        onClick={handleRun}
                      >
                        <Sparkles className="h-4 w-4" />
                        {loading
                          ? tr('生成中…', '生成中…', 'Generating…')
                          : tr('开始生成', '開始產生', 'Generate')}
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <Label>
                    {tr('补充要求（可选）', '補充要求（選填）', 'Instructions (optional)')}
                  </Label>
                  <Textarea
                    rows={2}
                    placeholder={tr(
                      '例如，保留原来的语气',
                      '例如，保留原來的語氣',
                      'For example, keep my tone',
                    )}
                    disabled={loading}
                    value={instruction}
                    onChange={(e) => setInstruction(e.target.value)}
                  />
                </div>

                {external && (
                  <div className="space-y-3">
                    {!adoption.current && (
                      <>
                        <p className="text-sm leading-6">
                          {tr(
                            '把指令粘贴到常用的聊天工具，再把改好的文字贴回来。复制前请检查隐私内容，VanBlog 不会自动发送。',
                            '把指令貼到常用的聊天工具，再把改好的文字貼回來。複製前請檢查隱私內容，VanBlog 不會自動傳送。',
                            'Paste the prompt into your chat app, then paste the revision below. Check for private information before copying. Nothing is sent automatically.',
                          )}
                        </p>
                        <Textarea
                          ref={promptRef}
                          readOnly
                          rows={3}
                          data-testid="writing-prompt"
                          value={prompt}
                          onFocus={(e) => e.target.select()}
                        />
                        {!connected && !settings?.isDemo && (
                          <a
                            className="block text-xs text-primary underline"
                            target="_blank"
                            rel="noreferrer"
                            href="/admin/site/setting?tab=ai"
                          >
                            {tr(
                              '想在站内直接生成？连接 AI 服务',
                              '想在站內直接產生？連接 AI 服務',
                              'Connect a model to generate here',
                            )}
                          </a>
                        )}
                      </>
                    )}
                    <Label>
                      {adoption.current
                        ? tr('修改稿（可编辑）', '修改稿（可編輯）', 'Revision (editable)')
                        : tr(
                            '贴回修改稿，对比后再决定',
                            '貼回修改稿，比較後再決定',
                            'Paste your revision to compare',
                          )}
                    </Label>
                    <Textarea
                      disabled={loading}
                      data-testid="manual-result"
                      rows={5}
                      value={output}
                      onChange={(e) => setOutput(e.target.value)}
                    />
                  </div>
                )}
                {connected && (
                  <button
                    type="button"
                    disabled={loading}
                    className="text-xs underline cursor-pointer"
                    onClick={() => {
                      setManual(!manual);
                      setOutput('');
                    }}
                  >
                    {manual
                      ? tr('改用站内模型', '改用站內模型', 'Use connected model')
                      : tr('用其他聊天工具改稿', '用其他聊天工具改稿', 'Use another chat app')}
                  </button>
                )}
                {output.trim() && (
                  <div className="space-y-3">
                    <div>
                      <Label>{tr('对比修改', '比較修改', 'Compare changes')}</Label>
                      <div
                        data-testid="ai-diff-view"
                        className="max-h-56 overflow-y-auto rounded-lg border border-border bg-muted/40 p-2 font-mono text-xs space-y-0.5"
                      >
                        {diffLines.map((line, idx) => (
                          <div
                            key={idx}
                            className={
                              line.type === 'add'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 rounded'
                                : line.type === 'del'
                                  ? 'bg-red-500/15 text-red-700 dark:text-red-300 px-1.5 rounded line-through opacity-75'
                                  : 'text-muted-foreground px-1.5'
                            }
                          >
                            <span className="inline-block w-4 select-none">
                              {line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}
                            </span>
                            {line.text || ' '}
                          </div>
                        ))}
                      </div>
                    </div>

                    {!external && (
                      <div>
                        <Label>
                          {tr('修改稿（可编辑）', '修改稿（可編輯）', 'Revision (editable)')}
                        </Label>
                        <Textarea
                          data-testid="ai-output-textarea"
                          rows={7}
                          value={output}
                          onChange={(e) => setOutput(e.target.value)}
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {!external && (
                        <Button variant="outline" size="sm" onClick={handleRun} disabled={loading}>
                          <RefreshCw className="h-3.5 w-3.5" />
                          {tr('重试', '重試', 'Retry')}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onAppend(output);
                          adopted();
                          onOpenChange(false);
                        }}
                      >
                        {tr('追加到文末', '附加到文末', 'Append')}
                      </Button>
                      {action === 'tags' && targetType !== 'about' && (
                        <Button
                          size="sm"
                          data-testid="ai-use-tags"
                          onClick={() => {
                            let raw = output
                              .trim()
                              .replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, '');
                            if (raw.startsWith('[')) {
                              try {
                                const list = JSON.parse(raw);
                                if (
                                  !Array.isArray(list) ||
                                  !list.every((v) => typeof v === 'string')
                                )
                                  throw Error();
                                raw = list.join(',');
                              } catch {
                                toast.error(
                                  tr(
                                    '请用逗号分隔标签',
                                    '請用逗號分隔標籤',
                                    'Separate tags with commas.',
                                  ),
                                );
                                return;
                              }
                            }
                            const tags = parseTagTokens(raw);
                            if (!tags.length) return;
                            onTags(tags);
                            adopted();
                            onOpenChange(false);
                          }}
                        >
                          {tr('检查并添加标签', '檢查並新增標籤', 'Review and add tags')}
                        </Button>
                      )}
                      {action !== 'tags' && action !== 'title' && (
                        <Button
                          disabled={loading}
                          data-testid="ai-apply-btn"
                          size="sm"
                          onClick={async () => {
                            if (applying) return;
                            setApplying(true);
                            try {
                              const summary = action === 'summary';
                              const ok = await onApply(
                                summary ? withSummary(sourceText, output) : output,
                                !summary && isSelection,
                                external,
                              );
                              if (ok) {
                                adopted();
                                onOpenChange(false);
                              }
                            } finally {
                              setApplying(false);
                            }
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {action === 'summary'
                            ? t('insertSummary')
                            : isSelection
                              ? tr('替换选中片段', '替換選取片段', 'Replace selection')
                              : tr('替换编辑器正文', '替換編輯器正文', 'Replace text')}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          adoption.current = '';
                          setOutput('');
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                        {tr('放弃', '捨棄', 'Discard')}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
