import { Button, Drawer, Empty, List, message, Modal, Popconfirm, Space, Tag } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import moment from 'moment';

export default function RevisionDrawer({ visible, onClose, targetType, targetId, onRestored }) {
  const [loading, setLoading] = useState(false);
  const [revisions, setRevisions] = useState([]);
  const [previewItem, setPreviewItem] = useState(null);

  const loadRevisions = useCallback(async () => {
    if (!visible || !targetId) return;
    setLoading(true);
    try {
      const token = window.localStorage.getItem('token') || '';
      const res = await fetch(
        `/api/admin/revision?targetType=${encodeURIComponent(targetType)}&targetId=${targetId}`,
        { headers: { token } },
      );
      const json = await res.json();
      setRevisions(Array.isArray(json?.data) ? json.data : []);
    } finally {
      setLoading(false);
    }
  }, [visible, targetType, targetId]);

  useEffect(() => {
    loadRevisions();
  }, [loadRevisions]);

  const handleRestore = async (rev) => {
    const token = window.localStorage.getItem('token') || '';
    const res = await fetch(`/api/admin/revision/${rev.id}/restore`, {
      method: 'POST',
      headers: { token },
    });
    const json = await res.json();
    if (json?.statusCode === 200) {
      message.success(`已恢复到版本 #${rev.id}`);
      onRestored?.(json.data);
      onClose();
    } else {
      message.error(json?.message || '恢复失败');
    }
  };

  return (
    <>
      <Drawer
        title="历史版本管理"
        placement="right"
        width={520}
        visible={visible}
        onClose={onClose}
        extra={
          <Button size="small" onClick={loadRevisions} loading={loading}>
            刷新
          </Button>
        }
      >
        {revisions.length === 0 ? (
          <Empty description="暂无历史版本（每次编辑保存或 AI 润色前会自动创建快照）" />
        ) : (
          <List
            loading={loading}
            dataSource={revisions}
            renderItem={(item) => (
              <List.Item
                actions={[
                  <a key="preview" onClick={() => setPreviewItem(item)}>
                    预览
                  </a>,
                  <Popconfirm
                    key="restore"
                    title={`确定恢复到版本 #${item.id} 吗？当前内容也会自动备份。`}
                    onConfirm={() => handleRestore(item)}
                  >
                    <a>恢复</a>
                  </Popconfirm>,
                ]}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <Tag color="blue">#{item.id}</Tag>
                      <span>{item.summary || '自动保存'}</span>
                    </Space>
                  }
                  description={
                    <div style={{ fontSize: 12 }}>
                      <div>标题：{item.title}</div>
                      <div>
                        时间：{moment(item.createdAt).format('YYYY-MM-DD HH:mm:ss')} · 字数：
                        {(item.content || '').length}
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Drawer>

      <Modal
        title={previewItem ? `版本 #${previewItem.id} 预览 - ${previewItem.title}` : '预览'}
        visible={Boolean(previewItem)}
        width={720}
        footer={null}
        onCancel={() => setPreviewItem(null)}
      >
        <pre
          style={{
            maxHeight: 460,
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            background: '#f5f5f5',
            padding: 12,
            borderRadius: 4,
            fontSize: 13,
          }}
        >
          {previewItem?.content || ''}
        </pre>
      </Modal>
    </>
  );
}
