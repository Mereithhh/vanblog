import { BadRequestException } from '@nestjs/common';
import axios from 'axios';

// Never include the URL (which may carry a token) or the response body in errors.
export async function postNotificationWebhook(url: string, payload: object) {
  if (!url || !/^https?:\/\//i.test(url)) {
    throw new BadRequestException('请填写并保存有效的 HTTP 或 HTTPS Webhook 地址');
  }
  try {
    await axios.post(url, payload, { timeout: 5000, maxRedirects: 0 });
  } catch (err) {
    const status = err.response?.status;
    throw new BadRequestException(
      status
        ? `Webhook 返回 HTTP ${status}，请检查接收地址和权限`
        : '无法连接 Webhook，请检查地址和服务器网络',
    );
  }
}
