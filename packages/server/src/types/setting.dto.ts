import { MenuItem } from './menu.dto';
import type { WebhookOptions } from 'src/utils/notificationWebhook';

export const defaultStaticSetting: StaticSetting = {
  storageType: 'local',
  picgoConfig: null,
  enableWaterMark: false,
  enableWebp: true,
  compressFormat: 'webp',
  waterMarkText: null,
  picgoPlugins: null,
};

export type SettingType =
  | 'static'
  | 'https'
  | 'waline'
  | 'layout'
  | 'login'
  | 'menu'
  | 'version'
  | 'isr'
  | 'githubNotes'
  | 'communityIdentity'
  | 'ai';

export interface GithubNotes {
  repo: string;
  branch: string;
  folder: string;
  category: string;
  enabled: boolean;
  seen: { path: string; sha: string }[];
  lastRun?: string;
  imported?: number;
  pending?: number;
  error?: string;
}
export type SettingValue =
  | GithubNotes
  | StaticSetting
  | HttpsSetting
  | WalineSetting
  | LayoutSetting
  | VersionSetting
  | MenuSetting
  | ISRSetting;

export interface ISRSetting {
  mode: 'delay' | 'onDemand';
  delay: number;
}

export interface MenuSetting {
  data: MenuItem[];
}

export type StorageType = 'picgo' | 'local' | 's3';
export type StaticType = 'img' | 'customPage' | 'media';
export type CompressFormat = 'webp' | 'avif';
export interface LoginSetting {
  enableMaxLoginRetry: boolean;
  maxRetryTimes: number;
  durationSeconds: number;
  expiresIn: number;
}
export interface VersionSetting {
  version: string;
}

// export interface ScriptItem {
//   type: 'code' | 'link';
//   value: string;
// }

export interface LayoutSetting {
  script: string;
  html: string;
  css: string;
  head: string;
}

export interface HeadTag {
  name: string;
  props: Record<string, string>;
  conent: string;
}

export interface WalineSetting extends WebhookOptions {
  'smtp.enabled': boolean;
  'smtp.port': number;
  'smtp.host': string;
  'smtp.user': string;
  'smtp.password': string;
  'sender.name': string;
  'sender.email': string;
  authorEmail: string;
  webhook?: string;
  forceLoginComment: boolean;
  otherConfig?: string;
}

export interface HttpsSetting {
  redirect: boolean;
}
export interface SearchStaticOption {
  staticType: StaticType;
  page: number;
  pageSize: number;
  view: 'admin' | 'public';
  keyword?: string;
  storageType?: StorageType;
}
export const StoragePath: Record<StaticType, string> = {
  img: `img`,
  customPage: `customPage`,
  media: `media`,
};
export class StaticSetting {
  storageType: StorageType;
  picgoConfig: any;
  picgoPlugins: string;
  s3Config?: any;
  enableWaterMark: boolean;
  waterMarkText: string;
  enableWebp: boolean;
  /** Output format when enableWebp is on. Default webp. */
  compressFormat?: CompressFormat;
}
