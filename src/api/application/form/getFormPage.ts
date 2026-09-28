import 'server-only';
import type { FormIntro } from '@/api/domain/form/Form';
import type { HostScope } from '@/api/domain/form/HostScope';
import { toBrandViewModel, type BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { displayValue, toQuestionViewModel, type QuestionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { RESTART_NOTICE, loadForm, readSession, type FormDeps } from './common';

export type FormPage =
  | {
      status: 'open';
      formId: string;
      brand: BrandViewModel;
      intro: FormIntro;
      question: QuestionViewModel;
      notice?: string;
      ticket: string;
    }
  | { status: 'closed'; formId: string; brand: BrandViewModel; intro: FormIntro };

export async function getFormPage(
  deps: FormDeps,
  input: { formId: string; scope: HostScope; token?: string; now: number },
): Promise<FormPage> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  const brand = toBrandViewModel(await deps.repo.findBrand(form.tenantId));
  if (form.status === 'closed') return { status: 'closed', formId: form.id, brand, intro: form.intro };

  const session = readSession(deps, form, input.token, input.now);
  const index = session ? Math.min(session.currentIndex, form.questions.length - 1) : 0;
  const question = form.questions[index];
  const flash = session?.flash?.questionId === question.id ? session.flash : undefined;
  const value = flash?.value ?? displayValue(question, session?.answers[question.id]);
  const notice = !session && input.token ? RESTART_NOTICE : flash?.notice;

  return {
    status: 'open',
    formId: form.id,
    brand,
    intro: form.intro,
    question: toQuestionViewModel(question, { index, total: form.questions.length, value, error: flash?.error }),
    ...(notice ? { notice } : {}),
    ticket: deps.codec.issueTicket(form.id, input.now),
  };
}
