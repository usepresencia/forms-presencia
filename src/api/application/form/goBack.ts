import 'server-only';
import type { HostScope } from '@/api/domain/form/HostScope';
import {
  RESTART_NOTICE,
  encodeSession,
  loadForm,
  newSession,
  readSession,
  type FormDeps,
  type StepOutcome,
} from './common';

export async function goBack(
  deps: FormDeps,
  input: { formId: string; scope: HostScope; token?: string; now: number },
): Promise<StepOutcome> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  if (form.status === 'closed') return { kind: 'closed' };
  let session = readSession(deps, form, input.token, input.now);
  if (!session) {
    session = newSession(form, input.now);
    if (input.token) session.flash = { questionId: form.questions[0].id, notice: RESTART_NOTICE };
  } else {
    session.currentIndex = Math.max(0, session.currentIndex - 1);
    session.flash = undefined;
  }
  return { kind: 'continue', token: encodeSession(deps, session, input.now) };
}
