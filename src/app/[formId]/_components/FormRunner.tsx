'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { answerQuestionAction, goBackAction } from '@/actions/forms';
import type { QuestionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { BackChevron, BackChevronSlot } from '@/lib/_components/BackChevron';
import { PendingOverlay } from '@/lib/_components/PendingOverlay';
import { QuestionField } from './QuestionField';
import { SubmitButton } from './SubmitButton';

interface FormRunnerProps {
  formId: string;
  question: QuestionViewModel;
  notice?: string;
  genericError?: boolean;
  ticket: string;
  referrer?: string;
  utm: Record<string, string>;
}

export function FormRunner({ formId, question, notice, genericError, ticket, referrer, utm }: FormRunnerProps) {
  const fieldId = `field-${question.id}`;
  const errorId = `error-${question.id}`;
  const hintId = `hint-${question.id}`;
  const titleId = `title-${question.id}`;
  const describedBy =
    [question.error ? errorId : null, question.hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  const labelledByTitle = question.type === 'input' || question.type === 'dropdown';

  return (
    <div className="flex flex-col gap-6">
      {notice ? (
        <p role="status" className="bg-brand-light text-foreground rounded-card px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}
      {genericError ? (
        <p role="alert" className="text-destructive text-sm">
          Não foi possível continuar. Tente de novo.
        </p>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={question.id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.25 }}
          className="relative"
        >
          {question.canGoBack ? (
            <BackChevron action={goBackAction.bind(null, formId)} label="Voltar" />
          ) : (
            <BackChevronSlot />
          )}
          <form action={answerQuestionAction.bind(null, formId)} className="flex flex-col gap-5" noValidate>
            <input type="hidden" name="questionId" value={question.id} />
            <input type="hidden" name="ticket" value={ticket} />
            {referrer ? <input type="hidden" name="referrer" value={referrer} /> : null}
            {Object.entries(utm).map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Não preencha este campo</label>
              <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            <div>
              {labelledByTitle ? (
                <label id={titleId} htmlFor={fieldId} className="text-foreground block text-2xl font-semibold">
                  {question.title}
                </label>
              ) : (
                <h2 id={titleId} className="text-foreground text-2xl font-semibold">
                  {question.title}
                </h2>
              )}
              {question.description ? <p className="text-muted-foreground mt-2">{question.description}</p> : null}
              {question.hint ? (
                <p id={hintId} className="text-muted-foreground mt-1 text-sm">
                  {question.hint}
                </p>
              ) : null}
            </div>

            <div>
              <QuestionField question={question} fieldId={fieldId} titleId={titleId} describedBy={describedBy} />
              <p id={errorId} role="alert" aria-live="assertive" className="text-destructive mt-2 min-h-5 text-sm">
                {question.error ?? ''}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <SubmitButton label={question.isLast ? 'Enviar' : 'OK'} />
              {question.type === 'input' && question.format !== 'long_text' ? (
                <span className="text-muted-foreground hidden text-sm md:inline">pressione Enter</span>
              ) : null}
            </div>
            <PendingOverlay />
          </form>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
