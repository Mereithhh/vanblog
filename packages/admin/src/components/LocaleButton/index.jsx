import { GlobalOutlined } from '@ant-design/icons';
import { Dropdown, Menu } from 'antd';
import { ADMIN_LOCALES, useAdminLocale } from '@/utils/i18n';

export default function LocaleButton({ showText = true }) {
  const { locale, setLocale, t } = useAdminLocale();
  const current = ADMIN_LOCALES.find((l) => l.code === locale) || ADMIN_LOCALES[0];

  const menu = (
    <Menu
      selectedKeys={[locale]}
      onClick={({ key }) => {
        setLocale(key);
      }}
    >
      {ADMIN_LOCALES.map((item) => (
        <Menu.Item key={item.code} data-admin-locale-option={item.code}>
          {item.label}
        </Menu.Item>
      ))}
    </Menu>
  );

  return (
    <Dropdown overlay={menu} trigger={['click']}>
      <a
        data-vanblog-admin-locale={locale}
        title={t('switchLanguage')}
        onClick={(e) => e.preventDefault()}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
      >
        <GlobalOutlined />
        <span>{showText ? current.label : current.shortLabel}</span>
      </a>
    </Dropdown>
  );
}
