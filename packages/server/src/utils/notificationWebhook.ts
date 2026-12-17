import { BadRequestException } from '@nestjs/common';
import axios from 'axios';

// Never include the URL (which may carry a token) or the response body in errors.
export async function postNotificationWebhook(url: string, payload: object) {
  if (!url || !/^https?:\/\//i.test(url)) {
    throw new BadRequestException('请填写并保存有效的 HTTP 或 HTTPS Webhook 地址');
  }
  try {
    const origin = new URL(url).origin;
    await axios.post(url, payload, {
      timeout: 5000,
      maxRedirects: 3,
      beforeRedirect(next, response) {
        // Preserve POST on canonical redirects, without forwarding comments to other origins.
        if (![307, 308].includes(response.statusCode) || new URL(next.href).origin !== origin) {
          throw new Error('Webhook redirect refused');
        }
      },
    });
  } catch (err) {
    if (err.code === 'ERR_FR_REDIRECTION_FAILURE' || err.code === 'ERR_FR_TOO_MANY_REDIRECTS') {
      throw new BadRequestException('Webhook 重定向失败，请填写最终接收地址');
    }
    const status = err.response?.status;
    throw new BadRequestException(
      status
        ? `Webhook 返回 HTTP ${status}，请检查接收地址和权限`
        : '无法连接 Webhook，请检查地址和服务器网络',
    );
  }
}
