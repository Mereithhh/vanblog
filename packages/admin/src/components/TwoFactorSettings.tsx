import { Check, Copy, Download, KeyRound, RefreshCw, ShieldCheck, ShieldOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { generateQrSvg } from '@/lib/qrcode';

interface TwoFactorStatus {
  enabled: boolean;
  recoveryCodesRemaining: number;
  username: string;
}

interface SetupPayload {
  secret: string;
  otpauthUrl: string;
  issuer: string;
  accountName: string;
}

export function TwoFactorSettings() {
  const { t } = useAdminLocale();
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [setupData, setSetupData] = useState<SetupPayload | null>(null);
  const [setupCode, setSetupCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [activeAction, setActiveAction] = useState<'none' | 'disable' | 'regen'>('none');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmCode, setConfirmCode] = useState('');

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await api.getTwoFactorStatus();
      if (res?.statusCode === 200 && res.data) {
        setStatus(res.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const qrSvgDataUrl = useMemo(() => {
    if (!setupData?.otpauthUrl) return '';
    try {
      const svg = generateQrSvg(setupData.otpauthUrl, 3);
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch {
      return '';
    }
  }, [setupData?.otpauthUrl]);

  const handleBeginSetup = async () => {
    setBusy(true);
    try {
      const res = await api.setupTwoFactor();
      if (res?.statusCode === 200 && res.data) {
        setSetupData(res.data);
        setSetupCode('');
        setRecoveryCodes(null);
      } else {
        toast.error(res?.message || t('twoFactorSetupFailed'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSetup = async () => {
    if (!setupCode.trim()) {
      toast.error(t('twoFactorEnterCode'));
      return;
    }
    setBusy(true);
    try {
      const res = await api.verifyTwoFactorSetup(setupCode.trim());
      if (res?.statusCode === 200 && res.data) {
        setSetupData(null);
        setSetupCode('');
        setRecoveryCodes(res.data.recoveryCodes || []);
        setStatus((prev) =>
          prev
            ? {
                ...prev,
                enabled: true,
                recoveryCodesRemaining: res.data.recoveryCodesRemaining ?? 8,
              }
            : prev,
        );
        toast.success(t('twoFactorEnabledSuccess'));
      } else {
        toast.error(res?.message || t('twoFactorCodeInvalid'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSensitiveAction = async () => {
    if (!status?.username) return;
    if (!confirmPassword || !confirmCode.trim()) {
      toast.error(t('twoFactorRequirePasswordAndCode'));
      return;
    }
    setBusy(true);
    try {
      if (activeAction === 'disable') {
        const res = await api.disableTwoFactor(
          status.username,
          confirmPassword,
          confirmCode.trim(),
        );
        if (res?.statusCode === 200) {
          setStatus((prev) => (prev ? { ...prev, enabled: false, recoveryCodesRemaining: 0 } : prev));
          setActiveAction('none');
          setConfirmPassword('');
          setConfirmCode('');
          setRecoveryCodes(null);
          toast.success(t('twoFactorDisabledSuccess'));
        } else {
          toast.error(res?.message || t('twoFactorActionFailed'));
        }
      } else if (activeAction === 'regen') {
        const res = await api.regenerateRecoveryCodes(
          status.username,
          confirmPassword,
          confirmCode.trim(),
        );
        if (res?.statusCode === 200 && res.data) {
          setRecoveryCodes(res.data.recoveryCodes || []);
          setStatus((prev) =>
            prev
              ? {
                  ...prev,
                  recoveryCodesRemaining: res.data.recoveryCodesRemaining ?? 8,
                }
              : prev,
          );
          setActiveAction('none');
          setConfirmPassword('');
          setConfirmCode('');
          toast.success(t('twoFactorRecoveryRegenerated'));
        } else {
          toast.error(res?.message || t('twoFactorActionFailed'));
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRecoveryCodes = async () => {
    if (!recoveryCodes?.length) return;
    await navigator.clipboard.writeText(recoveryCodes.join('\n'));
    toast.success(t('twoFactorCopied'));
  };

  const handleDownloadRecoveryCodes = () => {
    if (!recoveryCodes?.length) return;
    const content = [
      `VanBlog 2FA Recovery Codes (${status?.username || 'admin'})`,
      `Generated: ${new Date().toISOString()}`,
      '',
      ...recoveryCodes,
      '',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vanblog-2fa-recovery-codes-${status?.username || 'admin'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">{t('twoFactorHeading')}</h2>
            {!loading && status && (
              <Badge variant={status.enabled ? 'default' : 'secondary'}>
                {status.enabled ? t('enabled') : t('disabled')}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{t('twoFactorDesc')}</p>
        </div>

        {!loading && status && !status.enabled && !setupData && (
          <Button size="sm" onClick={handleBeginSetup} disabled={busy} data-testid="enable-2fa-btn">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('twoFactorEnable')}
          </Button>
        )}

        {!loading && status?.enabled && activeAction === 'none' && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveAction('regen');
                setConfirmPassword('');
                setConfirmCode('');
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('twoFactorRegenerateRecovery')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveAction('disable');
                setConfirmPassword('');
                setConfirmCode('');
              }}
              data-testid="disable-2fa-open-btn"
            >
              <ShieldOff className="h-3.5 w-3.5" />
              {t('twoFactorDisable')}
            </Button>
          </div>
        )}
      </div>

      {!loading && status?.enabled && (
        <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground flex items-center justify-between">
          <span>
            {t('twoFactorRecoveryRemaining').replace(
              '{count}',
              String(status.recoveryCodesRemaining),
            )}
          </span>
          <span className="text-[11px]">{t('twoFactorRestoreNote')}</span>
        </div>
      )}

      {setupData && (
        <div className="rounded-lg border border-border p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 items-center">
            <div className="flex justify-center">
              {qrSvgDataUrl && (
                <img
                  src={qrSvgDataUrl}
                  alt="2FA QR Code"
                  className="h-44 w-44 rounded-lg border border-border bg-white p-1"
                  data-testid="two-factor-qr"
                />
              )}
            </div>
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">{t('twoFactorScanHint')}</p>
              <div className="space-y-1">
                <Label>{t('twoFactorManualSecret')}</Label>
                <div className="flex items-center gap-2">
                  <code
                    className="flex-1 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs font-mono break-all select-all"
                    data-testid="two-factor-secret"
                  >
                    {setupData.secret}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(setupData.secret);
                      setCopiedSecret(true);
                      toast.success(t('twoFactorCopied'));
                      setTimeout(() => setCopiedSecret(false), 1800);
                    }}
                  >
                    {copiedSecret ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="totp-setup-code">{t('twoFactorCodeLabel')}</Label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    id="totp-setup-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    placeholder="123456"
                    value={setupCode}
                    onChange={(e) => setSetupCode(e.target.value)}
                    className="max-w-[180px] font-mono tracking-widest"
                  />
                  <Button size="sm" onClick={handleConfirmSetup} disabled={busy} data-testid="confirm-2fa-btn">
                    {t('twoFactorVerifyAndEnable')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSetupData(null);
                      setSetupCode('');
                    }}
                  >
                    {t('cancel')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {recoveryCodes && recoveryCodes.length > 0 && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4 space-y-3" data-testid="recovery-codes-box">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <KeyRound className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>{t('twoFactorRecoveryTitle')}</span>
          </div>
          <p className="text-xs text-muted-foreground">{t('twoFactorRecoveryHint')}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {recoveryCodes.map((code) => (
              <code
                key={code}
                className="rounded border border-border bg-background px-2.5 py-1.5 text-center text-xs font-mono"
              >
                {code}
              </code>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleCopyRecoveryCodes}>
              <Copy className="h-3.5 w-3.5" />
              {t('twoFactorCopyAll')}
            </Button>
            <Button size="sm" variant="outline" onClick={handleDownloadRecoveryCodes}>
              <Download className="h-3.5 w-3.5" />
              {t('twoFactorDownloadTxt')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRecoveryCodes(null)}>
              {t('twoFactorSavedClose')}
            </Button>
          </div>
        </div>
      )}

      {activeAction !== 'none' && (
        <div className="rounded-lg border border-border p-4 space-y-3">
          <h3 className="text-xs font-semibold">
            {activeAction === 'disable' ? t('twoFactorDisableConfirm') : t('twoFactorRegenerateConfirm')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>{t('twoFactorCurrentPassword')}</Label>
              <Input
                type="password"
                autoComplete="current-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('twoFactorCodeOrRecovery')}</Label>
              <Input
                autoComplete="one-time-code"
                placeholder="123456 / XXXX-XXXX"
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSensitiveAction} disabled={busy} data-testid="submit-2fa-action-btn">
              {t('confirm')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setActiveAction('none');
                setConfirmPassword('');
                setConfirmCode('');
              }}
            >
              {t('cancel')}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
