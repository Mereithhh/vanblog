import * as Dialog from '@radix-ui/react-dialog';
import { AgentWorkspace } from '@/components/Agent/AgentWorkspace';

export interface AgentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Mobile (< lg) bottom-sheet drawer for VanBlog Agent.
 * Desktop (`lg+`) uses the non-blocking resizable `<AgentSplitDock />` rendered
 * side-by-side inside `AppShell`.
 */
export function AgentDrawer({ open, onOpenChange }: AgentDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] dark:bg-black/55" />
        <Dialog.Content
          id="vanblog-agent-drawer"
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col rounded-t-2xl border-t border-border bg-card shadow-2xl outline-none overflow-hidden"
        >
          <Dialog.Title className="sr-only">VanBlog Agent</Dialog.Title>
          <div className="flex justify-center pt-2 pb-0.5 shrink-0">
            <div className="h-1 w-10 rounded-full bg-border" />
          </div>
          <div className="flex-1 min-h-0">
            <AgentWorkspace mode="dock" onClose={() => onOpenChange(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
