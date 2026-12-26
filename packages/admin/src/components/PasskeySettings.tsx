import { Check, KeyRound, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import {
  isPasskeySupported,
  isSecurePasskeyContext,
  startPasskeyRegistration,
} from '@/lib/webauthn';

interface PasskeyItem {
  credentialId: string;
  name: string;
  deviceType: 'singleDevice' | 'multiDevice';
  backedUp: boolean;
  transports: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

export function PasskeySettings() {
  const { t } = useAdminLocale();
  const [items, setItems] = useState<PasskeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const supported = isPasskeySupported();
  const secureContext = isSecurePasskeyContext();

  const loadList = async () => {
    setLoading(true);
    try {
      const res = await api.listPasskeys();
      if (res?.statusCode === 200 && Array.isArray(res.data)) {
        setItems(res.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleAddPasskey = async () => {
    if (!supported) {
      toast.error(t('passkeyNotSupported'));
      return;
    }
    if (!secureContext) {
      toast.error(t('passkeyRequiresHttps'));
      return;
    }
    setAdding(true);
    try {
      const optRes = await api.getPasskeyRegisterOptions();
      if (optRes?.statusCode !== 200 || !optRes?.data?.options) {
        toast.error(optRes?.message || t('passkeyRegisterFailed'));
        return;
      }

      const attestation = await startPasskeyRegistration(optRes.data.options);
      const verifyRes = await api.verifyPasskeyRegistration({
        challengeId: optRes.data.challengeId,
        name: newName.trim() || undefined,
        ...attestation,
      });

      if (verifyRes?.statusCode === 200 && verifyRes.data) {
        setItems((prev) => [...prev, verifyRes.data]);
        setNewName('');
        toast.success(t('passkeyAddedSuccess'));
      } else {
        toast.error(verifyRes?.message || t('passkeyRegisterFailed'));
      }
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        toast.error(t('passkeyCancelled'));
      } else {
        toast.error(err?.message || t('passkeyRegisterFailed'));
      }
    } finally {
      setAdding(false);
    }
  };

  const handleRename = async (credentialId: string) => {
    const clean = editingName.trim();
    if (!clean) {
      toast.error(t('passkeyNameRequired'));
      return;
    }
    const res = await api.renamePasskey(credentialId, clean);
    if (res?.statusCode === 200 && res.data) {
      setItems((prev) => prev.map((it) => (it.credentialId === credentialId ? res.data : it)));
      setEditingId(null);
      setEditingName('');
      toast.success(t('passkeyRenamedSuccess'));
    } else {
      toast.error(res?.message || t('saveFailed'));
    }
  };

  const handleDelete = async (item: PasskeyItem) => {
    if (!window.confirm(t('passkeyDeleteConfirm').replace('{name}', item.name))) return;
    const res = await api.deletePasskey(item.credentialId);
    if (res?.statusCode === 200) {
      setItems((prev) => prev.filter((it) => it.credentialId !== item.credentialId));
      toast.success(t('passkeyDeletedSuccess'));
    } else {
      toast.error(res?.message || t('passkeyDeleteFailed'));
    }
  };

  const formatTime = (iso?: string | null) => {
    if (!iso) return t('passkeyNeverUsed');
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">{t('passkeyHeading')}</h2>
          <Badge variant="secondary">{items.length}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">{t('passkeyDesc')}</p>
      </div>

      {(!supported || !secureContext) && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-xs text-muted-foreground">
          {!supported ? t('passkeyNotSupported') : t('passkeyRequiresHttps')}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Input
          placeholder={t('passkeyNamePlaceholder')}
          value={newName}
          maxLength={64}
          onChange={(e) => setNewName(e.target.value)}
          className="max-w-xs"
        />
        <Button
          size="sm"
          onClick={handleAddPasskey}
          disabled={adding || !supported || !secureContext}
          data-testid="add-passkey-btn"
        >
          <Plus className="h-3.5 w-3.5" />
          {adding ? '...' : t('passkeyAdd')}
        </Button>
      </div>

      {loading ? (
        <div className="text-xs text-muted-foreground py-2">...</div>
      ) : items.length === 0 ? (
        <div className="text-xs text-muted-foreground py-2">{t('passkeyEmpty')}</div>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.credentialId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1 space-y-1">
                {editingId === item.credentialId ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={editingName}
                      maxLength={64}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="h-7 max-w-[220px] text-xs"
                    />
                    <Button size="sm" variant="ghost" onClick={() => handleRename(item.credentialId)}>
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingId(null);
                        setEditingName('');
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium truncate">{item.name}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {item.deviceType === 'multiDevice'
                        ? t('passkeySynced')
                        : t('passkeySingleDevice')}
                    </Badge>
                  </div>
                )}
                <div className="text-[11px] text-muted-foreground">
                  {t('passkeyCreatedAt')}: {formatTime(item.createdAt)} · {t('passkeyLastUsed')}:{' '}
                  {formatTime(item.lastUsedAt)}
                </div>
              </div>

              {editingId !== item.credentialId && (
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingId(item.credentialId);
                      setEditingName(item.name);
                    }}
                    title={t('edit')}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(item)}
                    title={t('delete')}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
