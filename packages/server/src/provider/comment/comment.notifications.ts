import { BadRequestException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import addressparser from 'nodemailer/lib/addressparser';
import type { CommentRuntimeSetting } from './comment.provider';

const email = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export function authorAddresses(value: string): string[] {
  if (!value || /[\r\n]/.test(value)) return [];
  const parsed = addressparser(value, { flatten: true });
  if (!parsed.every(({ address }) => email.test(address))) return [];
  return [...new Set(parsed.map(({ address }) => address.toLowerCase()))];
}

export async function sendCommentMail(
  cfg: CommentRuntimeSetting,
  siteName: string,
  message: { to: string; subject: string; html: string; reply?: boolean },
) {
  if (!cfg.smtpEnabled) throw new BadRequestException('请先启用并保存 SMTP 邮件通知');
  if (!cfg.smtpHost || !cfg.smtpUser || !cfg.smtpPassword) {
    throw new BadRequestException('请填写 SMTP 服务器、用户名和密码或授权码');
  }
  if (!Number.isInteger(cfg.smtpPort) || cfg.smtpPort < 1 || cfg.smtpPort > 65535) {
    throw new BadRequestException('SMTP 端口应为 1 到 65535 的整数');
  }
  const address = cfg.senderEmail || cfg.smtpUser;
  if (!email.test(address)) throw new BadRequestException('请填写有效的发件人邮箱');
  // Only the administrator can configure a list. A visitor can never supply extra recipients.
  const recipients = message.reply
    ? email.test(message.to)
      ? [message.to]
      : []
    : authorAddresses(message.to);
  if (!recipients.length) throw new BadRequestException('请填写有效的通知邮箱');

  const transport = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpPort === 465,
    auth: { user: cfg.smtpUser, pass: cfg.smtpPassword },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  try {
    const result = await transport.sendMail({
      from: { name: cfg.senderName || siteName, address },
      ...(recipients.length === 1 ? { to: recipients[0] } : { bcc: recipients }),
      subject: message.subject,
      html: message.html,
    });
    if (result?.rejected?.length) {
      throw new BadRequestException('部分通知邮箱被 SMTP 服务器拒收，请检查收件地址');
    }
  } catch (err) {
    if (err instanceof BadRequestException) throw err;
    // SMTP replies may contain addresses, credentials or other server details.
    if (err.code === 'EAUTH') {
      throw new BadRequestException('SMTP 认证失败，请检查用户名和授权码');
    }
    if (err.responseCode) {
      throw new BadRequestException(
        `SMTP 拒绝邮件（${err.responseCode}），请检查发件人和收件人地址`,
      );
    }
    throw new BadRequestException('无法连接 SMTP，请检查服务器地址、端口和加密设置');
  }
}
