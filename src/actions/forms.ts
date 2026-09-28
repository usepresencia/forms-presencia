'use server';

import { randomUUID } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { notFound, redirect, unstable_rethrow } from 'next/navigation';
import { answerQuestion } from '@/api/application/form/answerQuestion';
import type { FormDeps, StepOutcome } from '@/api/application/form/common';
import { goBack } from '@/api/application/form/goBack';
import { isValidFormId } from '@/api/domain/form/Form';
import { SESSION_TTL_MS, sessionCookieName } from '@/api/domain/form/FormSession';
import type { HostScope } from '@/api/domain/form/HostScope';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { readRawAnswer, readText, readUtm } from './_lib/request';

interface StepContext {
  deps: FormDeps;
  scope: HostScope;
  token?: string;
  userAgent?: string;
}

async function runStep(formId: string, step: (ctx: StepContext) => Promise<StepOutcome>): Promise<void> {
  if (!isValidFormId(formId)) notFound();
  try {
    const headerStore = await headers();
    const cookieStore = await cookies();
    const cookieName = sessionCookieName(formId);
    const outcome = await step({
      deps: { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() },
      scope: RepositoryFactory.tenantResolver().resolve(headerStore.get('host')),
      token: cookieStore.get(cookieName)?.value,
      userAgent: headerStore.get('user-agent') ?? undefined,
    });
    if (outcome.kind === 'done' || outcome.kind === 'closed') {
      cookieStore.delete({ name: cookieName, path: `/${formId}` });
      // Fechado no meio do preenchimento: a página mostra o aviso de formulário fechado.
      redirect(outcome.kind === 'done' ? `/${formId}/obrigado` : `/${formId}`);
    }
    cookieStore.set(cookieName, outcome.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: `/${formId}`,
      maxAge: SESSION_TTL_MS / 1000,
    });
    redirect(`/${formId}`);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof FormNotFoundError) notFound();
    console.error(`[forms] falha na action ${randomUUID()}`, error);
    redirect(`/${formId}?erro=1`);
  }
}

export async function answerQuestionAction(formId: string, formData: FormData): Promise<void> {
  await runStep(formId, (ctx) =>
    answerQuestion(ctx.deps, {
      formId,
      scope: ctx.scope,
      token: ctx.token,
      questionId: readText(formData, 'questionId', 100) ?? '',
      raw: readRawAnswer(formData),
      honeypot: typeof formData.get('website') === 'string' ? String(formData.get('website')) : '',
      ticket: readText(formData, 'ticket', 500),
      userAgent: ctx.userAgent,
      utm: readUtm(formData),
      referrer: readText(formData, 'referrer', 300),
      now: Date.now(),
    }),
  );
}

export async function goBackAction(formId: string): Promise<void> {
  await runStep(formId, (ctx) => goBack(ctx.deps, { formId, scope: ctx.scope, token: ctx.token, now: Date.now() }));
}

/** Botão da tela de obrigado: descarta a sessão e recomeça o formulário do início. */
export async function restartFormAction(formId: string): Promise<void> {
  if (!isValidFormId(formId)) notFound();
  (await cookies()).delete({ name: sessionCookieName(formId), path: `/${formId}` });
  redirect(`/${formId}`);
}
