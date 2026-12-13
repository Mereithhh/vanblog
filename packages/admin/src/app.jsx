import Footer from '@/components/Footer';
import LocaleButton from '@/components/LocaleButton';
import { useAdminLocale } from '@/utils/i18n';
import { HomeOutlined, LogoutOutlined, ProjectOutlined } from '@ant-design/icons';
import { PageLoading, SettingDrawer } from '@ant-design/pro-layout';
import { ConfigProvider, message, Modal, notification } from 'antd';
import enUS from 'antd/es/locale/en_US';
import zhCN from 'antd/es/locale/zh_CN';
import zhTW from 'antd/es/locale/zh_TW';
import moment from 'moment';
import React from 'react';
import { history, Link } from 'umi';
import defaultSettings from '../config/defaultSettings';
import LogoutButton from './components/LogoutButton';
import ThemeButton from './components/ThemeButton';
import { fetchAllMeta } from './services/van-blog/api';
import { checkUrl } from './services/van-blog/checkUrl';
import {
  adaptAdminResponse,
  handleAdminRequestError,
} from './services/van-blog/requestError';
import { beforeSwitchTheme, getInitTheme, mapTheme } from './services/van-blog/theme';
const ANTD_LOCALES = {
  'zh-CN': zhCN,
  en: enUS,
  'zh-TW': zhTW,
};

function AdminLocaleRoot({ children }) {
  const { locale } = useAdminLocale();
  return <ConfigProvider locale={ANTD_LOCALES[locale] || zhCN}>{children}</ConfigProvider>;
}

function LocalizedLabel({ id }) {
  const { t } = useAdminLocale();
  return <span>{t(id)}</span>;
}

function TranslatedMenuText({ name }) {
  const { translateMenu } = useAdminLocale();
  return <span>{translateMenu(name)}</span>;
}

export function rootContainer(container) {
  return React.createElement(AdminLocaleRoot, null, container);
}

const isDev = process.env.UMI_ENV === 'dev';
const loginPath = '/user/login';
/** 获取用户信息比较慢的时候会展示一个 loading */

export const initialStateConfig = {
  loading: <PageLoading />,
};
/**
 * @see  https://umijs.org/zh-CN/plugins/plugin-initial-state
 * */
export async function getInitialState() {
  const fetchInitData = async (option) => {
    try {
      const msg = await fetchAllMeta(option);
      if (msg.statusCode == 233) {
        history.push('/init');
        return msg.data || {};
      } else if (history.location.pathname == '/init' && msg.statusCode == 200) {
        history.push('/');
      }
      return msg.data;
    } catch (error) {
      // console.log('fet init data error', error);
      history.push(loginPath);
      return {};
    }
  }; // 如果不是登录页面，执行
  let option = {};
  if (
    history.location.pathname == loginPath ||
    history.location.pathname == '/init' ||
    !localStorage.getItem('token')
  ) {
    option.skipErrorHandler = true;
  }
  const initData = await fetchInitData(option);

  const { latestVersion, updatedAt, baseUrl, allowDomains, version } = initData;

  if (baseUrl && !checkUrl(baseUrl)) {
    Modal.warn({
      title: '网站 URL 不合法',
      content: (
        <div>
          <p>
            您在站点设置中填写的“网站 URL”不合法，这将导致一些奇怪的问题（比如生成的 RSS
            订阅源错误等）
          </p>
          <p>网站 URL 需包含完整的协议。</p>
          <p>例如： https://blog-demo.mereith.com</p>
          <a
            onClick={() => {
              history.push('/site/setting?siteInfoTab=basic');
              return true;
            }}
          >
            前往修改
          </a>
        </div>
      ),
    });
  }
  // 来一个横幅提示
  if (version && latestVersion && version != 'dev') {
    if (version >= latestVersion) {
    } else {
      const skipVersion = localStorage.getItem('skipVersion');
      if (skipVersion != latestVersion) {
        // 老的
        notification.info({
          duration: 3000,
          message: (
            <div>
              <p style={{ marginBottom: 4 }}>有新版本！</p>
              <p style={{ marginBottom: 4 }}>{`当前版本:\t${version}`}</p>
              <p style={{ marginBottom: 4 }}>{`最新版本:\t${latestVersion}`}</p>
              <p style={{ marginBottom: 4 }}>{`更新时间:\t${moment(updatedAt).format(
                'YYYY-MM-DD HH:mm:ss',
              )}`}</p>
              <p style={{ marginBottom: 4 }}>
                {`更新日志:\t`}
                <a
                  target={'_blank'}
                  href="https://vanblog.mereith.com/changelog.html"
                  rel="noreferrer"
                >
                  点击查看
                </a>
              </p>
              <p style={{ marginBottom: 4 }}>
                {`更新方法:\t`}
                <a
                  target={'_blank'}
                  href="https://vanblog.mereith.com/guide/update.html#%E5%8D%87%E7%BA%A7%E6%96%B9%E6%B3%95"
                  rel="noreferrer"
                >
                  点击查看
                </a>
              </p>
              <p style={{ marginBottom: 4 }}>
                升级后后台会自动检测新版资源并无感刷新，无需手动清理缓存。
              </p>
              <a
                onClick={() => {
                  window.localStorage.setItem('skipVersion', latestVersion);
                  message.success('跳过此版本成功！下次进入后台将不会触发此版本的升级提示');
                  const el = document.querySelector('.ant-notification-notice-close-x');
                  if (el) {
                    el.click();
                  }
                }}
              >
                跳过此版本
              </a>
            </div>
          ),
        });
      }
    }
  }
  // 暗色模式
  const theme = getInitTheme();
  const sysTheme = mapTheme(theme);
  return {
    fetchInitData,
    ...initData,
    settings: { ...defaultSettings, navTheme: sysTheme },
    theme,
  };
} // ProLayout 支持的api https://procomponents.ant.design/components/layout

const handleSizeChange = () => {
  const headerPoint = 768;
  const show = window.innerWidth > headerPoint ? false : true;
  if (show) {
    const el = document.querySelector('header.ant-layout-header');
    if (el) {
      el.style.display = 'block';
    }
    // console.log('show');
  } else {
    const el = document.querySelector('header.ant-layout-header');
    if (el) {
      el.style.display = 'none';
    }
    // console.log('hidden');
  }
};

window.onresize = handleSizeChange;

export const layout = ({ initialState, setInitialState }) => {
  handleSizeChange();
  return {
    menuItemRender: (menuItemProps, defaultDom) => {
      if (menuItemProps.isUrl || !menuItemProps.path) {
        return (
          <span>
            {menuItemProps.icon}
            <TranslatedMenuText name={menuItemProps.name} />
          </span>
        );
      }
      return (
        <Link to={menuItemProps.path}>
          <span className="ant-pro-menu-item">
            {menuItemProps.icon}
            <span className="ant-pro-menu-item-title">
              <TranslatedMenuText name={menuItemProps.name} />
            </span>
          </span>
        </Link>
      );
    },
    subMenuItemRender: (menuItemProps) => (
      <span className="ant-pro-menu-item">
        {menuItemProps.icon}
        <span className="ant-pro-menu-item-title">
          <TranslatedMenuText name={menuItemProps.name} />
        </span>
      </span>
    ),
    rightContentRender: () => {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <LocaleButton showText={false} />
          <ThemeButton showText={false} />
          <LogoutButton
            key="logoutRightContent"
            trigger={
              <a>
                <LogoutOutlined />
                <span style={{ marginLeft: 6 }}>
                  <LocalizedLabel id="logout" />
                </span>
              </a>
            }
          />
        </div>
      );
    },
    // disableContentMargin: true,
    footerRender: () => {
      // const { location } = history;
      // const disableArr = ['/editor', '/site/comment'];
      // if (disableArr.includes(location.pathname)) {
      //   return false;
      // }
      // 目前 footer 只有发 console.log 一个功能了。
      return <Footer />;
    },
    onPageChange: () => {
      const { location } = history; // 如果没有登录，重定向到 login
      if (location.pathname === '/init' && !initialState?.user) {
        return;
      }
      if (!initialState?.user && ![loginPath, '/user/restore'].includes(location.pathname)) {
        history.push(loginPath);
      }
      if (location.pathname == loginPath && Boolean(initialState?.user)) {
        history.push('/');
      }
    },
    links: [
      <a key="mainSiste" rel="noreferrer" target="_blank" href={'/'}>
        <HomeOutlined />
        <LocalizedLabel id="siteLink" />
      </a>,
      <Link key="AboutLink" to={'/about'}>
        <ProjectOutlined />
        <LocalizedLabel id="aboutLink" />
      </Link>,
      <LocaleButton key="localeBtn" showText={true} />,
      <ThemeButton key="themeBtn" showText={true} />,
      <LogoutButton
        key="logoutSider"
        trigger={
          <a>
            <LogoutOutlined />
            <LocalizedLabel id="logout" />
          </a>
        }
      />,
    ],

    // 自定义 403 页面
    // unAccessible: <div>unAccessible</div>,
    // 增加一个 loading 的状态
    childrenRender: (children, props) => {
      // if (initialState?.loading) return <PageLoading />;
      return (
        <>
          {children}
          {
            <SettingDrawer
              disableUrlParams
              enableDarkTheme
              // colorList={false}
              settings={initialState?.settings}
              // themeOnly={true}
              onSettingChange={(settings) => {
                const user = initialState?.user;
                const isCollaborator = user?.type && user?.type == 'collaborator';
                if (isCollaborator) {
                  settings.title = '协作模式';
                }
                if (settings.navTheme != initialState?.settings?.navTheme) {
                  // 切换了主题
                  beforeSwitchTheme(settings.navTheme);
                }
                setInitialState((preInitialState) => ({
                  ...preInitialState,
                  settings,
                }));
              }}
            />
          }
        </>
      );
    },
    ...initialState?.settings,
  };
};
export const request = {
  errorConfig: {
    adaptor: (resData) => {
      return adaptAdminResponse(resData, {
        pathname: history?.location?.pathname,
      });
    },
  },
  errorHandler: (error) => {
    handleAdminRequestError(error, {
      message,
      pathname: history?.location?.pathname,
    });
  },
  requestInterceptors: [
    (url, options) => {
      return {
        url: url,
        options: {
          ...options,
          interceptors: true,
          headers: {
            token: (() => {
              return window.localStorage.getItem('token') || 'null';
            })(),
          },
        },
      };
    },
  ],
  // responseInterceptors: [
  //   response => {
  //     if (response.statusCode === 233) {
  //       console.log("go to init!")
  //       // window.location.pathname = '/init'
  //       history.push('/init')
  //       return response
  //     } else {
  //       return response
  //     }

  //   }
  // ]
};
