import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getEnding } from '@/api/application/form/getEnding';
import { isValidFormId } from '@/api/domain/form/Form';
import { FormNotFoundError } from '@/api/domain/form/errors';
import { RepositoryFactory } from '@/api/infrastructure/repositories/RepositoryFactory';
import { FormShell } from '@/lib/_components/FormShell';
import { AutoRedirect } from './_components/AutoRedirect';
import { RestartButton } from './_components/RestartButton';

export const dynamic = 'force-dynamic';

export default async function ThankYouPage({ params }: { params: Promise<{ formId: string }> }) {
  const { formId } = await params;
  if (!isValidFormId(formId)) notFound();
  const scope = RepositoryFactory.tenantResolver().resolve((await headers()).get('host'));
  let data;
  try {
    data = await getEnding(
      { repo: RepositoryFactory.forms(), codec: RepositoryFactory.sessionCodec() },
      { formId, scope },
    );
  } catch (error) {
    if (error instanceof FormNotFoundError) notFound();
    throw error;
  }
  return (
    <FormShell brand={data.brand} intro={data.intro}>
      <RestartButton formId={formId} variant="icon" />
      <div className="text-center">
        <h2 className="text-foreground text-2xl font-semibold">{data.ending.title}</h2>
        {data.ending.description ? <p className="text-muted-foreground mt-2">{data.ending.description}</p> : null}
        {data.ending.redirectUrl ? <AutoRedirect url={data.ending.redirectUrl} /> : null}
        <RestartButton formId={formId} variant="text" />
      </div>
    </FormShell>
  );
}
