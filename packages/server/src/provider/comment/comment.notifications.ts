import { BadRequestException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import type { CommentRuntimeSetting } from './comment.provider';

export async function sendCommentMail(
  cfg: CommentRuntimeSetting,
  siteName: string,
  message: { to: string; subject: string; html: string },
) {
  if (!cfg.smtpEnabled) throw new BadRequestException('请先启用并保存 SMTP 邮件通知');
  if (!cfg.smtpHost || !cfg.smtpUser || !cfg.smtpPassword) {
    throw new BadRequestException('请填写 SMTP 服务器、用户名和密码或授权码');
  }
  if (!Number.isInteger(cfg.smtpPort) || cfg.smtpPort < 1 || cfg.smtpPort > 65535) {
    throw new BadRequestException('SMTP 端口应为 1 到 65535 的整数');
  }
  const address = cfg.senderEmail || cfg.smtpUser;
  const email = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
  if (!email.test(address)) throw new BadRequestException('请填写有效的发件人邮箱');
  if (!email.test(message.to)) throw new BadRequestException('请填写有效的通知邮箱');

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
    await transport.sendMail({
      from: { name: cfg.senderName || siteName, address },
      ...message,
    });
  } catch (err) {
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
