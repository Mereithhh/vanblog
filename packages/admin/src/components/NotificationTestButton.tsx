import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

export function NotificationTestButton({
  channel,
  disabled,
}: {
  channel: 'smtp' | 'webhook' | 'plugin';
  disabled?: boolean;
}) {
  const { t } = useAdminLocale();
  const [sending, setSending] = useState(false);

  const test = async () => {
    setSending(true);
    try {
      const res =
        channel === 'plugin'
          ? await api.testWebhookPlugin()
          : await api.testCommentNotification(channel);
      const sent = channel === 'plugin' ? res.data?.[0]?.output?.sent : res.data?.sent;
      if (res.statusCode === 200 && sent) {
        toast.success(t(channel === 'smtp' ? 'testEmailAccepted' : 'testWebhookAccepted'));
      } else {
        toast.error(res.message || t('testNotificationFailed'));
      }
    } catch {
      toast.error(t('testNotificationFailed'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Button type="button" size="sm" variant="outline" disabled={disabled || sending} onClick={test}>
      {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {t(channel === 'smtp' ? 'testEmail' : 'testWebhook')}
    </Button>
  );
}
