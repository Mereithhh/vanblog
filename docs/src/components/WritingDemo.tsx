import { useEffect, useRef, useState } from 'react';
import {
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
type Edit = 'shorter' | 'translation';
type Step = 'select' | 'review' | 'accepted' | 'original';
export function WritingDemo({ isEn }: { isEn: boolean }) {
  const text = sample[isEn ? 'en' : 'zh'];
  const t = (zh: string, en: string) => (isEn ? en : zh);
  const [edit, setEdit] = useState<Edit>('shorter');
  const [step, setStep] = useState<Step>('select');
  const demo = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  useEffect(() => {
    if (location.hash === '#try-writing') document.getElementById('try-writing')?.scrollIntoView();
  }, []);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry.isIntersecting || entry.intersectionRatio < 0.55 || interacted.current) return;
        demo.current?.classList.add('writing-visible');
        if (motion.matches) {
          setStep('review');
          observer.disconnect();
          return;
        }
        timer = window.setTimeout(() => {
          if (!interacted.current && !motion.matches) setStep('review');
          observer.disconnect();
        }, 1800);
      },
      { threshold: 0.55 },
    );
    observer.observe(demo.current!);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);
  function move(next: Step, action = edit) {
    interacted.current = true;
    setEdit(action);
    setStep(next);
  }
  const accepted = step === 'accepted';
  const reviewing = step === 'review';
  return (
    <section className="studio-section writing-demo" id="try-writing" aria-labelledby="try-heading">
      <div className="studio-heading">
        <h2 id="try-heading">{t('试试让 AI 改一句', 'Try an AI edit')}</h2>
        <span>
          {t('交互示例 · 使用预设结果，无需登录', 'Interactive example · Preset edits, no sign-in')}
        </span>
      </div>
      <div
        className="writing-stage"
        ref={demo}
        onFocus={() => {
          interacted.current = true;
        }}
      >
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
                  <button onClick={() => move('original')}>{t('保留原文', 'Keep original')}</button>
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
                  {accepted ? t('已替换选中句', 'Edit applied') : t('已保留原文', 'Original kept')}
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
    </section>
  );
}
