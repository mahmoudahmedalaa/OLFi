'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import Image from 'next/image';

const fadeUp = {
    hidden: { opacity: 0, y: 40 },
    show: { opacity: 1, y: 0 },
};

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.2 } },
};

export function Footer() {
    const t = useTranslations('footer');
    return (
        <footer className="bg-[#011011] border-t border-white/5 pt-24 pb-8 overflow-hidden">
            {/* Massive CTA */}
            <motion.div
                variants={stagger}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-100px" }}
                className="container mx-auto px-6 max-w-7xl border-b border-white/10 pb-24"
            >
                <motion.h2
                    variants={fadeUp}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }}
                    className="text-4xl sm:text-7xl md:text-8xl lg:text-[104px] leading-[0.92] font-bold tracking-tighter text-brand-teal italic mb-12 text-center uppercase break-words"
                >
                    {t('headline')}
                </motion.h2>

                <motion.div
                    variants={fadeUp}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] as const }}
                    className="flex justify-center"
                >
                    <Link
                        href="/#waitlist"
                        className="bg-transparent text-base-beige border border-white/10 hover:bg-white hover:text-base-dark text-lg font-medium px-8 md:px-12 py-4 md:py-5 rounded-lg transition-all duration-300 flex items-center justify-center gap-3 w-full sm:w-auto"
                    >
                        {t('download')}
                    </Link>
                </motion.div>
            </motion.div>

            {/* Footer Bottom */}
            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="container mx-auto px-6 max-w-7xl pt-8 flex flex-col md:flex-row items-center justify-between gap-6"
            >
                <Link href="/" className="flex items-center">
                    <Image src="/assets/olfi-logo.png" alt="OLFi Logo" width={79} height={32} className="opacity-90 hover:opacity-100 transition-opacity" />
                </Link>

                <div className="flex flex-wrap justify-center gap-6 text-sm text-white/70">
                    <Link href="/privacy" className="hover:text-base-beige transition-colors">{t('privacy')}</Link>
                    <Link href="/terms" className="hover:text-base-beige transition-colors">{t('terms')}</Link>
                    <Link href="/contact" className="hover:text-base-beige transition-colors">{t('contact')}</Link>
                </div>

                <div className="text-sm text-white/60 text-center md:text-right">
                    &copy; {new Date().getFullYear()} {t('rights')} <br className="md:hidden" /> {t('reserved')}
                </div>
            </motion.div>
        </footer>
    );
}
