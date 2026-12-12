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
  Select,
  Space,
  Switch,
  Tag,
} from 'antd';
import { useEffect, useState } from 'react';
import TipTitle from '../../components/TipTitle';

async function themeApi(url, options = {}) {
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

export default function ThemeManage() {
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [editForm] = Form.useForm();
  const [createForm] = Form.useForm();

  const loadThemes = async () => {
    setLoading(true);
    try {
      const res = await themeApi('/api/admin/theme');
      setThemes(res?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadThemes();
  }, []);

  const handleActivate = async (themeId) => {
    const res = await themeApi(`/api/admin/theme/${themeId}/activate`, { method: 'POST' });
    if (res?.statusCode === 200) {
      message.success('切换主题成功，已触发前台渲染');
      loadThemes();
    } else {
      message.error(res?.message || '切换失败');
    }
  };

  const openEdit = (theme) => {
    setEditing(theme);
    editForm.setFieldsValue({
      name: theme.name,
      description: theme.description,
      centeredLayout: Boolean(theme.config?.centeredLayout),
      codeTheme: theme.config?.codeTheme || 'default',
      fontFamily: theme.config?.fontFamily || '',
      accentColor: theme.config?.accentColor || '',
      rendererUrl: theme.config?.rendererUrl || '',
      customCss: theme.customCss || '',
      customHead: theme.customHead || '',
      customScript: theme.customScript || '',
    });
  };

  const handleSaveEdit = async () => {
    const values = await editForm.validateFields();
    const payload = {
      name: values.name,
      description: values.description,
      config: {
        centeredLayout: Boolean(values.centeredLayout),
        codeTheme: values.codeTheme,
        fontFamily: values.fontFamily,
        accentColor: values.accentColor,
        rendererUrl: values.rendererUrl,
      },
      customCss: values.customCss,
      customHead: values.customHead,
      customScript: values.customScript,
    };
    const res = await themeApi(`/api/admin/theme/${editing.themeId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res?.statusCode === 200) {
      message.success('主题配置已保存');
      setEditing(null);
      loadThemes();
    } else {
      message.error(res?.message || '保存失败');
    }
  };

  const handleCreate = async () => {
    const values = await createForm.validateFields();
    const res = await themeApi('/api/admin/theme', {
      method: 'POST',
      body: JSON.stringify(values),
    });
    if (res?.statusCode === 200) {
      message.success('创建自定义主题成功');
      setCreateVisible(false);
      createForm.resetFields();
      loadThemes();
    } else {
      message.error(res?.message || '创建失败');
    }
  };

  const handleDelete = async (themeId) => {
    const res = await themeApi(`/api/admin/theme/${themeId}`, { method: 'DELETE' });
    if (res?.statusCode === 200) {
      message.success('已删除主题');
      loadThemes();
    } else {
      message.error(res?.message || '删除失败');
    }
  };

  return (
    <PageContainer
      title={
        <TipTitle
          title="主题管理"
          tip="支持内置主题切换、代码高亮与排版配置、自定义 CSS/Head/Script 主题代码以及外部前端渲染器"
        />
      }
      extra={
        <Button type="primary" onClick={() => setCreateVisible(true)}>
          新建自定义主题
        </Button>
      }
    >
      <Row gutter={[16, 16]}>
        {themes.map((theme) => (
          <Col xs={24} sm={12} lg={8} key={theme.themeId}>
            <Card
              loading={loading}
              title={
                <Space>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: theme.manifest?.previewColor || '#2563eb',
                    }}
                  />
                  <span>{theme.name}</span>
                </Space>
              }
              extra={
                theme.active ? (
                  <Tag color="green">当前启用</Tag>
                ) : (
                  <Tag>{theme.builtin ? '内置' : '自定义'}</Tag>
                )
              }
              actions={[
                !theme.active ? (
                  <a key="activate" onClick={() => handleActivate(theme.themeId)}>
                    启用主题
                  </a>
                ) : (
                  <span key="active" style={{ color: '#52c41a' }}>
                    已启用
                  </span>
                ),
                <a key="edit" onClick={() => openEdit(theme)}>
                  配置与代码
                </a>,
                !theme.builtin ? (
                  <Popconfirm
                    key="del"
                    title="确定删除该自定义主题吗？"
                    onConfirm={() => handleDelete(theme.themeId)}
                  >
                    <a style={{ color: '#ff4d4f' }}>删除</a>
                  </Popconfirm>
                ) : (
                  <span key="ver" style={{ color: '#999' }}>
                    v{theme.version}
                  </span>
                ),
              ]}
            >
              <div style={{ minHeight: 56, color: '#666', fontSize: 13 }}>
                {theme.description || '暂无简介'}
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                ID: {theme.themeId} · 作者: {theme.author || '-'}
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal
        title={editing ? `配置主题：${editing.name}` : '配置主题'}
        visible={Boolean(editing)}
        width={680}
        onOk={handleSaveEdit}
        onCancel={() => setEditing(null)}
        okText="保存并应用"
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="name" label="主题名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="简介">
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="codeTheme" label="代码块高亮风格">
                <Select
                  options={[
                    { label: '默认', value: 'default' },
                    { label: 'GitHub', value: 'github' },
                    { label: 'Atom One Dark', value: 'atom-one-dark' },
                    { label: 'Tokyo Night', value: 'tokyo-night' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="centeredLayout" label="居中单栏布局" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="accentColor" label="主题强调色 (CSS Color)">
                <Input placeholder="例如 #2563eb" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="fontFamily" label="自定义正文字体">
                <Input placeholder='例如 "Noto Serif SC", serif' />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="rendererUrl" label="外部自定义前端渲染器 URL（可选，用于前后端分离主题）">
            <Input placeholder="留空使用内置 Next.js 渲染器" />
          </Form.Item>
          <Form.Item name="customCss" label="自定义主题 CSS">
            <Input.TextArea rows={5} placeholder="/* 主题级自定义 CSS */" />
          </Form.Item>
          <Form.Item name="customHead" label="自定义主题 Head HTML">
            <Input.TextArea rows={3} placeholder="<!-- 注入到 <head> 的标签，例如字体链接 -->" />
          </Form.Item>
          <Form.Item name="customScript" label="自定义主题 Script">
            <Input.TextArea rows={3} placeholder="// 主题级自定义 JS" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="新建自定义主题"
        visible={createVisible}
        onOk={handleCreate}
        onCancel={() => setCreateVisible(false)}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="themeId"
            label="主题唯一 ID"
            rules={[{ required: true, message: '请输入字母/数字/连字符 ID' }]}
          >
            <Input placeholder="例如 my-clean-theme" />
          </Form.Item>
          <Form.Item name="name" label="主题名称" rules={[{ required: true }]}>
            <Input placeholder="我的自定义主题" />
          </Form.Item>
          <Form.Item name="description" label="简介">
            <Input placeholder="简要说明主题风格" />
          </Form.Item>
          <Form.Item name="customCss" label="自定义 CSS">
            <Input.TextArea rows={5} placeholder="/* 输入自定义 CSS */" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
