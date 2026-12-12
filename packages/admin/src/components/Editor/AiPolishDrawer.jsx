import { Button, Drawer, Input, message, Select, Space, Tag } from 'antd';
import { useState } from 'react';

const ACTIONS = [
  { value: 'polish', label: '全文润色（流畅表达 + 保留格式）' },
  { value: 'grammar', label: '错别字与语法纠错' },
  { value: 'expand', label: '适度扩写补充细节' },
  { value: 'concise', label: '精简压缩冗余' },
  { value: 'summary', label: '生成文章摘要（导语）' },
  { value: 'tags', label: '智能推荐标签' },
  { value: 'title', label: '优化标题建议' },
  { value: 'translate', label: '中英互译' },
  { value: 'custom', label: '自定义指令' },
];

export default function AiPolishDrawer({
  visible,
  onClose,
  title,
  content,
  targetType,
  targetId,
  onApplyContent,
  onInsertPrefix,
}) {
  const [action, setAction] = useState('polish');
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [suggestedTags, setSuggestedTags] = useState([]);

  const handleRun = async () => {
    if (!content?.trim()) {
      message.warning('当前编辑器内容为空');
      return;
    }
    setLoading(true);
    setResult('');
    setSuggestedTags([]);
    try {
      const token = window.localStorage.getItem('token') || '';
      const res = await fetch('/api/admin/ai/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token },
        body: JSON.stringify({
          content,
          title,
          action,
          instruction,
        }),
      });
      const json = await res.json();
      if (json?.statusCode !== 200 || !json?.data) {
        message.error(json?.message || 'AI 润色失败，请检查「系统设置 → AI 助手 & MCP」配置');
        return;
      }
      setResult(json.data.result || '');
      if (Array.isArray(json.data.suggestedTags)) {
        setSuggestedTags(json.data.suggestedTags);
      }
    } catch {
      message.error('请求 AI 润色服务失败');
    } finally {
      setLoading(false);
    }
  };

  const saveSnapshotBeforeApply = async () => {
    if (!targetId || (targetType !== 'article' && targetType !== 'draft')) return;
    try {
      const token = window.localStorage.getItem('token') || '';
      await fetch('/api/admin/revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token },
        body: JSON.stringify({
          targetType,
          targetId,
          title,
          content,
          summary: `AI 润色 (${action}) 应用前自动备份`,
        }),
      });
    } catch {
      // best-effort snapshot
    }
  };

  const handleReplace = async () => {
    if (!result) return;
    await saveSnapshotBeforeApply();
    onApplyContent(result);
    message.success('已应用 AI 润色结果（原内容已自动存入历史版本）');
    onClose();
  };

  const handleInsertSummary = async () => {
    if (!result) return;
    await saveSnapshotBeforeApply();
    onInsertPrefix(`${result}\n\n<!-- more -->\n\n`);
    message.success('已将摘要插入文章开头');
    onClose();
  };

  return (
    <Drawer
      title="AI Agent 文章润色"
      placement="right"
      width={620}
      visible={visible}
      onClose={onClose}
      extra={
        <Button type="primary" loading={loading} onClick={handleRun}>
          开始生成
        </Button>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <div style={{ marginBottom: 6, fontWeight: 500 }}>润色模式</div>
          <Select
            style={{ width: '100%' }}
            value={action}
            onChange={setAction}
            options={ACTIONS}
          />
        </div>
        <div>
          <div style={{ marginBottom: 6, fontWeight: 500 }}>补充指令（可选）</div>
          <Input.TextArea
            rows={2}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="例如：语气更口语化、保留所有英文专有名词、补充总结段落..."
          />
        </div>

        {suggestedTags.length > 0 && (
          <div>
            <div style={{ marginBottom: 6, fontWeight: 500 }}>推荐标签：</div>
            <Space wrap>
              {suggestedTags.map((t) => (
                <Tag key={t} color="blue">
                  {t}
                </Tag>
              ))}
            </Space>
          </div>
        )}

        <div>
          <div style={{ marginBottom: 6, fontWeight: 500 }}>生成结果（可直接编辑后应用）</div>
          <Input.TextArea
            rows={16}
            value={result}
            onChange={(e) => setResult(e.target.value)}
            placeholder="点击右上角「开始生成」获取 AI 润色结果..."
          />
        </div>

        {result && (
          <Space>
            {action === 'summary' ? (
              <Button type="primary" onClick={handleInsertSummary}>
                插入到文章开头（含 more）
              </Button>
            ) : (
              <Button type="primary" onClick={handleReplace}>
                替换编辑器正文
              </Button>
            )}
            <Button onClick={onClose}>放弃</Button>
          </Space>
        )}
      </Space>
    </Drawer>
  );
}
