import type { Metadata } from 'next';
import { InformationPage } from '@/components/InformationPage';

export const metadata: Metadata = { title: 'Privacy Policy | OLFi' };

export default function Page() {
    return <InformationPage kind="privacy" />;
}
