import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, PlayCircle, BookOpen, ChevronDown } from 'lucide-react';
import CatalogueDownload from '../CommenComponents/CatalogueDownload';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, EffectFade } from 'swiper/modules';
import api, { getBackendAssetUrl } from '../api';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/effect-fade';

const BANNER_CACHE_DURATION = 60_000;
let cachedHeroBanners = null;
let cachedHeroBannersAt = 0;
let heroBannersRequest = null;

function getHeroBanners() {
  if (
    cachedHeroBanners !== null &&
    Date.now() - cachedHeroBannersAt < BANNER_CACHE_DURATION
  ) {
    return Promise.resolve(cachedHeroBanners);
  }
  if (heroBannersRequest) return heroBannersRequest;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10_000);
  heroBannersRequest = api.get('/banners', {
    auth: false,
    signal: controller.signal,
  })
    .then(({ data }) => {
      if (!Array.isArray(data)) {
        throw new Error('The banners API returned an invalid response.');
      }

      const banners = data
        .filter(
          (banner) =>
            banner?.active === true &&
            banner.type === 'hero' &&
            typeof banner.image === 'string' &&
            banner.image,
        )
        .map((banner) => ({
          id: banner.id,
          tag: 'Sales & Services',
          title: banner.title,
          highlight: banner.subtitle,
          desc: banner.description,
          bgImage: getBackendAssetUrl(banner.image),
          mobileImage: banner.mobile_image
            ? getBackendAssetUrl(banner.mobile_image)
            : '',
          link: banner.link,
        }));

      cachedHeroBanners = banners;
      cachedHeroBannersAt = Date.now();
      return banners;
    })
    .finally(() => {
      window.clearTimeout(timeoutId);
      heroBannersRequest = null;
    });

  return heroBannersRequest;
}

const Hero = () => {
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [banners, setBanners] = useState(cachedHeroBanners ?? []);
  const [bannerLoading, setBannerLoading] = useState(cachedHeroBanners === null);
  const [bannerError, setBannerError] = useState('');

  useEffect(() => {
    let active = true;

    getHeroBanners()
      .then((heroBanners) => {
        if (active) {
          setBanners(heroBanners);
          if (heroBanners.length === 0) {
            setBannerError('No active hero banners are available.');
          } else {
            setBannerError('');
          }
        }
      })
      .catch((error) => {
        if (active) {
          setBannerError(`Unable to load hero banners: ${error.message}`);
        }
      })
      .finally(() => {
        if (active) {
          setBannerLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const slides = banners;

  return (
    <section className="relative h-[78svh] min-h-[500px] max-h-[700px] overflow-hidden bg-gray-900 md:h-[600px] md:min-h-0 md:max-h-none lg:h-[700px]">
      {slides.length > 0 ? (
        <Swiper
          modules={[Autoplay, Pagination, EffectFade]}
          effect="fade"
          spaceBetween={0}
          slidesPerView={1}
          loop={slides.length > 1}
          autoplay={slides.length > 1 ? { delay: 5000, disableOnInteraction: false } : false}
          pagination={{
            clickable: true,
            dynamicBullets: true,
            enabled: slides.length > 1 && window.innerWidth >= 768,
          }}
          className="w-full h-full"
        >
          {slides.map((slide, index) => (
            <SwiperSlide key={slide.id}>
            <div className="relative w-full h-full flex items-center">
              <motion.div
                className="absolute inset-0 h-full w-full"
                animate={{ scale: [1.04, 1.12, 1.04], opacity: [0.95, 1, 0.95] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
              >
                <picture className="block h-full w-full">
                  {slide.mobileImage && (
                    <source media="(max-width: 767px)" srcSet={slide.mobileImage} />
                  )}
                  <img
                    src={slide.bgImage}
                    alt=""
                    aria-hidden="true"
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "low"}
                    className="h-full w-full object-cover object-center"
                  />
                </picture>
              </motion.div>

              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent"></div>

              <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 h-full flex items-end md:items-center pb-8 md:pb-0">
                <div className="max-w-3xl">
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md mb-6"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] animate-pulse"></span>
                    <span className="text-sm font-bold tracking-wide text-white uppercase">{slide.tag}</span>
                  </motion.div>

                  <motion.h1
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.25 }}
                    className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold mb-2 md:mb-6 tracking-tight leading-[1.2] text-white"
                  >
                    {slide.title}  <span className="text-cyan-300 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
                      {slide.highlight}
                    </span>
                  </motion.h1>

                  {/* <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.4 }}
                    className="mb-5 line-clamp-4 max-w-xl text-sm leading-6 text-gray-200 sm:text-lg md:mb-10 md:leading-9 lg:text-xl"
                  >
                    {slide.desc}
                  </motion.p> */}

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.55 }}
                    className="mt-4 flex flex-col items-stretch justify-start gap-2 sm:flex-row sm:items-center sm:gap-3 md:mt-0 md:gap-4"
                  >
                    {slide.link && /^https?:\/\//i.test(slide.link) ? (
                      <a href={slide.link} target="_blank" rel="noreferrer" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0c5940] px-5 py-3 font-semibold text-white shadow-lg shadow-[#0c5940]/40 transition hover:bg-[#094230] sm:w-auto sm:px-7 sm:py-3.5">
                        Learn More <ArrowRight size={20} />
                      </a>
                    ) : (
                      <Link to={slide.link || "/products"} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0c5940] px-5 py-3 font-semibold text-white shadow-lg shadow-[#0c5940]/40 transition hover:bg-[#094230] sm:w-auto sm:px-7 sm:py-3.5">
                        {slide.link ? "Learn More" : "Explore Products"} <ArrowRight size={20} />
                      </Link>
                    )}
                    <Link to="/contact" className="flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-3 font-semibold text-white backdrop-blur-md transition hover:bg-white/20 sm:w-auto sm:px-7 sm:py-3.5">
                      <PlayCircle size={20} /> Get a Quote
                    </Link>
                    <button
                      onClick={() => setCatalogueOpen(true)}
                      className="hidden items-center justify-center gap-2 rounded-full bg-amber-400 px-7 py-3.5 font-bold text-gray-900 shadow-lg shadow-amber-500/30 transition hover:bg-amber-300 md:flex"
                    >
                      <BookOpen size={20} /> Download Catalogue
                    </button>
                  </motion.div>
                </div>
              </div>
            </div>
            </SwiperSlide>
          ))}
        </Swiper>
      ) : (
        <div className="flex h-full items-center justify-center px-6 text-center text-sm text-white/80">
          <p role={bannerError ? 'alert' : 'status'}>
            {bannerLoading ? 'Loading hero banners...' : bannerError}
          </p>
        </div>
      )}

      <a
        href="#about-section"
        onClick={(event) => {
          event.preventDefault();
          document
            .getElementById("about-section")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
        className="hidden md:flex absolute bottom-8 left-1/2 z-20 -translate-x-1/2 flex-col items-center gap-2 text-sm font-semibold uppercase tracking-[0.25em] text-white/90"
      >
        <span>Scroll Down</span>
        <motion.span
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-md"
        >
          <ChevronDown size={18} />
        </motion.span>
      </a>

      <CatalogueDownload isOpen={catalogueOpen} onClose={() => setCatalogueOpen(false)} />

      <style dangerouslySetInnerHTML={{
        __html: `
        .swiper-pagination-bullet { background: white; opacity: 0.5; }
        .swiper-pagination-bullet-active { background: var(--accent); opacity: 1; }
        /* Optional gentle zoom effect on active slide */
        .swiper-slide-active .bg-cover { transform: scale(1); }
      `}} />
    </section>
  );
};

export default Hero;
