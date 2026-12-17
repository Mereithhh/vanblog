import { createContext, useContext } from 'react';
import { useAdminLocale } from './i18n';

export const ManagerContext = createContext(false);
export function useStudio() {
  const { locale } = useAdminLocale();
  const manager = useContext(ManagerContext);
  const msg = (cn: string, tw: string, en: string) =>
    locale === 'en' ? en : locale === 'zh-TW' ? tw : cn;
  return { msg, manager, locale };
}
