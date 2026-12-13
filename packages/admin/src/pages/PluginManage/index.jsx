import { useAdminLocale } from '@/utils/i18n';
import { AppstoreOutlined, ExportOutlined, PlusOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-layout';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Radio,
  Row,
  Space,
  Switch,
  Tabs,
  Tag,
} from 'antd';
import { useEffect, useMemo, useState } from 'react';
import TipTitle from '../../components/TipTitle';

const OFFICIAL_PLUGIN_REGISTRY_URL = 'https://vanblog.mereith.com/marketplace/plugins.json';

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
  const { locale, t, localizeItem, localizeFieldLabel } = useAdminLocale();
  const [plugins, setPlugins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('installed');
  const [category, setCategory] = useState('all');
  const [marketPlugins, setMarketPlugins] = useState([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [installingId, setInstallingId] = useState('');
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

  const loadMarketplace = async () => {
    setMarketLoading(true);
    try {
      const res = await fetch(OFFICIAL_PLUGIN_REGISTRY_URL, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.plugins)) {
          setMarketPlugins(json.plugins);
          return;
        }
      }
      setMarketPlugins([]);
    } catch {
      setMarketPlugins([]);
    } finally {
      setMarketLoading(false);
    }
  };

  useEffect(() => {
    loadPlugins();
  }, []);

  useEffect(() => {
    if (activeTab === 'marketplace' && marketPlugins.length === 0) {
      loadMarketplace();
    }
  }, [activeTab]);

  const installedIds = useMemo(() => new Set(plugins.map((p) => p.pluginId)), [plugins]);

  const filteredPlugins = useMemo(() => {
    if (category === 'all') return plugins;
    return plugins.filter((p) => (p.manifest?.category || 'ops') === category);
  }, [plugins, category]);

  const marketplaceList = useMemo(() => {
    const base = marketPlugins.length > 0 ? marketPlugins : plugins.filter((p) => p.builtin);
    if (category === 'all') return base;
    return base.filter((p) => (p.manifest?.category || p.category || 'ops') === category);
  }, [marketPlugins, plugins, category]);

  const handleToggle = async (plugin, enabled) => {
    const loc = localizeItem(plugin);
    const res = await pluginApi(`/api/admin/plugin/${plugin.pluginId}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    });
    if (res?.statusCode === 200) {
      message.success(`${enabled ? t('pluginEnabledMsg') : t('pluginDisabledMsg')} ${loc.name}`);
      loadPlugins();
    } else {
      message.error(res?.message || 'Error');
    }
  };

  const openConfig = (plugin) => {
    setEditing(plugin);
    const schemaFields = {};
    const schema = Array.isArray(plugin.manifest?.configSchema) ? plugin.manifest.configSchema : [];
    for (const f of schema) {
      schemaFields[`cfg_${f.key}`] =
        plugin.config?.[f.key] !== undefined ? plugin.config[f.key] : f.default;
    }
    editForm.setFieldsValue({
      ...schemaFields,
      configJson: JSON.stringify(plugin.config || {}, null, 2),
      script: plugin.script || '',
      headHtml: plugin.manifest?.headHtml || '',
      articleBottomHtml: plugin.manifest?.articleBottomHtml || '',
    });
  };

  const handleSaveConfig = async () => {
    const values = await editForm.validateFields();
    let parsedConfig = {};
    const schema = Array.isArray(editing?.manifest?.configSchema)
      ? editing.manifest.configSchema
      : [];
    if (schema.length > 0) {
      parsedConfig = { ...(editing.config || {}) };
      for (const f of schema) {
        if (values[`cfg_${f.key}`] !== undefined) {
          parsedConfig[f.key] = values[`cfg_${f.key}`];
        }
      }
    } else {
      try {
        parsedConfig = values.configJson?.trim() ? JSON.parse(values.configJson) : {};
      } catch {
        message.error('Invalid JSON');
        return;
      }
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
      message.success(t('pluginSaveSuccess'));
      setEditing(null);
      loadPlugins();
    } else {
      message.error(res?.message || 'Error');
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
      message.success(t('pluginInstallSuccess'));
      setCreateVisible(false);
      createForm.resetFields();
      loadPlugins();
    } else {
      message.error(res?.message || 'Error');
    }
  };

  const handleInstallFromMarketplace = async (item) => {
    setInstallingId(item.pluginId);
    try {
      const res = await pluginApi('/api/admin/plugin', {
        method: 'POST',
        body: JSON.stringify({
          pluginId: item.pluginId,
          name: item.name,
          version: item.version || '1.1.0',
          author: item.author || 'Mereith',
          description: item.description || '',
          enabled: true,
          manifest: item.manifest || {},
          config: item.config || {},
          script: item.script || '',
        }),
      });
      if (res?.statusCode === 200) {
        message.success(t('pluginInstallSuccess'));
        await loadPlugins();
      } else {
        message.error(res?.message || 'Install failed');
      }
    } finally {
      setInstallingId('');
    }
  };

  const handleDelete = async (pluginId) => {
    const res = await pluginApi(`/api/admin/plugin/${pluginId}`, { method: 'DELETE' });
    if (res?.statusCode === 200) {
      message.success(t('pluginDeleteSuccess'));
      loadPlugins();
    } else {
      message.error(res?.message || 'Error');
    }
  };

  const officialMarketUrl =
    locale === 'en'
      ? 'https://vanblog.mereith.com/en/marketplace/plugins.html'
      : 'https://vanblog.mereith.com/marketplace/plugins.html';

  const categoryBar = (
    <div style={{ marginBottom: 16 }}>
      <Radio.Group
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        buttonStyle="solid"
        size="small"
      >
        <Radio.Button value="all">{t('all')}</Radio.Button>
        <Radio.Button value="reading">{t('pluginCatReading')}</Radio.Button>
        <Radio.Button value="seo">{t('pluginCatSeo')}</Radio.Button>
        <Radio.Button value="interaction">{t('pluginCatInteraction')}</Radio.Button>
        <Radio.Button value="ai">{t('pluginCatAi')}</Radio.Button>
        <Radio.Button value="ops">{t('pluginCatOps')}</Radio.Button>
      </Radio.Group>
    </div>
  );

  return (
    <PageContainer
      title={<TipTitle title={t('pluginTitle')} tip={t('pluginTip')} />}
      extra={
        <Space>
          <Button icon={<ExportOutlined />} href={officialMarketUrl} target="_blank">
            {t('openOfficialMarketplace')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateVisible(true)}>
            {t('pluginInstallBtn')}
          </Button>
        </Space>
      }
    >
      <Tabs activeKey={activeTab} onChange={setActiveTab}>
        <Tabs.TabPane
          tab={`${t('pluginTabInstalled')} (${plugins.length})`}
          key="installed"
        >
          {categoryBar}
          <Row gutter={[16, 16]}>
            {filteredPlugins.map((plugin) => {
              const loc = localizeItem(plugin);
              return (
                <Col xs={24} sm={12} lg={8} key={plugin.pluginId}>
                  <Card
                    loading={loading}
                    title={
                      <Space wrap>
                        <span>{loc.name}</span>
                        <Tag color={plugin.builtin ? 'blue' : 'purple'}>
                          {plugin.builtin ? t('builtin') : t('custom')}
                        </Tag>
                      </Space>
                    }
                    extra={
                      <Switch
                        data-toggle-plugin={plugin.pluginId}
                        checked={Boolean(plugin.enabled)}
                        onChange={(checked) => handleToggle(plugin, checked)}
                      />
                    }
                    actions={[
                      <a key="cfg" onClick={() => openConfig(plugin)}>
                        {t('configure')}
                      </a>,
                      !plugin.builtin ? (
                        <Popconfirm
                          key="del"
                          title={t('pluginDeleteConfirm')}
                          onConfirm={() => handleDelete(plugin.pluginId)}
                        >
                          <a style={{ color: '#ff4d4f' }}>{t('uninstall')}</a>
                        </Popconfirm>
                      ) : (
                        <span key="ver" style={{ color: '#999' }}>
                          v{plugin.version}
                        </span>
                      ),
                    ]}
                  >
                    <div style={{ minHeight: 54, color: '#666', fontSize: 13 }}>
                      {loc.description || t('pluginNoDesc')}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                      ID: {plugin.pluginId} · {t('author')}: {plugin.author || 'Mereith'}
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </Tabs.TabPane>

        <Tabs.TabPane
          tab={
            <span>
              <AppstoreOutlined /> {t('pluginTabMarketplace')}
            </span>
          }
          key="marketplace"
        >
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message={t('pluginMarketHint')}
          />
          {categoryBar}
          <Row gutter={[16, 16]}>
            {marketplaceList.map((item) => {
              const loc = localizeItem(item);
              const isInstalled = installedIds.has(item.pluginId);
              const localPlugin = plugins.find((p) => p.pluginId === item.pluginId);
              return (
                <Col xs={24} sm={12} lg={8} key={item.pluginId}>
                  <Card
                    loading={marketLoading}
                    title={loc.name}
                    extra={
                      isInstalled ? (
                        <Tag color={localPlugin?.enabled ? 'green' : 'blue'}>
                          {localPlugin?.enabled ? t('enabled') : t('installed')}
                        </Tag>
                      ) : (
                        <Tag>v{item.version || '1.1.0'}</Tag>
                      )
                    }
                    actions={[
                      isInstalled ? (
                        <a
                          key="toggle"
                          onClick={() => handleToggle(localPlugin, !localPlugin?.enabled)}
                        >
                          {localPlugin?.enabled ? t('disabled') : t('enabled')}
                        </a>
                      ) : (
                        <Button
                          key="install"
                          type="link"
                          size="small"
                          loading={installingId === item.pluginId}
                          onClick={() => handleInstallFromMarketplace(item)}
                        >
                          {t('install')}
                        </Button>
                      ),
                      <a key="docs" href={officialMarketUrl} target="_blank" rel="noreferrer">
                        {t('openOfficialMarketplace')}
                      </a>,
                    ]}
                  >
                    <div style={{ minHeight: 54, color: '#666', fontSize: 13 }}>
                      {loc.description || t('pluginNoDesc')}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                      ID: {item.pluginId} · {t('author')}: {item.author || 'Mereith'}
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </Tabs.TabPane>
      </Tabs>

      <Modal
        title={editing ? `${t('configure')}: ${localizeItem(editing).name}` : t('configure')}
        visible={Boolean(editing)}
        width={640}
        onOk={handleSaveConfig}
        onCancel={() => setEditing(null)}
        okText={t('saveAndApply')}
      >
        <Form form={editForm} layout="vertical">
          {Array.isArray(editing?.manifest?.configSchema) &&
          editing.manifest.configSchema.length > 0 ? (
            editing.manifest.configSchema.map((field) => (
              <Form.Item
                key={field.key}
                name={`cfg_${field.key}`}
                label={localizeFieldLabel(field)}
                valuePropName={field.type === 'boolean' ? 'checked' : 'value'}
              >
                {field.type === 'boolean' ? (
                  <Switch />
                ) : field.type === 'number' ? (
                  <InputNumber style={{ width: '100%' }} />
                ) : (
                  <Input />
                )}
              </Form.Item>
            ))
          ) : (
            <Form.Item name="configJson" label="Config (JSON)">
              <Input.TextArea rows={6} />
            </Form.Item>
          )}
          {editing && !editing.builtin && (
            <>
              <Form.Item name="script" label="Server Hook Script (JS)">
                <Input.TextArea rows={5} placeholder="hook, payload, config, console.log" />
              </Form.Item>
              <Form.Item name="headHtml" label="Frontend Head Slot HTML">
                <Input.TextArea rows={2} />
              </Form.Item>
              <Form.Item name="articleBottomHtml" label="Frontend Article Bottom Slot HTML">
                <Input.TextArea rows={2} />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      <Modal
        title={t('pluginInstallBtn')}
        visible={createVisible}
        width={640}
        onOk={handleInstall}
        onCancel={() => setCreateVisible(false)}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item name="pluginId" label="Plugin ID" rules={[{ required: true }]}>
            <Input placeholder="my-custom-plugin" />
          </Form.Item>
          <Form.Item name="name" label="Plugin Name" rules={[{ required: true }]}>
            <Input placeholder="My Plugin" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input />
          </Form.Item>
          <Form.Item
            name="hooks"
            label="Subscribed Hooks (comma-separated)"
            tooltip="afterCreateArticle, afterUpdateArticle, afterComment"
          >
            <Input placeholder="afterCreateArticle, afterComment" />
          </Form.Item>
          <Form.Item name="script" label="Hook Script (JS, optional)">
            <Input.TextArea rows={4} placeholder="console.log(hook, payload); return { ok: true };" />
          </Form.Item>
          <Form.Item name="articleBottomHtml" label="Article Bottom Slot HTML (optional)">
            <Input.TextArea rows={2} placeholder="<div>Custom widget</div>" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
