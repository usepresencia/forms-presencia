import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getFormPage, type FormPage } from '@/api/application/form/getFormPage';
import { isValidFormId } from '@/api/domain/form/Form';
import { sessionCookieName } from '@/api/domain/form/FormSession';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { FormShell } from '@/lib/_components/FormShell';
import { ClosedNotice } from './_components/ClosedNotice';
import { FormRunner } from './_components/FormRunner';

export const dynamic = 'force-dynamic';

type Params = Promise<{ formId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

async function load(formId: string): Promise<FormPage> {
  if (!isValidFormId(formId)) notFound();
  const headerStore = await headers();
  const cookieStore = await cookies();
  try {
    return await getFormPage(
      { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() },
      {
        formId,
        scope: RepositoryFactory.tenantResolver().resolve(headerStore.get('host')),
        token: cookieStore.get(sessionCookieName(formId))?.value,
        now: Date.now(),
      },
    );
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { formId } = await params;
  const page = await load(formId);
  return { title: `${page.intro.title} | ${page.brand.name}`, description: page.intro.tagline };
}

export default async function FormPageRoute({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { formId } = await params;
  const query = await searchParams;
  const page = await load(formId);
  const referrer = (await headers()).get('referer')?.slice(0, 300) ?? undefined;
  const utm = Object.fromEntries(
    UTM_KEYS.flatMap((key) => {
      const value = query[key];
      return typeof value === 'string' && value.trim() ? [[key, value.trim().slice(0, 100)]] : [];
    }),
  );

  return (
    <FormShell brand={page.brand} intro={page.intro}>
      {page.status === 'closed' ? (
        <ClosedNotice />
      ) : (
        <FormRunner
          formId={page.formId}
          question={page.question}
          notice={page.notice}
          genericError={query.erro === '1'}
          ticket={page.ticket}
          referrer={referrer}
          utm={utm}
        />
      )}
    </FormShell>
  );
}
