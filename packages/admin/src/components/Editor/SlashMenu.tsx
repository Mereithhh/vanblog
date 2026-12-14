import {
  CheckSquare,
  Code2,
  GitBranch,
  Heading2,
  Heading3,
  HelpCircle,
  Lightbulb,
  Minus,
  Sigma,
  Sparkles,
  Table2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export interface SlashCommandItem {
  id: string;
  group: 'block' | 'ai';
  label: string;
  desc: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  snippet?: string;
  aiAction?: string;
  aiInstruction?: string;
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'ai-continue',
    group: 'ai',
    label: '/ai 续写段落',
    desc: 'AI 根据上下文续写下一段内容',
    keywords: 'ai continue 续写 写作',
    icon: Sparkles,
    aiAction: 'expand',
    aiInstruction: '请保持当前文风，自然续写接下来的核心段落。',
  },
  {
    id: 'ai-summary',
    group: 'ai',
    label: '/ai 生成摘要 (TL;DR)',
    desc: '把文章要点写成一段简短的导语',
    keywords: 'ai summary tldr 摘要',
    icon: Sparkles,
    aiAction: 'summary',
  },
  {
    id: 'ai-table',
    group: 'ai',
    label: '/ai 整理对比表格',
    desc: '将要点整理成清晰的 Markdown 对比表',
    keywords: 'ai table 表格 对比',
    icon: Sparkles,
    aiAction: 'custom',
    aiInstruction: '请将本文核心对比要点整理为一个结构清晰的 Markdown 表格。',
  },
  {
    id: 'ai-faq',
    group: 'ai',
    label: '/ai 生成 FAQ 区块',
    desc: '自动生成 ## FAQ + ### 问答以触发 FAQPage JSON-LD',
    keywords: 'ai faq 常见问题 geo',
    icon: Sparkles,
    aiAction: 'custom',
    aiInstruction: '请基于本文内容生成一段 ## FAQ 小节，包含 3 个 ### 常见问答（每题 2-3 句简明解答）。',
  },
  {
    id: 'h2',
    group: 'block',
    label: '二级标题 (H2)',
    desc: '插入章节标题',
    keywords: 'h2 heading 标题',
    icon: Heading2,
    snippet: '## 新章节标题\n\n',
  },
  {
    id: 'h3',
    group: 'block',
    label: '三级标题 (H3)',
    desc: '插入子小节标题',
    keywords: 'h3 heading 子标题',
    icon: Heading3,
    snippet: '### 小节标题\n\n',
  },
  {
    id: 'code',
    group: 'block',
    label: '代码块',
    desc: '带语言高亮与行号的围栏代码',
    keywords: 'code block 代码',
    icon: Code2,
    snippet: '```ts\nconst hello = "VanBlog";\n```\n\n',
  },
  {
    id: 'table',
    group: 'block',
    label: 'Markdown 表格',
    desc: '插入 3 列 GFM 表格',
    keywords: 'table 表格',
    icon: Table2,
    snippet: '| 特性 | 说明 | 状态 |\n| --- | --- | --- |\n| SQLite | 单容器零依赖 | 已支持 |\n\n',
  },
  {
    id: 'task',
    group: 'block',
    label: '任务清单',
    desc: '可勾选的 GFM Todo 列表',
    keywords: 'task todo 清单',
    icon: CheckSquare,
    snippet: '- [x] 完成草稿\n- [ ] 检查文章排版\n\n',
  },
  {
    id: 'mermaid',
    group: 'block',
    label: 'Mermaid 流程图',
    desc: '插入 Mermaid 图表代码',
    keywords: 'mermaid diagram 流程图',
    icon: GitBranch,
    snippet: '```mermaid\ngraph LR\n  A[写草稿] --> B[预览排版]\n  B --> C[发布文章]\n```\n\n',
  },
  {
    id: 'katex',
    group: 'block',
    label: 'KaTeX 数学公式',
    desc: '插入块级 LaTeX 公式',
    keywords: 'math katex latex 公式',
    icon: Sigma,
    snippet: '$$\nE = mc^2\n$$\n\n',
  },
  {
    id: 'faq',
    group: 'block',
    label: '常见问题模板 (FAQ)',
    desc: '自动触发前台 FAQPage 结构化数据',
    keywords: 'faq geo schema 问答',
    icon: HelpCircle,
    snippet: '## FAQ\n\n### 常见问题 1？\n这里填写简洁、直接、可验证的答案。\n\n',
  },
  {
    id: 'tip',
    group: 'block',
    label: '提示块 (:::tip)',
    desc: '插入带标题的 Markdown 提示块',
    keywords: 'tip callout container 提示 高亮 容器',
    icon: Lightbulb,
    snippet: '\n:::tip\n提示内容\n:::\n\n',
  },
  {
    id: 'more',
    group: 'block',
    label: '摘要截断线 (<!-- more -->)',
    desc: '控制首页列表摘要截断位置',
    keywords: 'more divider 摘要 截断',
    icon: Minus,
  },
];

export function SlashMenu({
  open,
  query,
  onSelect,
  onClose,
}: {
  open: boolean;
  query: string;
  onSelect: (item: SlashCommandItem) => void;
  onClose: () => void;
}) {
  const [active, setActive] = useState(0);
  const menu = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();
  const filtered = q
    ? SLASH_COMMANDS.filter(
        (c) =>
          c.label.toLowerCase().includes(q) ||
          c.keywords.toLowerCase().includes(q) ||
          c.desc.toLowerCase().includes(q),
      )
    : SLASH_COMMANDS;

  useEffect(() => {
    setActive(0);
  }, [query, open]);
  useEffect(() => {
    if (!open) return;
    const keyDown = (event: KeyboardEvent) => {
      if (event.isComposing || document.querySelector('[role="dialog"]')) return;
      if (event.key === 'Escape') onClose();
      else if (event.key === 'Enter' && filtered[active]) onSelect(filtered[active]);
      else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && filtered.length) {
        const index = (active + (event.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length;
        setActive(index);
        menu.current?.querySelectorAll('[data-slash-cmd]')[index]?.scrollIntoView({ block: 'nearest' });
      } else return;
      event.preventDefault();
      event.stopPropagation();
    };
    const outside = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-testid="slash-menu"],[data-testid="toolbar-slash-btn"]'))
        onClose();
    };
    document.addEventListener('keydown', keyDown, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', keyDown, true);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, filtered, active, onSelect, onClose]);
  if (!open) return null;
  return (
    <div
      ref={menu}
      data-testid="slash-menu"
      className="absolute left-4 top-14 z-40 w-80 max-w-[calc(100%-2rem)] max-h-[min(20rem,calc(100%-4rem))] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-1.5 shadow-2xl"
    >
      <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-muted-foreground">
        <span>Slash Commands {q ? `("${q}")` : ''}</span>
        <button type="button" onClick={onClose} className="text-[11px] hover:text-foreground cursor-pointer">
          ESC
        </button>
      </div>
      {filtered.length === 0 ? (
        <div className="py-4 text-center text-xs text-muted-foreground">无匹配命令</div>
      ) : (
        filtered.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              data-slash-cmd={item.id}
              data-active={index === active}
              onPointerMove={() => setActive(index)}
              onClick={() => onSelect(item)}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left data-[active=true]:bg-muted hover:bg-muted transition cursor-pointer"
            >
              <div
                className={`mt-0.5 rounded-md p-1.5 ${
                  item.group === 'ai'
                    ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-foreground">{item.label}</div>
                <div className="text-[11px] text-muted-foreground truncate">{item.desc}</div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
