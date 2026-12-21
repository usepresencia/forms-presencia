import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getEnding } from '@/api/application/form/getEnding';
import { isValidFormId } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { FormShell } from '@/lib/_components/FormShell';
import { requestOrigin } from '@/lib/_utils/requestOrigin';
import { buildFormMetadata } from '../_utils/formMetadata';
import { AutoRedirect } from './_components/AutoRedirect';
import { DownloadActions } from './_components/DownloadActions';
import { RestartButton } from './_components/RestartButton';
import { publicHost } from '@/lib/_utils/publicHost';

export const dynamic = 'force-dynamic';

type Params = Promise<{ formId: string }>;

/** Memorizado por requisição: generateMetadata e a página compartilham o mesmo resultado. */
const load = cache(async (formId: string) => {
  if (!isValidFormId(formId)) notFound();
  const scope = await RepositoryFactory.hostScope(publicHost(await headers()));
  try {
    return await getEnding(RepositoryFactory.formDeps(), { formId, scope });
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
});

/** Compartilhar esta URL mostra a prévia do formulário, que é o que faz sentido abrir. */
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { formId } = await params;
  const data = await load(formId);
  const headerStore = await headers();
  return buildFormMetadata({
    formId,
    brandName: data.brand.name,
    intro: data.intro,
    origin: requestOrigin(publicHost(headerStore), headerStore.get('x-forwarded-proto')),
    icon: data.brand.logo?.url,
  });
}

export default async function ThankYouPage({ params }: { params: Params }) {
  const { formId } = await params;
  const data = await load(formId);
  return (
    <FormShell brand={data.brand} intro={data.intro}>
      <div className="relative">
        <RestartButton formId={formId} variant="icon" />
        <div className="text-center">
          <h2 className="text-foreground text-2xl font-semibold">{data.ending.title}</h2>
          {data.ending.description ? <p className="text-muted-foreground mt-2">{data.ending.description}</p> : null}
          {data.ending.download ? (
            <DownloadActions
              download={data.ending.download}
              redirectUrl={data.ending.redirectUrl}
              redirectLabel={data.ending.redirectLabel}
            />
          ) : data.ending.redirectUrl ? (
            <AutoRedirect url={data.ending.redirectUrl} />
          ) : null}
          <RestartButton formId={formId} variant="text" />
        </div>
      </div>
    </FormShell>
  );
}
