import { PageContainer } from '@ant-design/pro-layout';
import ProTable from '@ant-design/pro-table';
import { Button, Form, Input, message, Modal, Popconfirm, Space, Tag } from 'antd';
import { useRef, useState } from 'react';
import { history } from 'umi';
import { createDraft } from '@/services/van-blog/api';
import TipTitle from '../../components/TipTitle';

async function templateApi(url, options = {}) {
  const token = window.localStorage.getItem('token') || '';
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', token, ...(options.headers || {}) },
  });
  return res.json();
}

export default function TemplateManage() {
  const actionRef = useRef();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const openNew = () => {
    setEditing(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      tagsText: (record.tags || []).join(', '),
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const tags = String(values.tagsText || '')
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const body = {
      name: values.name,
      description: values.description || '',
      titleTemplate: values.titleTemplate || '',
      category: values.category || '',
      tags,
      content: values.content || '',
    };
    const res = editing
      ? await templateApi(`/api/admin/template/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        })
      : await templateApi('/api/admin/template', {
          method: 'POST',
          body: JSON.stringify(body),
        });
    if (res?.statusCode === 200) {
      message.success(editing ? '模板已更新' : '模板已创建');
      setModalVisible(false);
      actionRef.current?.reload();
    } else {
      message.error(res?.message || '保存失败');
    }
  };

  const handleUseTemplate = async (record) => {
    try {
      const { data } = await createDraft({
        title: record.titleTemplate || `${record.name} - 新草稿`,
        content: record.content || '',
        category: record.category || '默认分类',
        tags: record.tags || [],
      });
      if (data?.id) {
        message.success('已基于模板创建草稿');
        history.push(`/editor?type=draft&id=${data.id}`);
      }
    } catch {
      message.error('创建草稿失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '模板名称', dataIndex: 'name', width: 180 },
    { title: '默认分类', dataIndex: 'category', width: 120 },
    {
      title: '默认标签',
      dataIndex: 'tags',
      render: (_, r) => (r.tags || []).map((t) => <Tag key={t}>{t}</Tag>),
    },
    { title: '描述', dataIndex: 'description', ellipsis: true },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) => [
        <a key="use" onClick={() => handleUseTemplate(record)}>
          用此模板写草稿
        </a>,
        <a key="edit" onClick={() => openEdit(record)}>
          编辑
        </a>,
        <Popconfirm
          key="del"
          title="确定删除该模板吗？"
          onConfirm={async () => {
            await templateApi(`/api/admin/template/${record.id}`, { method: 'DELETE' });
            message.success('已删除');
            actionRef.current?.reload();
          }}
        >
          <a style={{ color: '#ff4d4f' }}>删除</a>
        </Popconfirm>,
      ],
    },
  ];

  return (
    <PageContainer
      title={<TipTitle title="文章模板" tip="预设常用文章结构（如周报、技术评测、读书笔记），一键生成草稿" />}
      extra={
        <Button type="primary" onClick={openNew}>
          新建模板
        </Button>
      }
    >
      <ProTable
        actionRef={actionRef}
        rowKey="id"
        search={false}
        columns={columns}
        request={async () => {
          const res = await templateApi('/api/admin/template');
          return { data: res?.data || [], success: true };
        }}
      />
      <Modal
        title={editing ? '编辑模板' : '新建文章模板'}
        visible={modalVisible}
        width={680}
        onOk={handleSave}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="模板名称" rules={[{ required: true }]}>
            <Input placeholder="例如：每周技术总结模板" />
          </Form.Item>
          <Form.Item name="description" label="简介">
            <Input />
          </Form.Item>
          <Form.Item name="titleTemplate" label="默认标题模板">
            <Input placeholder="例如：周报 #XX：" />
          </Form.Item>
          <Form.Item name="category" label="默认分类">
            <Input placeholder="例如：技术" />
          </Form.Item>
          <Form.Item name="tagsText" label="默认标签（逗号分隔）">
            <Input placeholder="周报, 总结" />
          </Form.Item>
          <Form.Item name="content" label="Markdown 正文模板" rules={[{ required: true }]}>
            <Input.TextArea rows={10} placeholder="## 背景\n\n<!-- more -->\n\n## 正文" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
