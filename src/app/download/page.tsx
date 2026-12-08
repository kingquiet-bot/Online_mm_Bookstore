import type { Metadata } from 'next';
import { getT } from '@/lib/locale';
import { DownloadClient } from './downloadclient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t('စာအုပ် ဒေါင်းလုဒ်'),
    robots: { index: false, follow: false, nocache: true },
    referrer: 'no-referrer',
  };
}

export default function DownloadPage() {
  return (
    <main className="download-page">
      <DownloadClient />
    </main>
  );
}
