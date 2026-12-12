import { PageContainer } from '@ant-design/pro-layout';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  message,
  Modal,
  Popconfirm,
  Row,
  Space,
  Switch,
  Tag,
} from 'antd';
import { useEffect, useState } from 'react';
import TipTitle from '../../components/TipTitle';

async function pluginApi(url, options = {}) {
  const token = window.localStorage.getItem('token') || '';
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      token,
      ...(options.headers || {}),
    },
  });
  return res.json();
}

export default function PluginManage() {
  const [plugins, setPlugins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [editForm] = Form.useForm();
  const [createForm] = Form.useForm();

  const loadPlugins = async () => {
    setLoading(true);
    try {
      const res = await pluginApi('/api/admin/plugin');
      setPlugins(res?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlugins();
  }, []);

  const handleToggle = async (plugin, enabled) => {
    const res = await pluginApi(`/api/admin/plugin/${plugin.pluginId}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    });
    if (res?.statusCode === 200) {
      message.success(enabled ? `已启用 ${plugin.name}` : `已停用 ${plugin.name}`);
      loadPlugins();
    } else {
      message.error(res?.message || '操作失败');
    }
  };

  const openConfig = (plugin) => {
    setEditing(plugin);
    editForm.setFieldsValue({
      configJson: JSON.stringify(plugin.config || {}, null, 2),
      script: plugin.script || '',
      headHtml: plugin.manifest?.headHtml || '',
      articleBottomHtml: plugin.manifest?.articleBottomHtml || '',
    });
  };

  const handleSaveConfig = async () => {
    const values = await editForm.validateFields();
    let parsedConfig = {};
    try {
      parsedConfig = values.configJson?.trim() ? JSON.parse(values.configJson) : {};
    } catch {
      message.error('配置 JSON 格式有误');
      return;
    }
    const res = await pluginApi(`/api/admin/plugin/${editing.pluginId}`, {
      method: 'PUT',
      body: JSON.stringify({
        config: parsedConfig,
        script: values.script,
        manifest: {
          ...(editing.manifest || {}),
          headHtml: values.headHtml,
          articleBottomHtml: values.articleBottomHtml,
        },
      }),
    });
    if (res?.statusCode === 200) {
      message.success('插件配置已更新');
      setEditing(null);
      loadPlugins();
    } else {
      message.error(res?.message || '更新失败');
    }
  };

  const handleInstall = async () => {
    const values = await createForm.validateFields();
    const hooks = String(values.hooks || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await pluginApi('/api/admin/plugin', {
      method: 'POST',
      body: JSON.stringify({
        pluginId: values.pluginId,
        name: values.name,
        description: values.description,
        enabled: true,
        manifest: {
          hooks,
          headHtml: values.headHtml || '',
          articleBottomHtml: values.articleBottomHtml || '',
        },
        script: values.script || '',
      }),
    });
    if (res?.statusCode === 200) {
      message.success('自定义插件安装成功');
      setCreateVisible(false);
      createForm.resetFields();
      loadPlugins();
    } else {
      message.error(res?.message || '安装失败');
    }
  };

  const handleDelete = async (pluginId) => {
    const res = await pluginApi(`/api/admin/plugin/${pluginId}`, { method: 'DELETE' });
    if (res?.statusCode === 200) {
      message.success('已卸载插件');
      loadPlugins();
    } else {
      message.error(res?.message || '卸载失败');
    }
  };

  return (
    <PageContainer
      title={
        <TipTitle
          title="插件管理"
          tip="通过插件系统扩展 VanBlog 的生命周期钩子、SEO 结构化数据、定时自动备份、多渠道通知与前台插槽"
        />
      }
      extra={
        <Button type="primary" onClick={() => setCreateVisible(true)}>
          安装自定义插件
        </Button>
      }
    >
      <Row gutter={[16, 16]}>
        {plugins.map((plugin) => (
          <Col xs={24} sm={12} lg={8} key={plugin.pluginId}>
            <Card
              loading={loading}
              title={
                <Space>
                  <span>{plugin.name}</span>
                  <Tag color={plugin.builtin ? 'blue' : 'purple'}>
                    {plugin.builtin ? '内置' : '自定义'}
                  </Tag>
                </Space>
              }
              extra={
                <Switch
                  checked={Boolean(plugin.enabled)}
                  onChange={(checked) => handleToggle(plugin, checked)}
                />
              }
              actions={[
                <a key="cfg" onClick={() => openConfig(plugin)}>
                  配置
                </a>,
                !plugin.builtin ? (
                  <Popconfirm
                    key="del"
                    title="确定卸载该自定义插件吗？"
                    onConfirm={() => handleDelete(plugin.pluginId)}
                  >
                    <a style={{ color: '#ff4d4f' }}>卸载</a>
                  </Popconfirm>
                ) : (
                  <span key="ver" style={{ color: '#999' }}>
                    v{plugin.version}
                  </span>
                ),
              ]}
            >
              <div style={{ minHeight: 56, color: '#666', fontSize: 13 }}>
                {plugin.description || '暂无说明'}
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                ID: {plugin.pluginId}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal
        title={editing ? `配置插件：${editing.name}` : '配置插件'}
        visible={Boolean(editing)}
        width={640}
        onOk={handleSaveConfig}
        onCancel={() => setEditing(null)}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="configJson" label="插件配置 (JSON)">
            <Input.TextArea rows={6} />
          </Form.Item>
          {editing && !editing.builtin && (
            <>
              <Form.Item name="script" label="服务端钩子脚本 (JS)">
                <Input.TextArea rows={5} placeholder="可使用 hook, payload, config, console.log" />
              </Form.Item>
              <Form.Item name="headHtml" label="前台 Head 插槽 HTML">
                <Input.TextArea rows={2} />
              </Form.Item>
              <Form.Item name="articleBottomHtml" label="前台文章底部插槽 HTML">
                <Input.TextArea rows={2} />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      <Modal
        title="安装自定义插件"
        visible={createVisible}
        width={640}
        onOk={handleInstall}
        onCancel={() => setCreateVisible(false)}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item name="pluginId" label="插件 ID" rules={[{ required: true }]}>
            <Input placeholder="例如 my-custom-plugin" />
          </Form.Item>
          <Form.Item name="name" label="插件名称" rules={[{ required: true }]}>
            <Input placeholder="我的插件" />
          </Form.Item>
          <Form.Item name="description" label="插件描述">
            <Input />
          </Form.Item>
          <Form.Item
            name="hooks"
            label="订阅事件钩子（逗号分隔）"
            tooltip="支持：afterCreateArticle, afterUpdateArticle, afterComment"
          >
            <Input placeholder="afterCreateArticle, afterComment" />
          </Form.Item>
          <Form.Item name="script" label="钩子执行脚本 (JS，可选)">
            <Input.TextArea rows={4} placeholder="console.log(hook, payload); return { ok: true };" />
          </Form.Item>
          <Form.Item name="articleBottomHtml" label="前台文章底部插槽 HTML（可选）">
            <Input.TextArea rows={2} placeholder="<div>自定义文章底部小组件</div>" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
