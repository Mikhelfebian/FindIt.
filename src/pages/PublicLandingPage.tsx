import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  CountUpNumber,
  FloatingElement,
  NeoButtonMotion,
  NeoCardMotion,
  StaggerContainer,
  StaggerItem,
  StampPop,
} from '../components/motion/MotionPrimitives';
import { NEO_EASE, NEO_SPRING } from '../components/motion/motionTokens';
import Magnet from '../components/motion/Magnet';
import { ScrollWordTitle } from '../components/motion/ScrollWordTitle';
import {
  IconArrowRight,
  IconArrowUp,
  IconCheckCircle,
  IconChevronDown,
  IconClock,
  IconCompass,
  IconLock,
  IconPackage,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconShield,
  IconShieldCheck,
  IconUser,
  IconUsers,
} from '../components/ui/Icons';
import { BrandLogo } from '../components/ui/BrandLogo';
import { NeoSkeletonBlock, TableRowSkeleton } from '../components/ui/NeoSkeleton';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge, StatusPulseDot } from '../components/ui/StatusBadge';
import teknikFacultyImg from '../assets/teknik.jpg';
import { useFindIt } from '../store/findItStore';
import { useLenisScroll } from '../store/lenisStore';
import type { ReportKind } from '../types/findit';

gsap.registerPlugin(ScrollTrigger);

type FaqCategory = 'umum' | 'pelaporan' | 'klaim';

const FAQ_DATA: Record<FaqCategory, Array<{ num: string; q: string; a: string }>> = {
  umum: [
    {
      num: '01',
      q: 'Mengapa foto dan detail lokasi barang tidak ditampilkan di Dashboard Publik?',
      a: 'Untuk mencegah klaim palsu oleh pihak yang tidak bertanggung jawab. Detail ciri khusus, foto barang, dan lokasi penemuan hanya digunakan oleh Satpam Dalam sebagai bahan verifikasi saat pemilik asli datang mengambil barang.',
    },
    {
      num: '02',
      q: 'Di mana lokasi Pos Satpam Dalam FT Unmul untuk menyerahkan atau mengambil barang?',
      a: 'Pos Satpam Dalam terletak di area gerbang utama gedung dekanat Fakultas Teknik Universitas Mulawarman, Samarinda. Layanan aktif setiap Senin–Jumat pukul 07:30–17:00 WITA.',
    },
    {
      num: '03',
      q: 'Apa saja syarat yang harus dibawa saat mengambil barang yang diklaim?',
      a: 'Anda wajib membawa Kartu Tanda Mahasiswa (KTM), ID Staf, atau KTP asli, menunjukkan akun FindIT Anda, serta menyebutkan ciri khusus barang di hadapan petugas satpam.',
    },
    {
      num: '04',
      q: 'Berapa lama barang temuan disimpan di Pos Satpam Dalam?',
      a: 'Barang temuan disimpan aman di loker Pos Satpam Dalam hingga 90 hari kalender sejak tanggal pencatatan sebelum diserahkan ke bagian inventaris fakultas.',
    },
  ],
  pelaporan: [
    {
      num: '01',
      q: 'Apakah saya harus memiliki akun untuk melaporkan barang hilang atau ditemukan?',
      a: 'Ya. Mahasiswa dan staf login menggunakan NIM atau NIP yang terdaftar agar seluruh laporan terverifikasi. Jika ada tamu atau petugas kebersihan tanpa akun yang menemukan barang, serahkan ke Pos Satpam Dalam untuk diinput sebagai Temuan Walk-in.',
    },
    {
      num: '02',
      q: 'Kapan laporan Barang Ditemukan muncul di Dashboard Publik?',
      a: 'Laporan Barang Ditemukan baru tayang di Dashboard Publik setelah barang fisik diserahkan dan dikonfirmasi penerimaannya oleh petugas Pos Satpam Dalam.',
    },
    {
      num: '03',
      q: 'Apa format dan ukuran maksimal foto yang bisa diunggah?',
      a: 'Sistem mendukung unggahan foto berformat JPG, PNG, atau WEBP dengan batas ukuran maksimal 3 MB per file. Foto bersifat wajib untuk laporan Barang Ditemukan dan opsional untuk Barang Hilang.',
    },
    {
      num: '04',
      q: 'Bagaimana cara kerja fitur rekomendasi pencocokan otomatis?',
      a: 'Sistem mencocokkan kategori dan kata kunci nama barang antara laporan Barang Hilang Anda dengan barang temuan yang tersimpan di Pos Satpam Dalam. Rekomendasi muncul di menu Riwayat Laporan.',
    },
  ],
  klaim: [
    {
      num: '01',
      q: 'Bagaimana alur verifikasi 2 lapis pada pengajuan klaim?',
      a: 'Lapis 1 adalah verifikasi online oleh Satpam terhadap ciri khusus dan bukti yang Anda kirim. Jika disetujui, status berubah menjadi Disetujui/Menunggu Pengambilan untuk lanjut ke Lapis 2: verifikasi identitas fisik (KTM/ID Staf/KTP) di pos.',
    },
    {
      num: '02',
      q: 'Bagaimana jika Satpam meminta informasi tambahan pada klaim saya?',
      a: 'Buka menu Klaim Barang pada dashboard Anda. Anda akan melihat catatan pertanyaan dari petugas Satpam dan dapat mengirimkan jawaban detail atau foto bukti tambahan langsung dari modal detail klaim.',
    },
    {
      num: '03',
      q: 'Mengapa klaim saya bisa ditolak oleh petugas?',
      a: 'Klaim ditolak apabila ciri khusus yang disebutkan tidak cocok dengan fisik barang yang tersimpan di pos. Petugas wajib menuliskan alasan penolakan yang tercatat di sistem.',
    },
    {
      num: '04',
      q: 'Apakah pengambilan barang dapat diwakilkan oleh teman?',
      a: 'Untuk menjaga keamanan kepemilikan, pengambilan wajib dilakukan oleh pengklaim dengan membawa kartu identitas asli sesuai akun yang mengajukan klaim.',
    },
  ],
};

export const PublicLandingPage: React.FC = () => {
  const { publicReports, settings, currentUser, navigateTo } = useFindIt();
  const { scrollTo, refreshScroll } = useLenisScroll();
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'Semua' | ReportKind>('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [faqTab, setFaqTab] = useState<FaqCategory>('umum');
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<'beranda' | 'hilang' | 'temuan' | 'alur-kerja' | 'faq'>(
    'beranda'
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const heroTopCardRef = useRef<HTMLDivElement | null>(null);
  const heroBottomCardRef = useRef<HTMLDivElement | null>(null);
  const alurRef = useRef<HTMLElement | null>(null);
  const alurLineRef = useRef<HTMLDivElement | null>(null);

  // GSAP ScrollTrigger choreography & smooth scroll progress
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rootEl = rootRef.current;
    if (prefersReduced || !rootEl) return;

    const ctx = gsap.context(() => {
      // 1. Top reading progress bar across the landing page
      if (scrollProgressRef.current) {
        gsap.fromTo(
          scrollProgressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: rootEl,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.35,
            },
          }
        );
      }

      // 2. Smooth scrubbed parallax on Hero floating KPI cards
      if (heroRef.current && heroTopCardRef.current) {
        gsap.fromTo(
          heroTopCardRef.current,
          { y: -8 },
          {
            y: 14,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      }

      if (heroRef.current && heroBottomCardRef.current) {
        gsap.fromTo(
          heroBottomCardRef.current,
          { y: 12 },
          {
            y: -12,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      }

      // 3. Smooth scrubbed progress line in Alur Kerja stepper
      if (alurRef.current && alurLineRef.current) {
        gsap.fromTo(
          alurLineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: alurRef.current,
              start: 'top 75%',
              end: 'bottom 60%',
              scrub: 0.5,
            },
          }
        );
      }

      // 4. Hero headline word-by-word ScrollTrigger reveal
      const heroWords = rootEl.querySelectorAll<HTMLElement>('.hero-word-unit');
      if (heroWords.length > 0) {
        gsap.fromTo(
          heroWords,
          { yPercent: 115, opacity: 0, rotate: 1.5 },
          {
            yPercent: 0,
            opacity: 1,
            rotate: 0,
            duration: 0.62,
            stagger: 0.065,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top 95%',
              once: true,
            },
          }
        );
      }
    }, rootRef);

    const refreshTimer = window.setTimeout(() => {
      refreshScroll();
    }, 280);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, [refreshScroll]);

  // Lenis smooth scroll with sticky-navbar offset
  const scrollToSection = useCallback(
    (sectionId: string) => {
      if (sectionId === 'beranda') setActiveNav('beranda');
      else if (sectionId === 'alur-kerja') setActiveNav('alur-kerja');
      else if (sectionId === 'faq') setActiveNav('faq');
      const targetEl = document.getElementById(sectionId);
      if (!targetEl) return;
      scrollTo(targetEl, { offset: -72, duration: 1.05 });
    },
    [scrollTo]
  );

  // The public view already applies the safe visibility rules on the server.
  const publicItems = publicReports;

  const storedBySatpamCount = useMemo(
    () =>
      publicReports.filter(
        (r) =>
          r.kind === 'Barang Ditemukan' &&
          (r.status === 'Diterima Satpam' ||
            r.status === 'Dalam Proses Klaim' ||
            r.status === 'Menunggu Pengambilan')
      ).length,
    [publicReports]
  );

  const activeLostCount = useMemo(
    () =>
      publicReports.filter(
        (r) =>
          r.kind === 'Barang Hilang' &&
          (r.status === 'Belum Ditemukan' || r.status === 'Ada Kecocokan')
      ).length,
    [publicReports]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publicItems.filter((item) => {
      const matchesKind = kindFilter === 'Semua' || item.kind === kindFilter;
      const matchesQuery = q === '' || item.name.toLowerCase().includes(q);
      return matchesKind && matchesQuery;
    });
  }, [publicItems, searchQuery, kindFilter]);

  const pageSize = 6;
  const paginatedItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleNavFilter = (kind: ReportKind) => {
    setKindFilter(kind);
    setCurrentPage(1);
    setActiveNav(kind === 'Barang Hilang' ? 'hilang' : 'temuan');
    scrollToSection('dashboard-publik');
  };

  const handlePrimaryAuthAction = () => {
    if (!currentUser) {
      navigateTo('login');
      return;
    }
    if (currentUser.role === 'pelapor') navigateTo('pelapor-dashboard');
    else if (currentUser.role === 'satpam') navigateTo('satpam-dashboard');
    else navigateTo('admin-dashboard');
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-zinc-50 text-zinc-900 overflow-x-clip">
      {/* 1. TOP NAVBAR (Full-width bar; floating pill only on desktop when scrolled) */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 pointer-events-none transition-[padding] duration-300 ease-out ${
          isScrolled ? 'md:pt-3 md:px-4 lg:px-8' : ''
        }`}
      >
        <motion.div
          layout
          transition={NEO_SPRING}
          className={`pointer-events-auto relative mx-auto w-full bg-white overflow-hidden transition-[border-radius,box-shadow,max-width,height] duration-300 ease-out h-16 sm:h-[72px] rounded-none border-b-2 border-neo border-x-0 border-t-0 shadow-neo-1 ${
            isScrolled
              ? 'md:max-w-7xl md:h-16 md:rounded-full md:border-2 md:border-neo md:shadow-neo-3'
              : ''
          }`}
        >
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="flex items-center gap-2.5 text-left shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
            >
              <motion.div
                whileHover={{ rotate: -6 }}
                transition={NEO_SPRING}
                className="shrink-0"
              >
                <BrandLogo sizeClass="w-9 h-9" />
              </motion.div>
              <span className="font-bold text-xl tracking-tight text-zinc-900">FindIT.</span>
            </button>

            <nav className="hidden md:flex items-center gap-6">
              <button
                type="button"
                onClick={() => scrollToSection('beranda')}
                className={`text-sm pb-1 transition-colors duration-150 ${
                  activeNav === 'beranda'
                    ? 'font-semibold text-orange-600 border-b-2 border-orange-500'
                    : 'font-medium text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => handleNavFilter('Barang Hilang')}
                className={`text-sm pb-1 transition-colors duration-150 ${
                  activeNav === 'hilang'
                    ? 'font-semibold text-orange-600 border-b-2 border-orange-500'
                    : 'font-medium text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Barang Hilang
              </button>
              <button
                type="button"
                onClick={() => handleNavFilter('Barang Ditemukan')}
                className={`text-sm pb-1 transition-colors duration-150 ${
                  activeNav === 'temuan'
                    ? 'font-semibold text-orange-600 border-b-2 border-orange-500'
                    : 'font-medium text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Barang Ditemukan
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('alur-kerja')}
                className={`text-sm pb-1 transition-colors duration-150 ${
                  activeNav === 'alur-kerja'
                    ? 'font-semibold text-orange-600 border-b-2 border-orange-500'
                    : 'font-medium text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Alur Kerja
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className={`text-sm pb-1 transition-colors duration-150 ${
                  activeNav === 'faq'
                    ? 'font-semibold text-orange-600 border-b-2 border-orange-500'
                    : 'font-medium text-zinc-600 hover:text-zinc-900'
                }`}
              >
                FAQ
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <Magnet
                padding={50}
                magnetStrength={3.5}
                maxOffset={7}
                wrapperClassName="hidden sm:inline-block"
              >
                <NeoButtonMotion
                  type="button"
                  onClick={() => scrollToSection('dashboard-publik')}
                  className="neo-btn-secondary h-10 px-4 rounded-full"
                >
                  Cari Barang
                </NeoButtonMotion>
              </Magnet>
              <Magnet padding={55} magnetStrength={3.5} maxOffset={7}>
                <NeoButtonMotion
                  type="button"
                  onClick={handlePrimaryAuthAction}
                  className="neo-btn-primary h-9 sm:h-10 px-4 sm:px-5 rounded-full"
                >
                  <span>{currentUser ? 'Dashboard' : 'Masuk'}</span>
                  <span className="hidden sm:inline">{currentUser ? '' : '(Login)'}</span>
                  <IconArrowRight size={16} />
                </NeoButtonMotion>
              </Magnet>
            </div>
          </div>

          {/* GSAP Scroll Progress Bar */}
          <div
            ref={scrollProgressRef}
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 origin-left scale-x-0 pointer-events-none"
          />
        </motion.div>
      </header>

      {/* Fixed Header Spacer (prevents layout jump when scrolled) */}
      <div className="h-16 sm:h-[72px]" aria-hidden="true" />

      <main>
        {/* 2. HERO SECTION */}
        <section ref={heroRef} id="beranda" className="w-full bg-white py-10 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: NEO_EASE }}
              className="lg:col-span-7 flex flex-col items-start"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-orange-50 border-2 border-neo shadow-neo-1 rounded-full mb-6">
                <StatusPulseDot colorClass="bg-orange-500" />
                <span className="text-xs font-bold text-orange-700">
                  {settings.servicePostName}
                </span>
              </div>

              <h1 className="font-bold text-3xl sm:text-4xl lg:text-5xl leading-[1.14] tracking-tight text-zinc-900 mb-6">
                <span className="inline-block overflow-hidden align-bottom py-[0.06em] -my-[0.06em]">
                  <span className="hero-word-unit inline-block will-change-transform">Temukan</span>
                </span>{' '}
                <StampPop className="bg-orange-500 text-white border-2 border-neo px-3 py-0.5 rounded-lg shadow-neo-2 mx-1 my-1">
                  Barang Hilang
                </StampPop>{' '}
                {['di', 'Kampus', 'Lebih', 'Aman'].map((word, idx, arr) => (
                  <React.Fragment key={word}>
                    <span className="inline-block overflow-hidden align-bottom py-[0.06em] -my-[0.06em]">
                      <span className="hero-word-unit inline-block will-change-transform">
                        {word}
                      </span>
                    </span>
                    {idx < arr.length - 1 ? ' ' : null}
                  </React.Fragment>
                ))}
              </h1>

              <p className="text-base leading-relaxed text-zinc-600 max-w-2xl mb-8">
                Sistem informasi terpusat untuk pelaporan barang hilang, pencatatan barang temuan,
                pencocokan otomatis, dan klaim terverifikasi di {settings.servicePostName}.
              </p>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                <Magnet
                  padding={85}
                  magnetStrength={2.4}
                  maxOffset={12}
                  tilt={4}
                  wrapperClassName="w-full sm:w-auto"
                  innerClassName="w-full sm:w-auto"
                >
                  <NeoButtonMotion
                    type="button"
                    onClick={handlePrimaryAuthAction}
                    className="neo-btn-primary w-full sm:w-auto h-11 px-6 rounded-full"
                  >
                    <span>{currentUser ? 'Buka Portal Saya' : 'Masuk untuk Melapor'}</span>
                    <IconArrowRight size={16} />
                  </NeoButtonMotion>
                </Magnet>
                <Magnet
                  padding={75}
                  magnetStrength={2.8}
                  maxOffset={10}
                  tilt={3}
                  wrapperClassName="w-full sm:w-auto"
                  innerClassName="w-full sm:w-auto"
                >
                  <NeoButtonMotion
                    type="button"
                    onClick={() => scrollToSection('dashboard-publik')}
                    className="neo-btn-secondary w-full sm:w-auto h-11 px-6 rounded-full"
                  >
                    Lihat Dashboard Publik
                  </NeoButtonMotion>
                </Magnet>
              </div>
            </motion.div>

            {/* Right Framed Visual Card + 2 Responsive KPI Cards */}
            <div className="lg:col-span-5 relative sm:pt-4 sm:pb-6 sm:px-2">
              <FloatingElement amplitude={4} duration={5.6} delay={0.3} rotate={0}>
                <NeoCardMotion
                  initial={{ scale: 0.96, y: 14, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  transition={{ duration: 0.35, ease: NEO_EASE }}
                  className="relative rounded-xl border-2 border-neo shadow-neo-4 overflow-hidden bg-zinc-100 h-[250px] sm:h-[360px] flex flex-col justify-between p-4"
                >
                  <img
                    src={teknikFacultyImg}
                    alt="Gedung Fakultas Teknik Universitas Mulawarman"
                    className="absolute inset-0 w-full h-full object-cover object-center select-none"
                    loading="eager"
                    decoding="async"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/15 to-zinc-950/35"
                  />

                  <div className="relative z-10 flex items-center justify-between sm:justify-start gap-2">
                    <span className="px-3 py-1 rounded-full bg-white text-zinc-900 border-2 border-neo shadow-neo-1 text-[11px] font-bold uppercase tracking-wider truncate">
                      FT UNMUL • SAMARINDA
                    </span>
                    <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-500 text-white border-2 border-neo shadow-neo-1 shrink-0">
                      POS DALAM
                    </span>
                  </div>

                  <div className="relative z-10 text-xs font-medium text-zinc-100 flex items-center justify-between sm:justify-end gap-2">
                    <span className="sm:hidden truncate drop-shadow-sm">
                      Gedung Fakultas Teknik Unmul
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-950/85 border-2 border-white/80 font-mono font-bold text-white shrink-0">
                      <span className="hidden sm:inline">Gedung FT Unmul - </span>07:30-17:00 WITA
                    </span>
                  </div>
                </NeoCardMotion>
              </FloatingElement>

              {/* Stacked 2-column KPI grid on <640px mobile -> Floating Cards on sm:+ */}
              <div className="mt-4 grid grid-cols-2 gap-4 sm:mt-0 sm:block">
                {/* Floating Card Top-Right */}
                <div ref={heroTopCardRef} className="sm:absolute sm:-top-2 sm:-right-3 z-10">
                  <FloatingElement amplitude={8} duration={3.6} delay={0} rotate={0.6}>
                    <NeoCardMotion
                      initial={{ opacity: 0, y: 14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ ...NEO_SPRING, delay: 0.14 }}
                      className="neo-card p-3 sm:p-4 flex items-center gap-3 sm:max-w-[248px] h-full"
                    >
                      <div className="w-9 h-9 rounded-lg bg-emerald-50 border-2 border-neo shadow-neo-1 flex items-center justify-center shrink-0 text-emerald-700">
                        <IconShieldCheck size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm sm:text-base text-zinc-900 leading-tight">
                          <span className="font-mono">
                            <CountUpNumber target={storedBySatpamCount} />
                          </span>{' '}
                          Diterima Satpam
                        </div>
                        <div className="text-xs text-zinc-500 truncate">
                          Tersimpan aman di pos
                        </div>
                      </div>
                    </NeoCardMotion>
                  </FloatingElement>
                </div>

                {/* Floating Card Bottom-Left */}
                <div ref={heroBottomCardRef} className="sm:absolute sm:bottom-0 sm:-left-4 z-10">
                  <FloatingElement amplitude={10} duration={4.4} delay={0.8} rotate={-0.6}>
                    <NeoCardMotion
                      initial={{ opacity: 0, y: 14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ ...NEO_SPRING, delay: 0.24 }}
                      className="neo-card p-3 sm:p-4 flex items-center gap-3 sm:max-w-[232px] h-full"
                    >
                      <div className="w-9 h-9 rounded-lg bg-orange-50 border-2 border-neo shadow-neo-1 flex items-center justify-center shrink-0 text-orange-600">
                        <IconSearch size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm sm:text-base text-zinc-900 leading-tight">
                          <span className="font-mono">
                            <CountUpNumber target={activeLostCount} />
                          </span>{' '}
                          Barang Hilang
                        </div>
                        <div className="text-xs text-zinc-500 truncate">
                          Laporan aktif dicari
                        </div>
                      </div>
                    </NeoCardMotion>
                  </FloatingElement>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. DASHBOARD PUBLIK - STRICTLY 3 COLUMNS */}
        <section
          id="dashboard-publik"
          className="w-full bg-canvas-grey border-t-2 border-b-2 border-neo py-12 sm:py-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
              <div>
                <ScrollWordTitle
                  as="h2"
                  text="Dashboard Publik Barang"
                  className="font-bold text-2xl sm:text-3xl leading-tight tracking-tight text-zinc-900 mb-2"
                />
                <p className="text-sm text-zinc-600 max-w-prose">
                  Cek ketersediaan barang Anda sebelum datang ke pos.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border-2 border-neo rounded-full shadow-neo-1 self-start md:self-auto">
                <StatusPulseDot colorClass="bg-orange-500" />
                <IconRefresh size={14} className="text-orange-500" />
                <span className="text-xs font-bold tracking-wide text-zinc-900">
                  DATA REAL-TIME POS SATPAM
                </span>
              </div>
            </div>

            <NeoCardMotion enterOnView hoverLift={false} className="neo-card overflow-hidden">
              {/* Top Security Notice Banner */}
              <div className="p-4 sm:p-6 pb-0">
                <div className="bg-orange-50 border-2 border-neo rounded-xl px-4 py-3.5 flex items-start sm:items-center gap-3 shadow-neo-1">
                  <div className="w-8 h-8 rounded-lg bg-orange-500 border-2 border-neo flex items-center justify-center text-white shrink-0">
                    <IconLock size={16} />
                  </div>
                  <p className="text-sm font-medium text-zinc-900 leading-relaxed max-w-prose">
                    {settings.publicSecurityNotice}
                  </p>
                </div>
              </div>

              {/* Search & Sliding Filter Pill Toolbar */}
              <div className="p-4 sm:p-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                <div className="relative flex-1 md:max-w-md">
                  <IconSearch
                    size={16}
                    className="text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="text"
                    maxLength={100}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Cari nama barang, misal: Kunci Motor, Tumbler, KTM..."
                    className="neo-input pl-10"
                  />
                </div>

                <div
                  role="tablist"
                  className="w-full md:w-auto grid grid-cols-3 md:inline-flex items-center p-1 bg-zinc-100 border-2 border-neo rounded-lg gap-1 shadow-neo-1"
                >
                  {(['Semua', 'Barang Hilang', 'Barang Ditemukan'] as const).map((tab) => {
                    const active = kindFilter === tab;
                    const mobileLabel =
                      tab === 'Semua' ? 'Semua' : tab === 'Barang Hilang' ? 'Hilang' : 'Temuan';
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => {
                          setKindFilter(tab);
                          setCurrentPage(1);
                        }}
                        className={`relative px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 text-center truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                          active ? 'text-white font-bold' : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="publicFilterPill"
                            transition={NEO_SPRING}
                            className="absolute inset-0 bg-orange-500 border-2 border-neo rounded-lg shadow-neo-1"
                          />
                        )}
                        <span className="relative z-10 sm:hidden">{mobileLabel}</span>
                        <span className="relative z-10 hidden sm:inline">{tab}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Compact List (<640px) - Zero Horizontal Scroll */}
              <div className="sm:hidden border-t-2 border-neo divide-y divide-zinc-200/80">
                {isLoading ? (
                  <div className="p-4 space-y-3">
                    {Array.from({ length: 4 }).map((_, idx) => (
                      <div key={`mob-skel-${idx}`} className="space-y-2 py-1">
                        <NeoSkeletonBlock className="h-5 w-3/4" />
                        <div className="flex items-center gap-2">
                          <NeoSkeletonBlock className="h-6 w-24 rounded-full" />
                          <NeoSkeletonBlock className="h-6 w-28 rounded-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : paginatedItems.length === 0 ? (
                  <div className="py-8 px-4 text-center flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-zinc-100 border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900">
                      <IconSearch size={16} />
                    </div>
                    <span className="text-sm font-medium text-zinc-600">
                      Tidak ada barang yang cocok dengan pencarian Anda.
                    </span>
                  </div>
                ) : (
                  paginatedItems.map((item) => (
                    <div key={item.id} className="p-4 space-y-2 bg-white">
                      <div className="text-sm font-bold text-zinc-900 leading-snug">
                        {item.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-zinc-100 border-2 border-neo shadow-neo-1 text-xs font-bold text-zinc-900">
                          {item.kind}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop/Tablet STRICTLY 3 COLUMNS TABLE */}
              <div className="hidden sm:block overflow-x-auto border-t-2 border-neo">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-muted border-b-2 border-neo h-11">
                      <th className="py-3 px-6 text-xs font-bold uppercase tracking-wider text-zinc-900">
                        NAMA BARANG
                      </th>
                      <th className="py-3 px-6 text-xs font-bold uppercase tracking-wider text-zinc-900">
                        KATEGORI LAPORAN
                      </th>
                      <th className="py-3 px-6 text-xs font-bold uppercase tracking-wider text-zinc-900">
                        STATUS
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/80">
                    {isLoading ? (
                      <TableRowSkeleton columns={3} rows={5} />
                    ) : (
                      <AnimatePresence mode="popLayout">
                        {paginatedItems.length === 0 ? (
                          <motion.tr
                            key="public-empty"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                          >
                            <td colSpan={3} className="py-10 px-6 text-center">
                              <div className="flex flex-col items-center justify-center gap-2">
                                <div className="w-10 h-10 rounded-full bg-zinc-100 border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900">
                                  <IconSearch size={16} />
                                </div>
                                <span className="text-sm font-medium text-zinc-600">
                                  Tidak ada barang yang cocok dengan pencarian Anda.
                                </span>
                              </div>
                            </td>
                          </motion.tr>
                        ) : (
                          paginatedItems.map((item) => (
                            <motion.tr
                              key={item.id}
                              layout
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: -12 }}
                              transition={{ duration: 0.18, ease: NEO_EASE }}
                              className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150"
                            >
                              <td className="py-4 px-6 text-sm font-semibold text-zinc-900">
                                {item.name}
                              </td>
                              <td className="py-4 px-6">
                                <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-zinc-100 border-2 border-neo shadow-neo-1 text-xs font-bold text-zinc-900">
                                  {item.kind}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <StatusBadge status={item.status} />
                              </td>
                            </motion.tr>
                          ))
                        )}
                      </AnimatePresence>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationFooter
                totalItems={filteredItems.length}
                currentPage={currentPage}
                pageSize={pageSize}
                itemLabel="barang aktif"
                onPageChange={setCurrentPage}
                rightSlot={
                  <Magnet
                    padding={65}
                    magnetStrength={2.8}
                    maxOffset={8}
                    wrapperClassName="w-full sm:w-auto"
                    innerClassName="w-full sm:w-auto"
                  >
                    <NeoButtonMotion
                      type="button"
                      onClick={handlePrimaryAuthAction}
                      className="neo-btn-primary w-full sm:w-auto h-10 px-5 rounded-full"
                    >
                      <span>{currentUser ? 'Ajukan Klaim di Portal' : 'Login untuk Mengajukan Klaim'}</span>
                      <IconArrowRight size={16} />
                    </NeoButtonMotion>
                  </Magnet>
                }
              />
            </NeoCardMotion>
          </div>
        </section>

        {/* 4. GSAP SCROLL-DRIVEN ALUR KERJA SECTION */}
        <section ref={alurRef} id="alur-kerja" className="w-full bg-white py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <NeoCardMotion enterOnView className="neo-card p-6">
                <div className="w-11 h-11 rounded-lg bg-orange-50 border-2 border-neo shadow-neo-1 flex items-center justify-center text-orange-600 mb-5">
                  <IconShield size={20} />
                </div>
                <ScrollWordTitle
                  as="h2"
                  text={`Pusat Kendali: ${settings.servicePostName}`}
                  className="font-bold text-xl leading-snug tracking-tight text-zinc-900 mb-3"
                />
                <p className="text-sm text-zinc-600 mb-5 leading-relaxed max-w-prose">
                  Seluruh barang temuan wajib diserahkan secara fisik ke Pos Satpam Dalam Fakultas
                  Teknik. Sistem menerapkan verifikasi 2 lapis untuk memastikan barang kembali ke
                  pemilik sah.
                </p>
                <div className="space-y-3 pt-4 border-t-2 border-neo">
                  <div className="flex items-center gap-3 text-sm font-semibold text-zinc-900">
                    <IconCheckCircle size={16} className="text-emerald-600" />
                    <span>Penyerahan fisik tercatat dengan bukti foto</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm font-semibold text-zinc-900">
                    <IconCheckCircle size={16} className="text-emerald-600" />
                    <span>Verifikasi KTM &amp; ciri khusus barang</span>
                  </div>
                </div>
              </NeoCardMotion>
            </div>

            <div className="lg:col-span-7 relative pl-2">
              <StaggerContainer className="space-y-6 relative">
                {/* Base dashed line + GSAP scroll-scrubbed orange progress */}
                <div className="absolute left-[19px] top-10 bottom-10 w-0 border-l-2 border-dashed border-zinc-300 pointer-events-none" />
                <div
                  ref={alurLineRef}
                  className="absolute left-[18px] top-10 bottom-10 w-1 bg-orange-500 origin-top scale-y-0 rounded-full pointer-events-none"
                />

                {[
                  {
                    num: 1,
                    title: 'Laporkan Barang & Serahkan Fisik',
                    desc: 'Mahasiswa atau staf melaporkan kehilangan atau temuan melalui portal FindIT. Barang temuan wajib diserahkan langsung ke Pos Satpam Dalam FT Unmul.',
                    highlight: false,
                  },
                  {
                    num: 2,
                    title: 'Pencocokan Otomatis & Klaim Online',
                    desc: 'Sistem mencocokkan laporan kehilangan dan temuan secara otomatis. Pemilik dapat mengajukan klaim online dengan menyertakan ciri khusus barang.',
                    highlight: false,
                  },
                  {
                    num: 3,
                    title: 'Verifikasi 2 Lapis & Ambil di Pos',
                    desc: 'Satpam memverifikasi kecocokan ciri khusus dan kartu identitas (KTM/ID Staf/KTP) secara langsung di pos sebelum serah terima barang dilakukan.',
                    highlight: true,
                  },
                ].map((step) => (
                  <StaggerItem key={step.num} className="relative flex items-start gap-4">
                    <div
                      className={`relative z-10 w-10 h-10 rounded-full border-2 border-neo flex items-center justify-center font-mono font-bold text-sm shrink-0 shadow-neo-2 ${
                        step.highlight
                          ? 'bg-orange-500 text-white'
                          : 'bg-white text-zinc-900'
                      }`}
                    >
                      {step.num}
                    </div>
                    <NeoCardMotion className="neo-card p-5 flex-1">
                      <h3 className="font-bold text-base tracking-tight text-zinc-900 mb-1.5">
                        {step.title}
                      </h3>
                      <p className="text-sm text-zinc-600 leading-relaxed max-w-prose">
                        {step.desc}
                      </p>
                    </NeoCardMotion>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </div>
        </section>

        {/* 5. PERAN PENGGUNA SECTION */}
        <section className="w-full bg-white pb-12 sm:pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6 sm:mb-8">
              <ScrollWordTitle
                as="h2"
                text="Peran Pengguna Sistem"
                className="font-bold text-2xl sm:text-3xl leading-tight tracking-tight text-zinc-900 mb-2"
              />
              <p className="text-sm text-zinc-600 max-w-prose">
                Pembagian akses terstruktur untuk menjaga keamanan dan akuntabilitas data.
              </p>
            </div>
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StaggerItem>
                <NeoCardMotion className="neo-card p-6 h-full">
                  <div className="w-10 h-10 rounded-lg bg-orange-50 border-2 border-neo shadow-neo-1 flex items-center justify-center text-orange-600 mb-4">
                    <IconUser size={18} />
                  </div>
                  <h3 className="font-bold text-base tracking-tight text-zinc-900 mb-2">
                    Pelapor (Mahasiswa &amp; Staf)
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Membuat laporan kehilangan atau temuan, memantau status pencocokan, dan
                    mengajukan klaim kepemilikan secara online.
                  </p>
                </NeoCardMotion>
              </StaggerItem>

              <StaggerItem>
                <NeoCardMotion className="neo-card p-6 h-full">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 border-2 border-neo shadow-neo-1 flex items-center justify-center text-emerald-700 mb-4">
                    <IconShieldCheck size={18} />
                  </div>
                  <h3 className="font-bold text-base tracking-tight text-zinc-900 mb-2">
                    Satpam Dalam (Verifikator Pos)
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Menerima barang fisik, mencatat penyimpanan di loker pos, serta melakukan
                    verifikasi 2 lapis saat pengambilan barang.
                  </p>
                </NeoCardMotion>
              </StaggerItem>

              <StaggerItem>
                <NeoCardMotion className="neo-card p-6 h-full">
                  <div className="w-10 h-10 rounded-lg bg-zinc-100 border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900 mb-4">
                    <IconUsers size={18} />
                  </div>
                  <h3 className="font-bold text-base tracking-tight text-zinc-900 mb-2">
                    Admin Sistem (Staf IT)
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Mengelola akun pengguna, memantau statistik bulanan, serta menjaga integritas dan
                    keamanan basis data sistem.
                  </p>
                </NeoCardMotion>
              </StaggerItem>
            </StaggerContainer>
          </div>
        </section>

        {/* 6. FAQ SECTION */}
        <section id="faq" className="w-full bg-white pb-16 sm:pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <NeoCardMotion enterOnView hoverLift={false} className="neo-card p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 sm:mb-8">
                <ScrollWordTitle
                  as="h2"
                  text="Pertanyaan yang Sering Diajukan (FAQ)"
                  className="font-bold text-2xl sm:text-3xl leading-tight tracking-tight text-zinc-900"
                />
                <div className="w-full md:w-auto flex flex-wrap md:inline-flex items-center p-1 bg-zinc-100 border-2 border-neo shadow-neo-1 rounded-lg gap-1">
                  {(
                    [
                      { id: 'umum', label: 'Umum' },
                      { id: 'pelaporan', label: 'Pelaporan' },
                      { id: 'klaim', label: 'Klaim & Keamanan' },
                    ] as const
                  ).map((t) => {
                    const active = faqTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setFaqTab(t.id);
                          setOpenFaqIndex(0);
                        }}
                        className={`relative flex-1 md:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 whitespace-nowrap text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                          active ? 'text-white font-bold' : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="faqTabPill"
                            transition={NEO_SPRING}
                            className="absolute inset-0 bg-orange-500 border-2 border-neo rounded-lg shadow-neo-1"
                          />
                        )}
                        <span className="relative z-10">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                {FAQ_DATA[faqTab].map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <motion.div
                      key={`${faqTab}-${item.num}`}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ ...NEO_SPRING, delay: idx * 0.04 }}
                      className={`border-2 border-neo rounded-xl overflow-hidden transition-all duration-150 ${
                        isOpen
                          ? 'bg-orange-50 shadow-neo-2'
                          : 'bg-white shadow-neo-1 hover:bg-surface-muted'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between text-left gap-4"
                      >
                        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                          <span
                            className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full border-2 border-neo shrink-0 transition-colors mt-0.5 sm:mt-0 ${
                              isOpen
                                ? 'bg-orange-500 text-white'
                                : 'bg-zinc-100 text-zinc-900'
                            }`}
                          >
                            {item.num}
                          </span>
                          <span className="font-bold text-sm sm:text-base text-zinc-900 leading-snug">
                            {item.q}
                          </span>
                        </div>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.22, ease: NEO_EASE }}
                          className="shrink-0 flex items-center justify-center text-zinc-600"
                        >
                          <IconChevronDown size={18} />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease: NEO_EASE }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 sm:px-6 pb-5 pt-1 text-sm leading-relaxed text-zinc-600 max-w-prose">
                              {item.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </NeoCardMotion>
          </div>
        </section>
      </main>

      {/* 7. FOOTER */}
      <footer className="w-full bg-canvas-grey border-t-2 border-neo">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 md:py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b-2 border-neo">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5 mb-4">
                <BrandLogo sizeClass="w-9 h-9" />
                <span className="font-bold text-xl tracking-tight text-zinc-900">FindIT.</span>
              </div>
              <p className="text-sm text-zinc-600 max-w-sm leading-relaxed">
                Fakultas Teknik Universitas Mulawarman
                <br />
                Jl. Sambaliung No.9, Sempaja Selatan, Kec. Samarinda Utara, Kota Samarinda,
                Kalimantan Timur 75119
              </p>
            </div>

            <div className="md:col-span-3">
              <ScrollWordTitle
                as="h4"
                text="Tautan Cepat"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4"
              />
              <ul className="space-y-2.5 text-sm text-zinc-600">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('beranda')}
                    className="hover:text-orange-600 transition-colors"
                  >
                    Beranda
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('dashboard-publik')}
                    className="hover:text-orange-600 transition-colors"
                  >
                    Dashboard Publik
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('alur-kerja')}
                    className="hover:text-orange-600 transition-colors"
                  >
                    Alur Kerja
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('faq')}
                    className="hover:text-orange-600 transition-colors"
                  >
                    FAQ
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <ScrollWordTitle
                as="h4"
                text="Jam Operasional Pos Satpam Dalam"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4"
              />
              <NeoCardMotion enterOnView className="neo-card p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-900 mb-1">
                  <IconClock size={16} className="text-orange-500" />
                  <span>{settings.operatingHours}</span>
                </div>
                <p className="text-xs text-zinc-500">
                  Tutup pada hari libur nasional &amp; cuti bersama.
                </p>
              </NeoCardMotion>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 text-center sm:text-left">
            <p>© 2026 {settings.systemName} - Fakultas Teknik Unmul.</p>
            <p>Sistem Informasi Lost &amp; Found Terverifikasi</p>
          </div>
        </div>
      </footer>

      {/* Floating Back-to-Top Button (offset left of global floating ThemeToggle) */}
      <AnimatePresence>
        {isScrolled && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.92 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
            transition={NEO_SPRING}
            onClick={() => scrollToSection('beranda')}
            aria-label="Kembali ke atas"
            className="fixed bottom-[80px] right-[68px] md:bottom-6 md:right-[78px] z-40 h-11 px-3.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white border-2 border-neo shadow-neo-2 inline-flex items-center gap-1.5 font-bold text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
          >
            <IconArrowUp size={16} />
            <span className="hidden sm:inline">Ke Atas</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Mobile TikTok-style Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Navigasi Mobile FindIT"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-neo pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <button
            type="button"
            onClick={() => scrollToSection('beranda')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-150 ${
              activeNav === 'beranda' ? 'text-orange-600 font-semibold' : 'text-zinc-600 font-medium'
            }`}
          >
            <IconCompass size={20} />
            <span className="text-[10px] leading-none">Beranda</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavFilter('Barang Hilang')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-150 ${
              activeNav === 'hilang' ? 'text-orange-600 font-semibold' : 'text-zinc-600 font-medium'
            }`}
          >
            <IconSearch size={20} />
            <span className="text-[10px] leading-none">Hilang</span>
          </button>

          <div className="flex flex-col items-center justify-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handlePrimaryAuthAction}
              aria-label={currentUser ? 'Buka Portal' : 'Masuk untuk Melapor'}
              className="w-12 h-9 rounded-lg bg-orange-500 text-white border-2 border-neo shadow-neo-2 flex items-center justify-center"
            >
              <IconPlus size={20} />
            </motion.button>
            <span className="text-[10px] font-medium text-zinc-700 leading-none mt-1">
              {currentUser ? 'Portal' : 'Lapor'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleNavFilter('Barang Ditemukan')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-150 ${
              activeNav === 'temuan' ? 'text-orange-600 font-semibold' : 'text-zinc-600 font-medium'
            }`}
          >
            <IconPackage size={20} />
            <span className="text-[10px] leading-none">Temuan</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('alur-kerja')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-150 ${
              activeNav === 'alur-kerja' || activeNav === 'faq'
                ? 'text-orange-600 font-semibold'
                : 'text-zinc-600 font-medium'
            }`}
          >
            <IconShield size={20} />
            <span className="text-[10px] leading-none">Alur</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
