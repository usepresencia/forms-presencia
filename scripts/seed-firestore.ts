/**
 * Grava os formulários de exemplo (fixtures) no emulador do Firestore.
 * Uso: FIRESTORE_EMULATOR_HOST=localhost:8080 FIREBASE_PROJECT_ID=<projeto> npm run seed:firestore
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { mockBrands, mockForms } from '../src/api/infrastructure/repositories/mock/fixtures';

async function main() {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    console.error('Defina FIRESTORE_EMULATOR_HOST: o seed só roda no emulador.');
    process.exit(1);
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    console.error('Defina FIREBASE_PROJECT_ID com o mesmo projeto do web-admin-console.');
    process.exit(1);
  }
  const db = getFirestore(initializeApp({ projectId }));
  const now = Timestamp.now();
  for (const { id, tenantId, version, status, intro, questions, ending } of mockForms) {
    const tenantName = mockBrands.find((brand) => brand.tenantId === tenantId)?.name ?? tenantId;
    // JSON remove as chaves undefined, que o Firestore recusa; os Timestamps entram depois.
    const content = JSON.parse(JSON.stringify({ intro, questions, ending }));
    await db
      .collection('forms')
      .doc(id)
      .set({
        ...content,
        status,
        version,
        closesAt: null,
        tenantId,
        tenantName,
        authorUid: 'seed',
        authorName: 'Seed',
        createdAt: now,
        updatedAt: now,
      });
    console.info(`forms/${id} (${status})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
