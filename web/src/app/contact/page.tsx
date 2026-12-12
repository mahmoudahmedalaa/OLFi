import type { Metadata } from 'next';
import { InformationPage } from '@/components/InformationPage';

export const metadata: Metadata = { title: 'Contact | OLFi' };

export default function Page() {
    return <InformationPage kind="contact" />;
}
