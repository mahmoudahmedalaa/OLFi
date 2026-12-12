'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';

type PageKind = 'privacy' | 'terms' | 'contact';
type Content = { title: string; intro: string; sections: { title: string; text: string }[] };

// Grounded in the existing in-app privacy policy and terms, and website waitlist fields.
// Excludes draft address placeholders and unverified registration/security claims.
const content: Record<'en' | 'ar', Record<PageKind, Content>> = {
    en: {
        privacy: {
            title: 'Privacy Policy',
            intro: 'How information is used when you visit the OLFi website or use the app.',
            sections: [
                { title: 'Information you provide', text: 'The website waitlist asks for your name and email address. In the app, you may provide account information, financial details and information needed for an application.' },
                { title: 'How information is used', text: 'Waitlist details keep you informed about OLFi. Information in the app supports your account, debt tracking, savings estimates, offers and application updates.' },
                { title: 'Applications and sharing', text: 'Application information is shared with the bank you choose to apply to. Information may also be processed by service providers or disclosed when required by law. We do not sell your personal information for marketing.' },
                { title: 'Your choices', text: 'You can update your profile in the app. For requests to access, correct or delete your information, or to withdraw consent, contact mahmoudahmedalaa@gmail.com. Records may need to be retained where required by law.' },
            ],
        },
        terms: {
            title: 'Terms of Service',
            intro: 'By using OLFi, you agree to these terms. Read the Privacy Policy to understand how your information is used.',
            sections: [
                { title: 'What OLFi provides', text: 'OLFi helps you track debts, compare refinancing or consolidation options and submit applications. OLFi is not a bank. Approval and final finance terms are determined by the selected bank.' },
                { title: 'Estimates and offers', text: 'Savings shown by the website calculator are illustrative estimates based on your inputs and an assumed rate reduction. They are not a confirmed finance offer or a guarantee of savings.' },
                { title: 'Your responsibilities', text: 'Provide accurate and current information, protect your account credentials and use the service lawfully. Do not submit false financial or identity documents.' },
                { title: 'Applications', text: 'Submitting an application authorizes OLFi to share the information needed with your selected bank. Processing times, approval and the final offer depend on the bank.' },
                { title: 'Changes and questions', text: 'These terms may be updated as the service changes. For questions about using OLFi, contact ahmedfagiry@gmail.com.' },
            ],
        },
        contact: {
            title: 'Contact OLFi', intro: 'Choose the contact that matches your question.',
            sections: [
                { title: 'Ahmed Osman', text: 'For questions about OLFi and help with your account: ahmedfagiry@gmail.com' },
                { title: 'Mahmoud Alaaeldin', text: 'For questions about OLFi or requests to access, correct or delete your information: mahmoudahmedalaa@gmail.com' },
                { title: 'Get launch updates', text: 'Join the waitlist on our home page to hear about OLFi availability.' },
            ],
        },
    },
    ar: {
        privacy: {
            title: 'سياسة الخصوصية', intro: 'كيفية استخدام المعلومات عند زيارة موقع OLFi أو استخدام التطبيق.',
            sections: [
                { title: 'المعلومات التي تقدمها', text: 'تطلب قائمة الانتظار في الموقع اسمك وبريدك الإلكتروني. وفي التطبيق، قد تقدم معلومات الحساب والبيانات المالية والمعلومات اللازمة لتقديم طلب.' },
                { title: 'استخدام المعلومات', text: 'نستخدم بيانات قائمة الانتظار لإطلاعك على أخبار OLFi. وتُستخدم معلومات التطبيق لإدارة حسابك ومتابعة ديونك وتقدير التوفير وعرض الخيارات وتحديث حالة طلباتك.' },
                { title: 'الطلبات ومشاركة المعلومات', text: 'تُشارك معلومات الطلب مع البنك الذي تختار التقديم إليه. وقد يعالج مزودو الخدمات المعلومات أو تُكشف عندما يقتضي القانون ذلك. لا نبيع معلوماتك الشخصية لأغراض التسويق.' },
                { title: 'خياراتك', text: 'يمكنك تعديل ملفك الشخصي في التطبيق. لطلب الوصول إلى معلوماتك أو تصحيحها أو حذفها أو سحب موافقتك، تواصل عبر mahmoudahmedalaa@gmail.com. قد نحتاج إلى الاحتفاظ ببعض السجلات عندما يقتضي القانون ذلك.' },
            ],
        },
        terms: {
            title: 'شروط الخدمة', intro: 'باستخدام OLFi، فإنك توافق على هذه الشروط. اقرأ سياسة الخصوصية لمعرفة كيفية استخدام معلوماتك.',
            sections: [
                { title: 'خدمات OLFi', text: 'يساعدك OLFi على متابعة الديون ومقارنة خيارات إعادة التمويل أو توحيد الديون وتقديم الطلبات. OLFi ليس بنكًا. يحدد البنك المختار الموافقة وشروط التمويل النهائية.' },
                { title: 'التقديرات والعروض', text: 'التوفير المعروض في حاسبة الموقع تقديري، ويعتمد على القيم التي تدخلها وافتراض انخفاض نسبة الربح. ولا يمثل عرض تمويل مؤكدًا أو ضمانًا للتوفير.' },
                { title: 'مسؤولياتك', text: 'قدم معلومات دقيقة وحديثة، واحمِ بيانات الدخول إلى حسابك، واستخدم الخدمة بصورة قانونية. لا تقدم مستندات مالية أو وثائق هوية غير صحيحة.' },
                { title: 'الطلبات', text: 'عند تقديم طلب، فإنك تسمح لـ OLFi بمشاركة المعلومات اللازمة مع البنك الذي اخترته. تعتمد مدة المعالجة والموافقة والعرض النهائي على البنك.' },
                { title: 'التغييرات والاستفسارات', text: 'قد تتغير هذه الشروط مع تطور الخدمة. للاستفسار عن استخدام OLFi، تواصل عبر ahmedfagiry@gmail.com.' },
            ],
        },
        contact: {
            title: 'تواصل مع OLFi', intro: 'اختر جهة التواصل المناسبة لاستفسارك.',
            sections: [
                { title: 'أحمد عثمان', text: 'للاستفسار عن OLFi أو المساعدة في حسابك: ahmedfagiry@gmail.com' },
                { title: 'محمود علاء الدين', text: 'للاستفسار عن OLFi أو طلب الوصول إلى معلوماتك أو تصحيحها أو حذفها: mahmoudahmedalaa@gmail.com' },
                { title: 'أخبار الإطلاق', text: 'انضم لقائمة الانتظار في الصفحة الرئيسية لمعرفة آخر أخبار توفر OLFi.' },
            ],
        },
    },
};

function ContactText({ text }: { text: string }) {
    return text.split(/(\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b)/g).map((part, index) => /^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(part)
        ? <a key={index} href={`mailto:${part}`} dir="ltr" className="inline-block text-brand-teal underline underline-offset-4 hover:text-white">{part}</a>
        : part);
}

export function InformationPage({ kind }: { kind: PageKind }) {
    const { language, setLanguage } = useLanguage();
    const page = content[language][kind];
    const labels = language === 'ar'
        ? { home: 'الصفحة الرئيسية', privacy: 'سياسة الخصوصية', terms: 'شروط الخدمة', contact: 'تواصل معنا', waitlist: 'انضم لقائمة الانتظار' }
        : { home: 'Back to home', privacy: 'Privacy Policy', terms: 'Terms of Service', contact: 'Contact', waitlist: 'Join waitlist' };
    return (
        <div className="min-h-screen bg-base-dark text-base-beige">
            <header className="mx-auto flex max-w-4xl items-center justify-between gap-6 px-6 py-8">
                <Link href="/" aria-label={labels.home}><Image src="/assets/olfi-logo.png" alt="OLFi" width={79} height={32} /></Link>
                <button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')} className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10">{language === 'en' ? 'العربية' : 'English'}</button>
            </header>
            <main className="mx-auto max-w-4xl px-6 pb-16 pt-8">
                <Link href="/" className="text-brand-teal underline underline-offset-4">{labels.home}</Link>
                <h1 className="mb-5 mt-8 text-4xl font-semibold tracking-tight sm:text-5xl">{page.title}</h1>
                <p className="max-w-2xl text-lg leading-relaxed text-white/75">{page.intro}</p>
                <div className="mt-12 space-y-9">
                    {page.sections.map(section => <section key={section.title}>
                        <h2 className="mb-3 text-xl font-semibold">{section.title}</h2>
                        <p className="max-w-2xl leading-relaxed text-white/75"><ContactText text={section.text} /></p>
                    </section>)}
                </div>
                {kind === 'contact' && <Link href="/#waitlist" className="mt-8 inline-flex rounded-lg bg-brand-teal px-6 py-3 font-semibold text-base-dark hover:bg-white">{labels.waitlist}</Link>}
            </main>
            <footer className="border-t border-white/10 px-6 py-8">
                <nav aria-label={language === 'ar' ? 'روابط المعلومات' : 'Information links'} className="mx-auto flex max-w-4xl flex-wrap gap-x-6 gap-y-3 text-sm text-white/75">
                    {(['privacy', 'terms', 'contact'] as const).map(route => <Link key={route} href={`/${route}`} aria-current={kind === route ? 'page' : undefined} className="underline-offset-4 hover:underline">{labels[route]}</Link>)}
                </nav>
            </footer>
        </div>
    );
}
