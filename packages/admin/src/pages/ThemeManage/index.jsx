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
  message,
  Modal,
  Popconfirm,
  Radio,
  Row,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
} from 'antd';
import { useEffect, useMemo, useState } from 'react';
import TipTitle from '../../components/TipTitle';

const OFFICIAL_THEME_REGISTRY_URL = 'https://vanblog.mereith.com/marketplace/themes.json';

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
  const { locale, t, localizeItem } = useAdminLocale();
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('installed');
  const [category, setCategory] = useState('all');
  const [marketThemes, setMarketThemes] = useState([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [installingId, setInstallingId] = useState('');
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

  const loadMarketplace = async () => {
    setMarketLoading(true);
    try {
      const res = await fetch(OFFICIAL_THEME_REGISTRY_URL, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.themes)) {
          setMarketThemes(json.themes);
          return;
        }
      }
      setMarketThemes([]);
    } catch {
      setMarketThemes([]);
    } finally {
      setMarketLoading(false);
    }
  };

  useEffect(() => {
    loadThemes();
  }, []);

  useEffect(() => {
    if (activeTab === 'marketplace' && marketThemes.length === 0) {
      loadMarketplace();
    }
  }, [activeTab]);

  const installedIds = useMemo(() => new Set(themes.map((x) => x.themeId)), [themes]);

  const filteredThemes = useMemo(() => {
    if (category === 'all') return themes;
    return themes.filter((item) => (item.manifest?.category || 'classic') === category);
  }, [themes, category]);

  const marketplaceList = useMemo(() => {
    const base = marketThemes.length > 0 ? marketThemes : themes.filter((x) => x.builtin);
    if (category === 'all') return base;
    return base.filter((item) => (item.manifest?.category || item.category || 'classic') === category);
  }, [marketThemes, themes, category]);

  const handleActivate = async (themeId) => {
    const res = await themeApi(`/api/admin/theme/${themeId}/activate`, { method: 'POST' });
    if (res?.statusCode === 200) {
      message.success(t('themeSwitchSuccess'));
      loadThemes();
    } else {
      message.error(res?.message || 'Error');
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
      message.success(t('themeSaveSuccess'));
      setEditing(null);
      loadThemes();
    } else {
      message.error(res?.message || 'Error');
    }
  };

  const handleCreate = async () => {
    const values = await createForm.validateFields();
    const res = await themeApi('/api/admin/theme', {
      method: 'POST',
      body: JSON.stringify(values),
    });
    if (res?.statusCode === 200) {
      message.success(t('themeCreateSuccess'));
      setCreateVisible(false);
      createForm.resetFields();
      loadThemes();
    } else {
      message.error(res?.message || 'Error');
    }
  };

  const handleInstallFromMarketplace = async (item) => {
    setInstallingId(item.themeId);
    try {
      const res = await themeApi('/api/admin/theme', {
        method: 'POST',
        body: JSON.stringify({
          themeId: item.themeId,
          name: item.name,
          version: item.version || '1.1.0',
          author: item.author || 'Mereith',
          description: item.description || '',
          manifest: item.manifest || {},
          config: item.config || {},
          customCss: item.customCss || '',
          customHead: item.customHead || '',
          customScript: item.customScript || '',
        }),
      });
      if (res?.statusCode === 200) {
        message.success(t('themeInstallSuccess'));
        await loadThemes();
      } else {
        message.error(res?.message || 'Install failed');
      }
    } finally {
      setInstallingId('');
    }
  };

  const handleDelete = async (themeId) => {
    const res = await themeApi(`/api/admin/theme/${themeId}`, { method: 'DELETE' });
    if (res?.statusCode === 200) {
      message.success(t('themeDeleteSuccess'));
      loadThemes();
    } else {
      message.error(res?.message || 'Error');
    }
  };

  const officialMarketUrl =
    locale === 'en'
      ? 'https://vanblog.mereith.com/en/marketplace/themes.html'
      : 'https://vanblog.mereith.com/marketplace/themes.html';

  const renderPreviewStrip = (theme) => {
    const bg = theme.manifest?.previewBg || '#f4f4f4';
    const cardBg = theme.manifest?.previewCard || '#ffffff';
    const accent = theme.manifest?.previewColor || '#2563eb';
    return (
      <div
        style={{
          height: 54,
          background: bg,
          padding: '10px 14px',
          borderBottom: '1px solid rgba(128,128,128,0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 10px',
            borderRadius: theme.themeId === 'swiss-brutalist' ? 0 : 8,
            background: cardBg,
            border:
              theme.themeId === 'swiss-brutalist'
                ? '2px solid #111'
                : '1px solid rgba(128,128,128,0.18)',
            boxShadow: theme.themeId === 'swiss-brutalist' ? '3px 3px 0 #111' : 'none',
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: accent,
              display: 'inline-block',
            }}
          />
          <span
            style={{
              width: 48,
              height: 6,
              borderRadius: 3,
              background: accent,
              opacity: 0.75,
              display: 'inline-block',
            }}
          />
          <span
            style={{
              width: 28,
              height: 6,
              borderRadius: 3,
              background: 'rgba(128,128,128,0.3)',
              display: 'inline-block',
            }}
          />
        </div>
        {theme.manifest?.inspiration && (
          <Tag style={{ marginRight: 0, fontSize: 11 }}>{theme.manifest.inspiration}</Tag>
        )}
      </div>
    );
  };

  const categoryBar = (
    <div style={{ marginBottom: 16 }}>
      <Radio.Group
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        buttonStyle="solid"
        size="small"
      >
        <Radio.Button value="all">{t('all')}</Radio.Button>
        <Radio.Button value="classic">{t('themeCatClassic')}</Radio.Button>
        <Radio.Button value="editorial">{t('themeCatEditorial')}</Radio.Button>
        <Radio.Button value="minimal">{t('themeCatMinimal')}</Radio.Button>
        <Radio.Button value="modern">{t('themeCatModern')}</Radio.Button>
        <Radio.Button value="developer">{t('themeCatDeveloper')}</Radio.Button>
      </Radio.Group>
    </div>
  );

  return (
    <PageContainer
      title={<TipTitle title={t('themeTitle')} tip={t('themeTip')} />}
      extra={
        <Space>
          <Button icon={<ExportOutlined />} href={officialMarketUrl} target="_blank">
            {t('openOfficialMarketplace')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateVisible(true)}>
            {t('themeCreateBtn')}
          </Button>
        </Space>
      }
    >
      <Tabs activeKey={activeTab} onChange={setActiveTab}>
        <Tabs.TabPane
          tab={`${t('themeTabInstalled')} (${themes.length})`}
          key="installed"
        >
          {categoryBar}
          <Row gutter={[16, 16]}>
            {filteredThemes.map((theme) => {
              const loc = localizeItem(theme);
              return (
                <Col xs={24} sm={12} lg={8} key={theme.themeId}>
                  <Card
                    loading={loading}
                    cover={renderPreviewStrip(theme)}
                    title={
                      <Space>
                        <span>{loc.name}</span>
                      </Space>
                    }
                    extra={
                      theme.active ? (
                        <Tag color="green">{t('active')}</Tag>
                      ) : (
                        <Tag>{theme.builtin ? t('builtin') : t('custom')}</Tag>
                      )
                    }
                    actions={[
                      !theme.active ? (
                        <a
                          key="activate"
                          data-activate-theme={theme.themeId}
                          onClick={() => handleActivate(theme.themeId)}
                        >
                          {t('themeActivate')}
                        </a>
                      ) : (
                        <span key="active" style={{ color: '#52c41a' }}>
                          {t('enabled')}
                        </span>
                      ),
                      <a key="edit" onClick={() => openEdit(theme)}>
                        {t('themeEdit')}
                      </a>,
                      !theme.builtin ? (
                        <Popconfirm
                          key="del"
                          title={t('themeDeleteConfirm')}
                          onConfirm={() => handleDelete(theme.themeId)}
                        >
                          <a style={{ color: '#ff4d4f' }}>{t('delete')}</a>
                        </Popconfirm>
                      ) : (
                        <span key="ver" style={{ color: '#999' }}>
                          v{theme.version}
                        </span>
                      ),
                    ]}
                  >
                    <div style={{ minHeight: 54, color: '#666', fontSize: 13 }}>
                      {loc.description || t('themeNoDesc')}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                      ID: {theme.themeId} · {t('author')}: {theme.author || 'Mereith'}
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
              <AppstoreOutlined /> {t('themeTabMarketplace')}
            </span>
          }
          key="marketplace"
        >
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message={t('themeMarketHint')}
          />
          {categoryBar}
          <Row gutter={[16, 16]}>
            {marketplaceList.map((item) => {
              const loc = localizeItem(item);
              const isInstalled = installedIds.has(item.themeId);
              const localTheme = themes.find((x) => x.themeId === item.themeId);
              return (
                <Col xs={24} sm={12} lg={8} key={item.themeId}>
                  <Card
                    loading={marketLoading}
                    cover={renderPreviewStrip(item)}
                    title={loc.name}
                    extra={
                      localTheme?.active ? (
                        <Tag color="green">{t('active')}</Tag>
                      ) : isInstalled ? (
                        <Tag color="blue">{t('installed')}</Tag>
                      ) : (
                        <Tag>v{item.version || '1.1.0'}</Tag>
                      )
                    }
                    actions={[
                      isInstalled ? (
                        localTheme?.active ? (
                          <span key="active" style={{ color: '#52c41a' }}>
                            {t('enabled')}
                          </span>
                        ) : (
                          <a key="activate" onClick={() => handleActivate(item.themeId)}>
                            {t('themeActivate')}
                          </a>
                        )
                      ) : (
                        <Button
                          key="install"
                          type="link"
                          size="small"
                          loading={installingId === item.themeId}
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
                      {loc.description || t('themeNoDesc')}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                      ID: {item.themeId} · {t('author')}: {item.author || 'Mereith'}
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>
        </Tabs.TabPane>
      </Tabs>

      <Modal
        title={editing ? `${t('themeEdit')}: ${localizeItem(editing).name}` : t('themeEdit')}
        visible={Boolean(editing)}
        width={680}
        onOk={handleSaveEdit}
        onCancel={() => setEditing(null)}
        okText={t('saveAndApply')}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="codeTheme" label="Code Theme">
                <Select
                  options={[
                    { label: 'Default', value: 'default' },
                    { label: 'GitHub', value: 'github' },
                    { label: 'Atom One Dark', value: 'atom-one-dark' },
                    { label: 'Tokyo Night', value: 'tokyo-night' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="centeredLayout" label="Centered Single Column" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="accentColor" label="Accent Color (CSS)">
                <Input placeholder="#2563eb" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="fontFamily" label="Font Family">
                <Input placeholder='"Noto Serif SC", serif' />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="rendererUrl" label="External Renderer URL (Optional)">
            <Input placeholder="Leave empty for built-in Next.js renderer" />
          </Form.Item>
          <Form.Item name="customCss" label="Custom CSS">
            <Input.TextArea rows={5} placeholder="/* Custom theme CSS */" />
          </Form.Item>
          <Form.Item name="customHead" label="Custom Head HTML">
            <Input.TextArea rows={3} placeholder="<!-- Injected into <head> -->" />
          </Form.Item>
          <Form.Item name="customScript" label="Custom Script">
            <Input.TextArea rows={3} placeholder="// Theme JS" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={t('themeCreateBtn')}
        visible={createVisible}
        onOk={handleCreate}
        onCancel={() => setCreateVisible(false)}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="themeId"
            label="Theme ID"
            rules={[{ required: true }]}
          >
            <Input placeholder="my-clean-theme" />
          </Form.Item>
          <Form.Item name="name" label="Theme Name" rules={[{ required: true }]}>
            <Input placeholder="My Custom Theme" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input />
          </Form.Item>
          <Form.Item name="customCss" label="Custom CSS">
            <Input.TextArea rows={5} placeholder="/* Custom CSS */" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
