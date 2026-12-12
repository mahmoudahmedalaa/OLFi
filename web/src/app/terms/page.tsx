import type { Metadata } from 'next';
import { InformationPage } from '@/components/InformationPage';

export const metadata: Metadata = { title: 'Terms of Service | OLFi' };

export default function Page() {
    return <InformationPage kind="terms" />;
}
