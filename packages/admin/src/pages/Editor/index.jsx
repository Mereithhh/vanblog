import Editor from '@/components/Editor';
import AiPolishDrawer from '@/components/Editor/AiPolishDrawer';
import RevisionDrawer from '@/components/Editor/RevisionDrawer';
import EditorProfileModal from '@/components/EditorProfileModal';
import PublishDraftModal from '@/components/PublishDraftModal';
import Tags from '@/components/Tags';
import UpdateModal from '@/components/UpdateModal';
import { SaveTip } from '@/components/SaveTip';
import {
  deleteArticle,
  deleteDraft,
  getAbout,
  getArticleById,
  getDraftById,
  updateAbout,
  updateArticle,
  updateDraft,
} from '@/services/van-blog/api';
import { getPathname } from '@/services/van-blog/getPathname';
import { parseMarkdownFile, parseObjToMarkdown } from '@/services/van-blog/parseMarkdownFile';
import { useCacheState } from '@/services/van-blog/useCacheState';
import { handleEditorHotkey } from '@/services/van-blog/editableKeyboard';
import { DownOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-layout';
import { Button, Dropdown, Input, Menu, message, Modal, Space, Tag, Upload } from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { history } from 'umi';
import moment from 'moment';

function parseDocId(id) {
  if (id === undefined || id === null || id === '') {
    return null;
  }
  const parsed = Number(id);
  return Number.isInteger(parsed) ? parsed : null;
}

export default function () {
  const [value, setValue] = useState('');
  const [currObj, setCurrObj] = useState({});
  const [loading, setLoading] = useState(true);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [aiDrawerVisible, setAiDrawerVisible] = useState(false);
  const [revisionDrawerVisible, setRevisionDrawerVisible] = useState(false);
  const [editorConfig, setEditorConfig] = useCacheState(
    { afterSave: 'stay', useLocalCache: 'close', softLineBreaks: 'close' },
    'editorConfig',
  );
  const type = history.location.query?.type || 'article';
  const getCacheKey = () => `${type}-${history.location.query?.id || '0'}`;

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [currObj, value, type]);
  const onKeyDown = (ev) => {
    // Ctrl/Cmd+S saves. Edit keys reach title/form fields (#233, #390, #470).
    handleEditorHotkey(ev, handleSave);
  };

  const typeMap = {
    article: '文章',
    draft: '草稿',
    about: '关于',
  };
  const fetchData = useCallback(
    async (noMessage) => {
      setLoading(true);

      const type = history.location.query?.type || 'article';
      const id = parseDocId(history.location.query?.id);
      try {
      const cacheString = window.localStorage.getItem(getCacheKey());
      let cacheObj = {};
      try {
        cacheObj = JSON.parse(cacheString || '{}');
      } catch (err) {
        window.localStorage.removeItem(getCacheKey());
      }
      const checkCache = (data) => {
        const clear = () => {
          window.localStorage.removeItem(getCacheKey());
        };
        if (editorConfig?.useLocalCache == 'close') {
          clear();
          return false;
        }
        if (!cacheObj || !cacheObj?.content) {
          clear();
          return false;
        }
        if (cacheObj?.content == data?.content) {
          clear();
          return false;
        }
        const updatedAt = data?.updatedAt;
        if (!updatedAt) {
          clear();
          return false;
        }
        const cacheTime = cacheObj?.time;
        if (moment(updatedAt).isAfter(cacheTime)) {
          clear();
          return false;
        } else {
          console.log('[缓存检查] 本地缓存时间晚于服务器更新时间，使用缓存');
          return cacheObj?.content;
        }
      };

      if (type == 'about') {
        const { data } = await getAbout();
        const cache = checkCache(data);
        if (cache) {
          if (!noMessage) {
            message.success('从缓存中恢复状态！');
          }
          setValue(cache);
        } else {
          setValue(data?.content || '');
        }
        document.title = `关于 - VanBlog 编辑器`;
        setCurrObj(data);
      }
      if (type == 'article' && id) {
        const { data } = await getArticleById(id);
        const cache = checkCache(data);
        if (cache) {
          setValue(cache);
          if (!noMessage) {
            message.success('从缓存中恢复状态！');
          }
        } else if (data) {
          setValue(data.content || '');
        } else {
          message.error('未找到文章，已保留当前编辑内容以免覆盖');
          setLoading(false);
          return;
        }
        document.title = `${data?.title || ''} - VanBlog 编辑器`;
        setCurrObj(data);
      }
      if (type == 'draft' && id) {
        const { data } = await getDraftById(id);
        const cache = checkCache(data);
        if (cache) {
          if (!noMessage) {
            message.success('从缓存中恢复状态！');
          }
          setValue(cache);
        } else if (data) {
          setValue(data.content || '');
        } else {
          message.error('未找到草稿，已保留当前编辑内容以免覆盖');
          setLoading(false);
          return;
        }
        setCurrObj(data);
        document.title = `${data?.title || ''} - VanBlog 编辑器`;
      }
      if ((type == 'article' || type == 'draft') && !id) {
        message.error('无效的文档 ID，无法加载');
      }
      } catch (err) {
        message.error('加载文档失败，已保留当前内容以免覆盖');
      } finally {
        setLoading(false);
      }
    },
    [history, setLoading, setValue, type],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    // 进入默认收起侧边栏
    const el = document.querySelector('.ant-pro-sider-collapsed-button');
    if (el && el.style.paddingLeft != '') {
      el.click();
    }
  }, []);

  const saveFn = async () => {
    const v = value;
    const docId = parseDocId(currObj?.id) ?? parseDocId(history.location.query?.id);
    setLoading(true);
    try {
      if (type == 'article') {
        if (docId == null) {
          message.error('无法保存：缺少有效的文章 ID');
          return;
        }
        await updateArticle(docId, { content: v });
        await fetchData();
        message.success('保存成功！');
      } else if (type == 'draft') {
        if (docId == null) {
          message.error('无法保存：缺少有效的草稿 ID');
          return;
        }
        await updateDraft(docId, { content: v });
        await fetchData();
        message.success('保存成功！');
      } else if (type == 'about') {
        await updateAbout({ content: v });
        await fetchData();
        message.success('保存成功！');
      }
      if (editorConfig.afterSave && editorConfig.afterSave == 'goBack') {
        history.go(-1);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (location.hostname == 'blog-demo.mereith.com' && type != 'draft') {
      Modal.info({
        title: '演示站禁止修改此信息！',
        content: '本来是可以的，但有个人在演示站首页放黄色信息，所以关了这个权限了。',
      });
      return;
    }
    // 先检查一下有没有 more .
    let hasMore = true;
    if (['article', 'draft'].includes(history.location.query?.type)) {
      if (!value?.includes('<!-- more -->')) {
        hasMore = false;
      }
    }
    let hasTags =
      ['article', 'draft'].includes(history.location.query?.type) &&
      currObj?.tags &&
      currObj.tags.length > 0;
    if (history.location.query?.type == 'about') {
      hasTags = true;
    }
    Modal.confirm({
      title: `确定保存吗？${hasTags ? '' : '此文章还没设置标签呢'}`,
      content: hasMore ? undefined : (
        <div style={{ marginTop: 8 }}>
          <p>缺少完整的 more 标记！</p>
          <p>这可能会造成阅读全文前的图片语句被截断从而无法正常显示！</p>
          <p>默认将截取指定的字符数量作为阅读全文前的内容。</p>
          <p>
            您可以点击编辑器工具栏最后第一个按钮在合适的地方插入标记。
            <a
              target={'_blank'}
              rel="noreferrer"
              href="https://vanblog.mereith.com/feature/basic/editor.html#%E4%B8%80%E9%94%AE%E6%8F%92%E5%85%A5-more-%E6%A0%87%E8%AE%B0"
            >
              相关文档
            </a>
          </p>
          <img src="/more.png" alt="more" width={200}></img>
        </div>
      ),
      onOk: saveFn,
    });
  };
  const handleExport = async () => {
    const md = parseObjToMarkdown(currObj);
    const data = new Blob([md]);
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currObj?.title || '关于'}.md`;
    link.click();
  };
  const handleImport = async (file) => {
    setLoading(true);
    try {
      const { content } = await parseMarkdownFile(file);
      Modal.confirm({
        title: '确认内容',
        content: <Input.TextArea value={content} autoSize={{ maxRows: 10, minRows: 5 }} />,
        onOk: () => {
          setValue(content);
          message.success('导入成功！');
        },
      });
    } catch (err) {
      message.error('导入失败！请检查文件格式！');
    }
    setLoading(false);
  };
  const actionMenu = (
    <Menu
      items={[
        {
          key: 'resetBtn',
          label: '重置',
          onClick: () => {
            setValue(currObj?.content || '');
            message.success('重置为初始值成功！');
          },
        },
        type != 'about'
          ? {
              key: 'updateModalBtn',
              label: '修改信息',
              onClick: () => {
                setUpdateModalVisible(true);
              },
            }
          : null,
        type == 'draft'
          ? {
              key: 'publishBtn',
              label: (
                <PublishDraftModal
                  title={currObj?.title}
                  key="publishModal1"
                  id={currObj?.id}
                  trigger={<a key={'publishBtn' + currObj?.id}>发布草稿</a>}
                  onFinish={() => {
                    history.push(`/article`);
                  }}
                />
              ),
            }
          : null,
        {
          key: 'importBtn',
          label: '导入内容',
          onClick: () => {
            const el = document.querySelector('#importBtn');
            if (el) {
              el.click();
            }
          },
        },
        {
          key: 'exportBtn',
          label: `导出${typeMap[type]}`,
          onClick: handleExport,
        },
        type != 'draft'
          ? {
              key: 'viewFE',
              label: `查看前台`,
              onClick: () => {
                let url = '';
                if (type == 'article') {
                  if (currObj.hidden) {
                    Modal.confirm({
                      title: '此文章为隐藏文章！',
                      content: (
                        <div>
                          <p>
                            隐藏文章在未开启通过 URL 访问的情况下（默认关闭），会出现 404 页面！
                          </p>
                          <p>
                            您可以在{' '}
                            <a
                              onClick={() => {
                                history.push('/site/setting?subTab=layout');
                              }}
                            >
                              布局配置
                            </a>{' '}
                            中修改此项。
                          </p>
                        </div>
                      ),
                      onOk: () => {
                        window.open(`/post/${getPathname(currObj)}`, '_blank');
                        return true;
                      },
                      okText: '仍然访问',
                      cancelText: '返回',
                    });
                    return;
                  }
                  url = `/post/${getPathname(currObj)}`;
                } else {
                  url = '/about';
                }
                window.open(url, '_blank');
              },
            }
          : undefined,
        type != 'about'
          ? {
              key: 'deleteBtn',
              label: `删除${typeMap[type]}`,
              onClick: () => {
                Modal.confirm({
                  title: `确定删除 “${currObj.title}” 吗？`,
                  onOk: async () => {
                    if (location.hostname == 'blog-demo.mereith.com' && type == 'article') {
                      if ([28, 29].includes(currObj.id)) {
                        message.warn('演示站禁止删除此文章！');
                        return false;
                      }
                    }
                    if (type == 'article') {
                      await deleteArticle(currObj.id);
                      message.success('删除文章成功！返回列表页！');
                      history.push('/article');
                    } else if (type == 'draft') {
                      await deleteDraft(currObj.id);
                      message.success('删除草稿成功！返回列表页！');
                      history.push('/draft');
                    }
                  },
                });
              },
            }
          : undefined,
        {
          key: 'settingBtn',
          label: (
            <EditorProfileModal
              value={editorConfig}
              setValue={setEditorConfig}
              trigger={<a key={'editerConfigBtn'}>偏好设置</a>}
            />
          ),
        },
        {
          key: 'clearCacheBtn',
          label: '清理缓存',
          onClick: () => {
            Modal.confirm({
              title: '清理实时保存缓存',
              content:
                '确定清理当前内容的实时保存缓存吗？清理后未保存的内容将会丢失，编辑器内容将重置为服务端返回的最新数据。',
              okText: '确认清理',
              cancelText: '返回',
              onOk: () => {
                window.localStorage.removeItem(getCacheKey());
                setValue(currObj?.content || '');
                message.success('清除实时保存缓存成功！已重置为服务端返回数据');
              },
            });
          },
        },
        {
          key: 'helpBtn',
          label: '帮助文档',
          onClick: () => {
            window.open('https://vanblog.mereith.com/feature/basic/editor.html', '_blank');
          },
        },
      ]}
    ></Menu>
  );
  return (
    <PageContainer
      className="editor-full"
      style={{ overflow: 'hidden' }}
      header={{
        title: (
          <Space>
            <span title={type == 'about' ? '关于' : currObj?.title}>
              {type == 'about' ? '关于' : currObj?.title}
            </span>
            {type != 'about' && (
              <>
                <Tag color="green">{typeMap[type] || '-'}</Tag>
                <Tag color="blue">{currObj?.category || '-'}</Tag>
                <Tags tags={currObj?.tags} />
              </>
            )}
          </Space>
        ),
        extra: [
          <Button key="extraSaveBtn" type="primary" onClick={handleSave}>
            {<SaveTip />}
          </Button>,
          <Button key="aiPolishBtn" onClick={() => setAiDrawerVisible(true)}>
            AI 润色
          </Button>,
          type != 'about' && (
            <Button key="revisionBtn" onClick={() => setRevisionDrawerVisible(true)}>
              历史版本
            </Button>
          ),
          <Button
            key="backBtn"
            onClick={() => {
              history.go(-1);
            }}
          >
            返回
          </Button>,
          <Dropdown key="moreAction" overlay={actionMenu} trigger={['click']}>
            <Button size="middle">
              操作
              <DownOutlined />
            </Button>
          </Dropdown>,
        ],
        breadcrumb: {},
      }}
      footer={null}
    >
      {type != 'about' && (
        <UpdateModal
          visible={updateModalVisible}
          onVisibleChange={setUpdateModalVisible}
          onFinish={() => {
            fetchData(true);
          }}
          type={type}
          currObj={currObj}
          setLoading={setLoading}
        />
      )}
      <AiPolishDrawer
        visible={aiDrawerVisible}
        onClose={() => setAiDrawerVisible(false)}
        title={currObj?.title || ''}
        content={value}
        targetType={type}
        targetId={currObj?.id}
        onApplyContent={(nextVal) => setValue(nextVal)}
        onInsertPrefix={(prefix) => setValue(`${prefix}${value || ''}`)}
      />
      {type != 'about' && (
        <RevisionDrawer
          visible={revisionDrawerVisible}
          onClose={() => setRevisionDrawerVisible(false)}
          targetType={type}
          targetId={currObj?.id}
          onRestored={(restored) => {
            if (restored?.content !== undefined) {
              setValue(restored.content);
            }
            fetchData(true);
          }}
        />
      )}
      <div style={{ height: '100%' }}>
        <div style={{ height: '0' }}>
          <Upload
            showUploadList={false}
            multiple={false}
            accept={'.md'}
            beforeUpload={handleImport}
            style={{ display: 'none', height: 0 }}
          >
            <a key="importBtn" type="link" style={{ display: 'none' }} id="importBtn">
              导入内容
            </a>
          </Upload>
        </div>
        <Editor
          loading={loading}
          setLoading={setLoading}
          value={value}
          softLineBreaks={editorConfig?.softLineBreaks || 'close'}
          onChange={(val) => {
            setValue(val);
            if (editorConfig?.useLocalCache && editorConfig?.useLocalCache == 'open') {
              window.localStorage.setItem(
                getCacheKey(),
                JSON.stringify({
                  content: val,
                  time: new Date().valueOf(),
                }),
              );
            }
          }}
        />
      </div>
    </PageContainer>
  );
}
