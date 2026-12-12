import { getStaticSetting, updateStaticSetting } from '@/services/van-blog/api';
import {
  ProForm,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { Button, message, Modal } from 'antd';
import { useRef, useState } from 'react';

export default function () {
  const [storageType, setStorageType] = useState<any>('local');
  const [testingS3, setTestingS3] = useState(false);
  const formRef = useRef<any>();

  const handleTestS3 = async () => {
    setTestingS3(true);
    try {
      const vals = formRef.current?.getFieldsValue?.() || {};
      const token = window.localStorage.getItem('token') || '';
      const res = await fetch('/api/admin/img/test-s3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', token },
        body: JSON.stringify({
          s3Config: {
            endpoint: vals.s3Endpoint,
            region: vals.s3Region || 'auto',
            bucket: vals.s3Bucket,
            accessKeyId: vals.s3AccessKeyId,
            secretAccessKey: vals.s3SecretAccessKey,
            publicBaseUrl: vals.s3PublicBaseUrl,
            pathPrefix: vals.s3PathPrefix || 'vanblog',
            forcePathStyle: vals.s3ForcePathStyle !== false,
          },
        }),
      });
      const json = await res.json();
      if (json?.statusCode === 200 && json?.data?.ok) {
        message.success('S3 对象存储连接成功！');
      } else {
        message.error(json?.message || 'S3 连接测试失败');
      }
    } catch {
      message.error('S3 连接测试失败');
    } finally {
      setTestingS3(false);
    }
  };

  return (
    <>
      <ProForm
        formRef={formRef}
        grid={true}
        layout={'horizontal'}
        labelCol={{ span: 6 }}
        request={async () => {
          const { data } = await getStaticSetting();
          setStorageType(data?.storageType || 'local');
          if (!data) {
            return { storageType: 'local' };
          }
          const s3 = data?.s3Config || {};
          return {
            ...data,
            picgoConfig: JSON.stringify(data?.picgoConfig || '', null, 2),
            s3Endpoint: s3.endpoint || '',
            s3Region: s3.region || 'auto',
            s3Bucket: s3.bucket || '',
            s3AccessKeyId: s3.accessKeyId || '',
            s3SecretAccessKey: s3.secretAccessKey || '',
            s3PublicBaseUrl: s3.publicBaseUrl || '',
            s3PathPrefix: s3.pathPrefix || 'vanblog',
            s3ForcePathStyle: s3.forcePathStyle !== false,
          };
        }}
        syncToInitialValues={true}
        onFinish={async (data) => {
          if (location.hostname == 'blog-demo.mereith.com') {
            Modal.info({ title: '演示站禁止修改图床配置！' });
            return;
          }
          setStorageType(data?.storageType || 'local');
          let picgoConfig = null;
          let toUpload: any = { ...data };
          if (data?.storageType == 'picgo' && data?.picgoConfig != '') {
            try {
              picgoConfig = JSON.parse(data?.picgoConfig);
              toUpload = { ...data, picgoConfig };
            } catch {
              message.error('picgoConfig 格式错误，无法解析成 json');
              return;
            }
          }
          if (data?.storageType == 's3') {
            toUpload.s3Config = {
              endpoint: data.s3Endpoint,
              region: data.s3Region || 'auto',
              bucket: data.s3Bucket,
              accessKeyId: data.s3AccessKeyId,
              secretAccessKey: data.s3SecretAccessKey,
              publicBaseUrl: data.s3PublicBaseUrl,
              pathPrefix: data.s3PathPrefix || 'vanblog',
              forcePathStyle: data.s3ForcePathStyle !== false,
            };
          }
          await updateStaticSetting(toUpload);
          message.success('更新成功！');
        }}
      >
        <ProFormSelect
          fieldProps={{
            onChange: (target) => {
              setStorageType(target);
            },
          }}
          name="storageType"
          required
          label="存储策略"
          placeholder={'请选择存储策略'}
          valueEnum={{
            local: '本地存储',
            s3: '原生 S3 兼容存储 (R2 / S3 / MinIO / OSS)',
            picgo: 'PicGo 图床',
          }}
          tooltip={'支持本地存储、零依赖原生 S3 对象存储（支持删除同步）及 PicGo 插件'}
          rules={[{ required: true, message: '这是必填项' }]}
        />
        {storageType == 's3' && (
          <>
            <ProFormText
              name="s3Endpoint"
              label="S3 Endpoint"
              placeholder="例如 https://<account>.r2.cloudflarestorage.com 或 https://s3.amazonaws.com"
              rules={[{ required: true, message: '请填写 S3 Endpoint' }]}
            />
            <ProFormText
              name="s3Region"
              label="Region"
              placeholder="例如 auto / us-east-1 / ap-southeast-1"
            />
            <ProFormText
              name="s3Bucket"
              label="Bucket 名称"
              placeholder="your-bucket-name"
              rules={[{ required: true, message: '请填写 Bucket' }]}
            />
            <ProFormText
              name="s3AccessKeyId"
              label="Access Key ID"
              rules={[{ required: true, message: '请填写 Access Key ID' }]}
            />
            <ProFormText.Password
              name="s3SecretAccessKey"
              label="Secret Access Key"
              rules={[{ required: true, message: '请填写 Secret Access Key' }]}
            />
            <ProFormText
              name="s3PublicBaseUrl"
              label="公网访问域名（可选）"
              placeholder="例如 https://img.yourdomain.com（留空则使用 Endpoint + Bucket）"
            />
            <ProFormText
              name="s3PathPrefix"
              label="路径前缀"
              placeholder="默认 vanblog"
            />
            <ProFormSwitch
              name="s3ForcePathStyle"
              label="Path-Style 访问"
              tooltip="R2 / MinIO / RustFS 通常开启；虚拟主机域名桶可关闭"
            />
            <div style={{ marginLeft: '25%', marginBottom: 16 }}>
              <Button loading={testingS3} onClick={handleTestS3}>
                测试 S3 连接
              </Button>
            </div>
          </>
        )}
        {storageType == 'picgo' && (
          <>
            <ProFormTextArea
              name="picgoConfig"
              label={
                <a
                  href="https://vanblog.mereith.com/feature/basic/pic.html#%E5%A4%96%E7%BD%AE%E5%9B%BE%E5%BA%8A"
                  target={'_blank'}
                  rel="noreferrer"
                >
                  picgo 配置
                </a>
              }
              tooltip={'OSS 图床后端采用了 picgo'}
              placeholder="请输入 picgo 配置 (json)"
              fieldProps={{
                autoSize: {
                  minRows: 10,
                  maxRows: 30,
                },
              }}
            />
            <ProFormText
              name="picgoPlugins"
              label="自定义 picgo 插件"
              tooltip="请填写插件名（如 s3），多个请用英文逗号分隔"
              placeholder={'看不懂的话请忽略'}
            />
          </>
        )}
      </ProForm>
    </>
  );
}
