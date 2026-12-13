import { PageContainer } from '@ant-design/pro-layout';
import ProTable from '@ant-design/pro-table';
import {
  Button,
  Input,
  message,
  Modal,
  Popconfirm,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useRef, useState } from 'react';
import { history } from 'umi';
import { fetchAllMeta } from '@/services/van-blog/api';
import { useAdminLocale } from '@/utils/i18n';
import TipTitle from '../../components/TipTitle';

function getTokenHeader() {
  const token = window.localStorage.getItem('token') || '';
  return { token };
}

async function commentApi(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getTokenHeader(),
      ...(options.headers || {}),
    },
  });
  return res.json();
}

const STATUS_MAP = {
  approved: { text: '已通过', color: 'green' },
  waiting: { text: '待审核', color: 'orange' },
  spam: { text: '垃圾评论', color: 'red' },
};

export default function CommentManage() {
  const { t } = useAdminLocale();
  const actionRef = useRef();
  const [statusFilter, setStatusFilter] = useState('');
  const [stats, setStats] = useState({ total: 0, approved: 0, waiting: 0, spam: 0 });
  const [replyModal, setReplyModal] = useState({ visible: false, record: null });
  const [replyText, setReplyText] = useState('');
  const [migrating, setMigrating] = useState(false);

  const handleUpdate = async (id, patch, okMsg = '操作成功') => {
    const res = await commentApi(`/api/admin/comment/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    if (res?.statusCode === 200) {
      message.success(okMsg);
      actionRef.current?.reload();
    } else {
      message.error(res?.message || '操作失败');
    }
  };

  const handleDelete = async (id) => {
    const res = await commentApi(`/api/admin/comment/${id}`, {
      method: 'DELETE',
    });
    if (res?.statusCode === 200) {
      message.success('已删除');
      actionRef.current?.reload();
    } else {
      message.error(res?.message || '删除失败');
    }
  };

  const handleReplySubmit = async () => {
    if (!replyText.trim() || !replyModal.record) {
      message.warning('请输入回复内容');
      return;
    }
    const res = await commentApi(`/api/admin/comment/${replyModal.record.id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ comment: replyText }),
    });
    if (res?.statusCode === 200) {
      message.success('回复成功');
      setReplyModal({ visible: false, record: null });
      setReplyText('');
      actionRef.current?.reload();
    } else {
      message.error(res?.message || '回复失败');
    }
  };

  const handleMigrateWaline = async () => {
    setMigrating(true);
    try {
      const res = await commentApi('/api/admin/comment/migrate-waline', {
        method: 'POST',
      });
      if (res?.statusCode === 200) {
        message.success(
          `迁移完成：导入 ${res.data?.imported || 0} 条，跳过 ${res.data?.skipped || 0} 条`,
        );
        actionRef.current?.reload();
      } else {
        message.error(res?.message || '迁移失败');
      }
    } finally {
      setMigrating(false);
    }
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      search: false,
    },
    {
      title: '评论者',
      dataIndex: 'nick',
      width: 160,
      render: (_, record) => (
        <div>
          <Space size={4}>
            <strong>{record.nick}</strong>
            {record.isAdmin && <Tag color="blue">博主</Tag>}
            {record.sticky && <Tag color="gold">置顶</Tag>}
          </Space>
          {record.mail && (
            <div style={{ fontSize: 12, color: '#888' }}>{record.mail}</div>
          )}
        </div>
      ),
    },
    {
      title: '评论内容',
      dataIndex: 'keyword',
      render: (_, record) => (
        <div style={{ maxWidth: 420 }}>
          <Typography.Paragraph
            ellipsis={{ rows: 3, expandable: true }}
            style={{ marginBottom: 4 }}
          >
            {record.rawComment || record.comment}
          </Typography.Paragraph>
          <div style={{ fontSize: 12, color: '#888' }}>
            页面：{record.url} · 👍 {record.like || 0}
          </div>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      valueType: 'select',
      valueEnum: {
        approved: { text: '已通过' },
        waiting: { text: '待审核' },
        spam: { text: '垃圾评论' },
      },
      render: (_, record) => {
        const info = STATUS_MAP[record.status] || { text: record.status, color: 'default' };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      width: 160,
      search: false,
      valueType: 'dateTime',
    },
    {
      title: '操作',
      valueType: 'option',
      width: 240,
      render: (_, record) => [
        <Button
          key="reply"
          type="link"
          size="small"
          style={{ padding: 0 }}
          onClick={() => {
            setReplyModal({ visible: true, record });
            setReplyText('');
          }}
        >
          回复
        </Button>,
        record.status !== 'approved' && (
          <Button
            key="approve"
            type="link"
            size="small"
            style={{ padding: 0 }}
            onClick={() => handleUpdate(record.id, { status: 'approved' }, '已通过')}
          >
            通过
          </Button>
        ),
        record.status !== 'spam' && (
          <Button
            key="spam"
            type="link"
            size="small"
            style={{ padding: 0 }}
            onClick={() => handleUpdate(record.id, { status: 'spam' }, '已标记为垃圾评论')}
          >
            标垃圾
          </Button>
        ),
        <Button
          key="sticky"
          type="link"
          size="small"
          style={{ padding: 0 }}
          onClick={() =>
            handleUpdate(
              record.id,
              { sticky: !record.sticky },
              record.sticky ? '已取消置顶' : '已置顶',
            )
          }
        >
          {record.sticky ? '取消置顶' : '置顶'}
        </Button>,
        <Popconfirm
          key="delete"
          title="确定删除该评论（及其子回复）吗？"
          onConfirm={() => handleDelete(record.id)}
        >
          <Button type="link" size="small" danger style={{ padding: 0 }}>
            删除
          </Button>
        </Popconfirm>,
      ],
    },
  ];

  return (
    <PageContainer
      title={<TipTitle title={t('commentTitle')} tip={t('commentTip')} />}
      extra={
        <Space>
          <Button
            loading={migrating}
            onClick={handleMigrateWaline}
          >
            {t('commentMigrate')}
          </Button>
          <Button
            type="primary"
            onClick={() => {
              history.push('/site/setting?tab=waline');
            }}
          >
            {t('tabWaline')}
          </Button>
        </Space>
      }
    >
      <ProTable
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        headerTitle={
          <Space>
            <Button
              size="small"
              type={statusFilter === '' ? 'primary' : 'default'}
              onClick={() => {
                setStatusFilter('');
                actionRef.current?.reload();
              }}
            >
              {t('commentAll')} ({stats.total})
            </Button>
            <Button
              size="small"
              type={statusFilter === 'approved' ? 'primary' : 'default'}
              onClick={() => {
                setStatusFilter('approved');
                actionRef.current?.reload();
              }}
            >
              {t('commentApproved')} ({stats.approved})
            </Button>
            <Button
              size="small"
              type={statusFilter === 'waiting' ? 'primary' : 'default'}
              onClick={() => {
                setStatusFilter('waiting');
                actionRef.current?.reload();
              }}
            >
              {t('commentWaiting')} ({stats.waiting})
            </Button>
            <Button
              size="small"
              type={statusFilter === 'spam' ? 'primary' : 'default'}
              onClick={() => {
                setStatusFilter('spam');
                actionRef.current?.reload();
              }}
            >
              {t('commentSpam')} ({stats.spam})
            </Button>
          </Space>
        }
        request={async (params) => {
          const qs = new URLSearchParams({
            page: String(params.current || 1),
            pageSize: String(params.pageSize || 20),
          });
          const activeStatus = params.status || statusFilter;
          if (activeStatus) qs.set('status', activeStatus);
          if (params.keyword) qs.set('keyword', params.keyword);
          if (params.nick) qs.set('keyword', params.nick);
          const res = await commentApi(`/api/admin/comment?${qs.toString()}`);
          if (res?.data?.stats) setStats(res.data.stats);
          return {
            data: res?.data?.data || [],
            total: res?.data?.total || 0,
            success: res?.statusCode === 200,
          };
        }}
        pagination={{ pageSize: 20 }}
      />

      <Modal
        title={replyModal.record ? `回复 @${replyModal.record.nick}` : '回复评论'}
        visible={replyModal.visible}
        onOk={handleReplySubmit}
        onCancel={() => setReplyModal({ visible: false, record: null })}
        okText="发送回复"
      >
        {replyModal.record && (
          <div style={{ marginBottom: 12, color: '#666', fontSize: 13 }}>
            原评论：{replyModal.record.rawComment || replyModal.record.comment}
          </div>
        )}
        <Input.TextArea
          rows={4}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="输入回复内容（支持 Markdown）..."
        />
      </Modal>
    </PageContainer>
  );
}
