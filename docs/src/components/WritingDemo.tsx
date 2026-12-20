import { useEffect, useRef, useState } from 'react';
import {
  X,
  ArrowRight,
  Check,
  FilePenLine,
  Languages,
  Minimize2,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import './writing-demo.css';

export const sample = {
  zh: {
    title: '海边的早班车',
    opening: '六点零三分，整条街只有面包店亮着灯。',
    original: '我坐在靠近车窗的位置上，看着太阳一点一点地从海平面上升了起来。',
    shorter: '我靠窗坐着，看太阳从海面升起。',
    translation: 'I sat by the window and watched the sun slowly rise over the sea.',
  },
  en: {
    title: 'The first bus along the coast',
    opening: 'At 6:03, only the bakery had its lights on.',
    original:
      'I took a seat next to the window and watched as the sun slowly began to rise above the sea.',
    shorter: 'From my window seat, I watched the sun rise over the sea.',
    translation: 'I settled into a window seat and watched the sun inch above the sea.',
  },
};
export const nightSample = {
  zh: {
    title: '海边的末班车',
    opening: '面包店熄了灯，末班车刚好进站。',
    original: sample.zh.original.replace('太阳', '月亮'),
    shorter: sample.zh.shorter.replace('太阳', '月亮'),
    translation: sample.zh.translation.replace('sun', 'moon'),
  },
  en: {
    title: 'The last bus along the coast',
    opening: 'The bakery went dark as the last bus arrived.',
    original: sample.en.original.replace('sun', 'moon'),
    shorter: sample.en.shorter.replace('sun', 'moon'),
    translation: sample.en.translation.replace('sun', 'moon'),
  },
};
type Edit = 'shorter' | 'translation';
type Step = 'select' | 'review' | 'accepted' | 'original';
export function WritingDemo({ isEn, dark }: { isEn: boolean; dark: boolean }) {
  const text = (dark ? nightSample : sample)[isEn ? 'en' : 'zh'];
  const t = (zh: string, en: string) => (isEn ? en : zh);
  const [edit, setEdit] = useState<Edit>('shorter');
  const [step, setStep] = useState<Step>('select');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    const sync = () => {
      if (window.location.hash === '#try-writing') {
        setStep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'review' : 'select');
        setEdit('shorter');
        node.showModal();
      } else node.close();
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  function close() {
    dialog.current?.close();
    if (window.location.hash === '#try-writing') {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  }
  function move(next: Step, action = edit) {
    setEdit(action);
    setStep(next);
  }
  const accepted = step === 'accepted';
  const reviewing = step === 'review';
  return (
    <dialog
      ref={dialog}
      className="writing-demo"
      aria-labelledby="try-heading"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="writing-panel">
        <div className="studio-heading">
          <div>
            <h2 id="try-heading">{t('试试 AI 改稿', 'Try an AI edit')}</h2>
            <span>
              {t('用示例句子体验，结果已预设。', 'Try a sample sentence with preset suggestions.')}
            </span>
          </div>
          <button type="button" onClick={close} aria-label={t('关闭', 'Close')}>
            <X size={20} />
          </button>
        </div>
        <div className="writing-stage writing-visible">
          <div className="writing-sheet" data-step={step}>
            <div className="writing-toolbar">
              <span>
                <FilePenLine size={16} />
                {t('草稿', 'Draft')}
              </span>
              <div>
                <button
                  aria-pressed={reviewing && edit === 'shorter'}
                  onClick={() => move('review', 'shorter')}
                >
                  <Minimize2 size={15} />
                  {t('精简', 'Shorten')}
                </button>
                <button
                  aria-pressed={reviewing && edit === 'translation'}
                  onClick={() => move('review', 'translation')}
                >
                  <Languages size={16} />
                  {t('译英文', 'Polish')}
                </button>
              </div>
            </div>
            <div className="writing-body">
              <h3>{text.title}</h3>
              <p>{text.opening}</p>
              <div className="writing-lines" aria-live="polite" aria-atomic="true">
                <div className="writing-diff" aria-hidden={!reviewing} key={edit}>
                  <p>
                    <span aria-hidden="true">−</span>
                    <span className="sr-only">{t('原句', 'Original')}</span>
                    <del>{text.original}</del>
                  </p>
                  <p>
                    <span aria-hidden="true">+</span>
                    <span className="sr-only">{t('建议', 'Suggestion')}</span>
                    <ins>{text[edit]}</ins>
                  </p>
                </div>
                {!reviewing && (
                  <p>
                    {step === 'select' ? (
                      <mark>{text.original}</mark>
                    ) : accepted ? (
                      text[edit]
                    ) : (
                      text.original
                    )}
                  </p>
                )}
              </div>
            </div>
            <div className="writing-footer">
              {reviewing ? (
                <>
                  <span>
                    <Sparkles size={16} />
                    {t('修改建议', 'Suggested edit')}
                  </span>
                  <div>
                    <button onClick={() => move('original')}>
                      {t('保留原文', 'Keep original')}
                    </button>
                    <button className="apply" onClick={() => move('accepted')}>
                      <Check size={16} />
                      {t('接受修改', 'Accept edit')}
                    </button>
                  </div>
                </>
              ) : step === 'select' ? (
                <>
                  <span>{t('已选中一句', 'One sentence selected')}</span>
                  <button className="apply" onClick={() => move('review', 'shorter')}>
                    {t('查看精简建议', 'Review edit')}
                    <ArrowRight size={16} />
                  </button>
                </>
              ) : (
                <>
                  <span>
                    <Check size={16} />
                    {accepted
                      ? t('已替换选中句', 'Edit applied')
                      : t('已保留原文', 'Original kept')}
                  </span>
                  <button onClick={() => move(accepted ? 'original' : 'select')}>
                    {accepted ? <Undo2 size={16} /> : <RotateCcw size={15} />}
                    {accepted ? t('撤销', 'Undo') : t('再试一次', 'Try again')}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
