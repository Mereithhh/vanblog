import {
  Alert,
  Button,
  Card,
  Divider,
  Form,
  Input,
  InputNumber,
  message,
  Space,
  Switch,
  Typography,
} from 'antd';
import { useEffect, useState } from 'react';
import copy from 'copy-to-clipboard';

async function aiApi(url, options = {}) {
  const token = window.localStorage.getItem('token') || '';
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', token, ...(options.headers || {}) },
  });
  return res.json();
}

export default function AiTab() {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(
    typeof window !== 'undefined' && window.localStorage.getItem('vanblog_browser_notify') === 'true',
  );

  useEffect(() => {
    aiApi('/api/admin/ai/setting').then((res) => {
      if (res?.data) {
        form.setFieldsValue(res.data);
      }
    });
  }, [form]);

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const res = await aiApi('/api/admin/ai/setting', {
        method: 'PUT',
        body: JSON.stringify(values),
      });
      if (res?.statusCode === 200) {
        message.success('AI 助手配置已保存');
      } else {
        message.error(res?.message || '保存失败');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const values = form.getFieldsValue();
      const res = await aiApi('/api/admin/ai/test', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      if (res?.statusCode === 200 && res?.data?.ok) {
        message.success(`连接成功！模型 ${res.data.model}，耗时 ${res.data.latencyMs}ms`);
      } else {
        message.error(res?.message || '连接测试失败');
      }
    } catch {
      message.error('连接测试失败');
    } finally {
      setTesting(false);
    }
  };

  const handleToggleBrowserNotify = async (checked) => {
    if (checked && typeof Notification !== 'undefined') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        message.warning('浏览器未授予通知权限');
        return;
      }
      new Notification('VanBlog 通知已启用', { body: '当收到新评论或系统事件时将会提醒您。' });
    }
    window.localStorage.setItem('vanblog_browser_notify', checked ? 'true' : 'false');
    setNotifEnabled(checked);
    message.success(checked ? '已开启浏览器桌面通知' : '已关闭浏览器桌面通知');
  };

  const mcpEndpoint =
    typeof window !== 'undefined' ? `${window.location.origin}/api/mcp` : 'https://your-blog.com/api/mcp';

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        vanblog: {
          url: mcpEndpoint,
          headers: {
            Authorization: 'Bearer <在 Token 管理页面创建的 API Token>',
          },
        },
      },
    },
    null,
    2,
  );

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card title="AI Agent 文章润色配置">
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="兼容所有 OpenAI 格式接口（OpenAI / DeepSeek / Claude Proxy / OpenRouter / Ollama 等）。配置完成后可在文章/草稿编辑器顶部点击「AI 润色」使用。"
        />
        <Form form={form} layout="horizontal" labelCol={{ span: 5 }} onFinish={handleSave}>
          <Form.Item name="enabled" label="启用 AI 润色" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="baseUrl" label="API Base URL" rules={[{ required: true }]}>
            <Input placeholder="https://api.openai.com/v1" />
          </Form.Item>
          <Form.Item name="apiKey" label="API Key" rules={[{ required: true }]}>
            <Input.Password placeholder="sk-..." />
          </Form.Item>
          <Form.Item name="model" label="模型名称" rules={[{ required: true }]}>
            <Input placeholder="gpt-4o-mini / deepseek-chat / claude-sonnet-4-5" />
          </Form.Item>
          <Form.Item name="temperature" label="Temperature">
            <InputNumber min={0} max={2} step={0.1} />
          </Form.Item>
          <Form.Item name="systemPrompt" label="附加系统提示词（可选）">
            <Input.TextArea rows={3} placeholder="例如：保持严谨简洁的技术写作风格..." />
          </Form.Item>
          <Form.Item wrapperCol={{ offset: 5 }}>
            <Space>
              <Button type="primary" htmlType="submit" loading={saving}>
                保存配置
              </Button>
              <Button onClick={handleTest} loading={testing}>
                测试连接
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card
        title="MCP Server 接入指南（AI Agent 直接操作 VanBlog）"
        extra={
          <Button
            onClick={() => {
              copy(mcpSnippet);
              message.success('MCP 配置已复制到剪贴板');
            }}
          >
            复制 MCP 配置
          </Button>
        }
      >
        <Typography.Paragraph>
          VanBlog 内置标准 Model Context Protocol (MCP) Streamable HTTP 服务端（端点：
          <code>{mcpEndpoint}</code>），支持 Claude Desktop / Claude Code / Cursor / Antigravity
          等 AI Agent 直接读写文章、管理草稿、发布文章、回复评论、管理图床与恢复历史版本。
        </Typography.Paragraph>
        <Typography.Paragraph>
          请先在「系统设置 → Token 管理」创建一个 API Token，然后将以下配置粘贴到你的 AI 客户端：
        </Typography.Paragraph>
        <pre
          style={{
            background: '#1e1e1e',
            color: '#d4d4d4',
            padding: 16,
            borderRadius: 6,
            overflow: 'auto',
          }}
        >
          {mcpSnippet}
        </pre>
      </Card>

      <Card title="浏览器消息通知">
        <Space>
          <Switch checked={notifEnabled} onChange={handleToggleBrowserNotify} />
          <span>开启后台浏览器桌面通知（新评论与系统事件提醒）</span>
        </Space>
      </Card>
    </Space>
  );
}
