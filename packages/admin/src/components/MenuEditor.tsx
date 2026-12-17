import {
  ArrowDown,
  ArrowUp,
  CornerDownRight,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';

export interface MenuItem {
  id: number;
  name: string;
  value: string;
  level: number;
  hidden?: boolean;
  children?: MenuItem[];
}

interface Draft {
  parent?: number;
  index?: number;
  name: string;
  value: string;
}

export function MenuEditor({
  items,
  onChange,
}: {
  items: MenuItem[];
  onChange: (items: MenuItem[]) => void;
}) {
  const { t } = useAdminLocale();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  // Only update the requested sibling list, keeping the other branches and legacy fields intact.
  async function change(parent: number | undefined, mutate: (siblings: MenuItem[]) => void) {
    if (saving) return;
    const next = [...items];
    if (parent === undefined) mutate(next);
    else {
      const children = [...(items[parent].children || [])];
      mutate(children);
      next[parent] = { ...items[parent], children };
    }
    setSaving(true);
    try {
      const res = await api.updateMenu({ data: next });
      if (res.statusCode !== 200) {
        toast.error(res.message || t('saveFailed'));
        return;
      }
      onChange(next);
      setDraft(null);
      toast.success(t('menuSaved'));
    } catch {
      toast.error(t('saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  function saveDraft() {
    const { parent, index } = draft;
    const name = draft.name.trim();
    const value = draft.value.trim();
    if (!name || !value) {
      toast.error(t('menuMissing'));
      return;
    }
    void change(parent, (siblings) => {
      if (index !== undefined) {
        siblings[index] = { ...siblings[index], name, value };
      } else {
        const ids = items.flatMap((item) => [
          item.id,
          ...(item.children || []).map((child) => child.id),
        ]);
        const id = Math.max(0, ...ids.filter(Number.isSafeInteger)) + 1;
        siblings.push({ id, name, value, level: parent === undefined ? 0 : 1 });
      }
    });
  }

  function row(item: MenuItem, index: number, parent?: number) {
    const nested = parent !== undefined;
    const siblings = nested ? items[parent].children : items;
    const inherited = nested && items[parent].hidden;
    const move = (delta: number) =>
      change(parent, (list) => {
        const to = index + delta;
        [list[index], list[to]] = [list[to], list[index]];
      });
    const title = item.hidden ? t('menuShow') : t('menuHide');
    const Visibility = item.hidden ? Eye : EyeOff;
    return (
      <div
        key={item.id}
        data-menu-row={item.name}
        className={`flex flex-wrap items-center justify-between gap-2 py-3 px-3 sm:px-4 ${nested ? 'ml-4 border-l border-border bg-muted/25 sm:ml-8' : ''}`}
      >
        <div className="flex min-w-0 max-w-full items-center gap-2">
          {nested && <CornerDownRight className="size-4 shrink-0 text-muted-foreground" />}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
              <span className="break-all">{item.name}</span>
              {(item.hidden || inherited) && (
                <Badge variant="secondary">{t(item.hidden ? 'menuHidden' : 'menuInherited')}</Badge>
              )}
            </div>
            <div className="truncate text-xs font-mono text-muted-foreground" title={item.value}>
              {item.value}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-0.5 items-center">
          {!nested && (
            <Button
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => setDraft({ parent: index, name: '', value: '' })}
            >
              <Plus className="size-3.5" />
              {t('menuAddChild')}
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('edit')}
            title={t('edit')}
            disabled={saving}
            onClick={() => setDraft({ parent, index, name: item.name, value: item.value })}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={title}
            title={title}
            disabled={saving}
            onClick={() =>
              change(parent, (list) => {
                list[index] = { ...item, hidden: !item.hidden };
              })
            }
          >
            <Visibility className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('menuUp')}
            title={t('menuUp')}
            disabled={saving || index === 0}
            onClick={() => move(-1)}
          >
            <ArrowUp className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('menuDown')}
            title={t('menuDown')}
            disabled={saving || index === siblings.length - 1}
            onClick={() => move(1)}
          >
            <ArrowDown className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('delete')}
            title={t('delete')}
            disabled={saving}
            onClick={() => {
              const question = t(item.children?.length ? 'menuDeleteBranch' : 'menuDelete').replace(
                '{name}',
                item.name,
              );
              if (window.confirm(question)) void change(parent, (list) => list.splice(index, 1));
            }}
          >
            <Trash2 className="size-4 text-red-500" />
          </Button>
        </div>
      </div>
    );
  }

  const title = t(
    draft?.index !== undefined
      ? 'menuEdit'
      : draft?.parent !== undefined
        ? 'menuAddChild'
        : 'menuAdd',
  );
  return (
    <>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <p className="text-xs text-muted-foreground">{t('menuHelp')}</p>
        <Button disabled={saving} onClick={() => setDraft({ name: '', value: '' })}>
          <Plus className="size-4" />
          {t('menuAdd')}
        </Button>
      </div>
      <Card className="divide-y divide-border">
        {!items.length && <div className="p-4 text-xs text-muted-foreground">{t('menuEmpty')}</div>}
        {items.map((item, index) => (
          <div key={item.id} className="divide-y divide-border">
            {row(item, index)}
            {item.children?.map((child, i) => row(child, i, index))}
          </div>
        ))}
      </Card>
      <Modal
        open={!!draft}
        onOpenChange={(open) => !open && !saving && setDraft(null)}
        title={title}
        description={
          draft?.parent !== undefined
            ? t('menuParent') + ' · ' + items[draft.parent].name
            : undefined
        }
        footer={
          <>
            <Button variant="outline" disabled={saving} onClick={() => setDraft(null)}>
              {t('cancel')}
            </Button>
            <Button type="submit" form="nav-item-edit" disabled={saving}>
              {t(saving ? 'saving' : 'save')}
            </Button>
          </>
        }
      >
        {draft && (
          <form
            id="nav-item-edit"
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveDraft();
            }}
          >
            <div>
              <Label htmlFor="nav-name">{t('menuName')}</Label>
              <Input
                id="nav-name"
                autoFocus
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="nav-value">{t('menuLink')}</Label>
              <Input
                id="nav-value"
                required
                placeholder="/category"
                value={draft.value}
                onChange={(e) => setDraft({ ...draft, value: e.target.value })}
              />
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
