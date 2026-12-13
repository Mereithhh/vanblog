import { useTab } from '@/services/van-blog/useTab';
import { PageContainer } from '@ant-design/pro-layout';
import { Card, Menu, Select } from 'antd';
import { useEffect, useState } from 'react';
import thinstyle from '../Welcome/index.less';
import Advance from './tabs/Advance';
import AiTab from './tabs/AiTab';
import Backup from './tabs/Backup';
import Caddy from './tabs/Caddy';
import Customizing from './tabs/Customizing';
import ImgTab from './tabs/ImgTab';
import Migrate from './tabs/migrate';
import SiteInfo from './tabs/SiteInfo';
import Token from './tabs/Token';
import User from './tabs/User';
import WalineTab from './tabs/WalineTab';

const SETTING_GROUPS = [
  {
    title: '基础与外观',
    items: [
      { tab: '站点配置', key: 'siteInfo' },
      { tab: '定制化', key: 'customizing' },
    ],
  },
  {
    title: 'AI 与核心模块',
    items: [
      { tab: 'AI 助手 & MCP', key: 'ai' },
      { tab: '评论设置', key: 'waline' },
      { tab: '图床设置', key: 'img' },
    ],
  },
  {
    title: '账号与安全',
    items: [
      { tab: '用户设置', key: 'user' },
      { tab: 'Token 管理', key: 'token' },
      { tab: 'HTTPS', key: 'caddy' },
    ],
  },
  {
    title: '数据与维护',
    items: [
      { tab: '备份恢复', key: 'backup' },
      { tab: '迁移助手', key: 'migrate' },
      { tab: '高级设置', key: 'advance' },
    ],
  },
];

export default function SystemConfig() {
  const tabMap = {
    siteInfo: <SiteInfo />,
    customizing: <Customizing />,
    backup: <Backup />,
    user: <User />,
    img: <ImgTab />,
    waline: <WalineTab />,
    ai: <AiTab />,
    caddy: <Caddy />,
    advance: <Advance />,
    migrate: <Migrate />,
    token: <Token />,
  };
  const [tab, setTab] = useTab('siteInfo', 'tab');
  const [isCompact, setIsCompact] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 960 : false,
  );

  useEffect(() => {
    const onResize = () => setIsCompact(window.innerWidth < 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const currentKey = tabMap[tab] ? tab : 'siteInfo';

  return (
    <PageContainer
      title={null}
      extra={null}
      header={{ title: null, extra: null, ghost: true }}
      className={thinstyle.thinheader}
    >
      {isCompact ? (
        <div>
          <Card size="small" style={{ marginBottom: 12 }}>
            <Select
              style={{ width: '100%' }}
              value={currentKey}
              onChange={(val) => setTab(val)}
            >
              {SETTING_GROUPS.map((group) => (
                <Select.OptGroup key={group.title} label={group.title}>
                  {group.items.map((item) => (
                    <Select.Option key={item.key} value={item.key}>
                      {item.tab}
                    </Select.Option>
                  ))}
                </Select.OptGroup>
              ))}
            </Select>
          </Card>
          <div>{tabMap[currentKey]}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <Card
            bodyStyle={{ padding: '8px 0' }}
            style={{ width: 210, flexShrink: 0, position: 'sticky', top: 16 }}
          >
            <Menu
              mode="inline"
              selectedKeys={[currentKey]}
              style={{ borderRight: 0 }}
              onClick={({ key }) => setTab(String(key))}
            >
              {SETTING_GROUPS.map((group) => (
                <Menu.ItemGroup key={group.title} title={group.title}>
                  {group.items.map((item) => (
                    <Menu.Item key={item.key}>{item.tab}</Menu.Item>
                  ))}
                </Menu.ItemGroup>
              ))}
            </Menu>
          </Card>
          <div style={{ flex: 1, minWidth: 0 }}>{tabMap[currentKey]}</div>
        </div>
      )}
    </PageContainer>
  );
}
