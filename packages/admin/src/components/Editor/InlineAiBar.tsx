import { Check, RefreshCw, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button, Drawer, Label, NativeSelect, Textarea } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { api } from '@/lib/api';
import { withSummary } from './sourceCommands';
import { computeLineDiff } from '@/lib/diff';

const AI_ACTIONS = [
  { value: 'polish', label: '全文润色与表达优化' },
  { value: 'fix_grammar', label: '语法与错别字纠错' },
  { value: 'expand', label: '扩写与补充技术细节' },
  { value: 'concise', label: '精简压缩冗余内容' },
  { value: 'summary', label: '生成导语摘要 (TL;DR)' },
  { value: 'tags', label: '推荐语义标签' },
  { value: 'title', label: '生成高点击率标题建议' },
  { value: 'translate_en', label: '翻译为地道英文' },
  { value: 'translate_zh', label: '翻译为流畅中文' },
  { value: 'custom', label: '自定义指令' },
];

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
  onApply: (result: string, isSelection: boolean) => Promise<void> | void;
  onAppend: (result: string) => Promise<void> | void;
}) {
  const { t } = useAdminLocale();
  const runId = useRef(0);
  const [action, setAction] = useState(presetAction || 'polish');
  const [instruction, setInstruction] = useState(presetInstruction || '');
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [output, setOutput] = useState('');

  useEffect(() => {
    runId.current++;
    setOutput('');
    setLoading(false);
    if (open) {
      if (presetAction) setAction(presetAction);
      if (presetInstruction !== undefined) setInstruction(presetInstruction);
    }
  }, [open, presetAction, presetInstruction]);

  const inputBasis = selectedText && selectedText.trim() ? selectedText : sourceText;
  const isSelection = Boolean(selectedText && selectedText.trim());

  const diffLines = useMemo(() => (output ? computeLineDiff(inputBasis, output) : []), [inputBasis, output]);

  const handleRun = async () => {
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
          AI Agent 文章润色 {isSelection ? '（划词片段）' : '（全文）'}
        </span>
      }
    >
      <div inert={applying} data-testid="ai-polish-drawer" className="space-y-4">
        {isSelection && (
          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3 text-xs">
            <div className="font-medium text-indigo-600 dark:text-indigo-400 mb-1">
              当前选中片段（将仅替换选中部分）：
            </div>
            <div className="text-muted-foreground whitespace-pre-wrap line-clamp-4">{selectedText}</div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>AI 动作</Label>
            <NativeSelect
              data-testid="ai-action-select"
              value={action}
              disabled={loading}
              onChange={(e) => {
                setOutput('');
                setAction(e.target.value);
              }}
            >
              {AI_ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex items-end">
            <Button data-testid="ai-run-btn" className="w-full" disabled={loading} onClick={handleRun}>
              <Sparkles className="h-4 w-4" />
              {loading ? '生成中...' : '开始生成'}
            </Button>
          </div>
        </div>

        <div>
          <Label>补充指令（可选）</Label>
          <Textarea
            rows={2}
            placeholder="例如：语气更克制干练、保留所有代码块、补充结论列表…"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
          />
        </div>

        {output && (
          <div className="space-y-3">
            <div>
              <Label>Inline Diff 对比预览</Label>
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

            <div>
              <Label>生成结果（可微调后再应用）</Label>
              <Textarea
                data-testid="ai-output-textarea"
                rows={7}
                value={output}
                onChange={(e) => setOutput(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={handleRun} disabled={loading}>
                <RefreshCw className="h-3.5 w-3.5" />
                重试
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onAppend(output);
                  onOpenChange(false);
                }}
              >
                追加到文末
              </Button>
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
                      await onApply(
                        summary ? withSummary(sourceText, output) : output,
                        !summary && isSelection,
                      );
                      onOpenChange(false);
                    } finally {
                      setApplying(false);
                    }
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                  {action === 'summary'
                    ? t('insertSummary')
                    : isSelection
                      ? '替换选中片段'
                      : '替换编辑器正文'}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => setOutput('')}>
                <X className="h-3.5 w-3.5" />
                放弃
              </Button>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
