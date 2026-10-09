import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { readUtmFromQuery } from '@/actions/_lib/request';
import { readSessionToken } from '@/actions/_lib/sessionCookies';
import { getFormPage, type FormPage } from '@/api/application/form/getFormPage';
import { isValidFormId } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { FormShell } from '@/lib/_components/FormShell';
import { requestOrigin } from '@/lib/_utils/requestOrigin';
import { ClosedNotice } from './_components/ClosedNotice';
import { FormRunner } from './_components/FormRunner';
import { buildFormMetadata } from './_utils/formMetadata';
import { publicHost } from '@/lib/_utils/publicHost';

export const dynamic = 'force-dynamic';

type Params = Promise<{ formId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Memorizado por requisição: generateMetadata e a página compartilham o mesmo resultado. */
const load = cache(async (formId: string): Promise<FormPage> => {
  if (!isValidFormId(formId)) notFound();
  const headerStore = await headers();
  const cookieStore = await cookies();
  try {
    return await getFormPage(RepositoryFactory.formDeps(), {
      formId,
      scope: RepositoryFactory.tenantResolver().resolve(publicHost(headerStore)),
      token: readSessionToken(cookieStore, formId),
      now: Date.now(),
    });
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { formId } = await params;
  const page = await load(formId);
  const headerStore = await headers();
  return buildFormMetadata({
    formId: page.formId,
    brandName: page.brand.name,
    intro: page.intro,
    origin: requestOrigin(publicHost(headerStore), headerStore.get('x-forwarded-proto')),
    icon: page.brand.logo?.url,
  });
}

export default async function FormPageRoute({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { formId } = await params;
  const query = await searchParams;
  const page = await load(formId);
  const referrer = (await headers()).get('referer')?.slice(0, 300) ?? undefined;
  const utm = readUtmFromQuery(query);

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
