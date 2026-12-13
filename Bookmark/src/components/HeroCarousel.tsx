import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { BookCategory, CarouselSlide } from '../types/book';

interface HeroCarouselProps {
  slides: CarouselSlide[];
  onSelectCategory: (category: BookCategory) => void;
  onInspectBook: (bookId: string) => void;
}

const AUTOPLAY_INTERVAL_MS = 5500;

export function HeroCarousel({
  slides,
  onSelectCategory,
  onInspectBook,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const totalSlides = slides.length;

  const goToSlide = useCallback(
    (index: number) => {
      setActiveIndex((index + totalSlides) % totalSlides);
    },
    [totalSlides]
  );

  const nextSlide = useCallback(() => {
    goToSlide(activeIndex + 1);
  }, [activeIndex, goToSlide]);

  const prevSlide = useCallback(() => {
    goToSlide(activeIndex - 1);
  }, [activeIndex, goToSlide]);

  useEffect(() => {
    if (isPaused || isHovered || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovered, totalSlides]);

  const handleSlideAction = (slide: CarouselSlide) => {
    if (slide.featuredBookId) {
      onInspectBook(slide.featuredBookId);
      return;
    }
    if (slide.targetCategory) {
      onSelectCategory(slide.targetCategory);
      const el = document.getElementById('catalog');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="featured"
      aria-label="Featured book collections carousel"
      className="mx-auto max-w-[1440px] px-3 pt-3 pb-3 sm:px-5 lg:px-6"
    >
      <div
        className="relative overflow-hidden rounded-xl border border-[#E5DEC9] shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B85028] sm:rounded-2xl"
        tabIndex={0}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            prevSlide();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            nextSlide();
          }
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          if (Math.abs(delta) > 45) {
            if (delta < 0) nextSlide();
            else prevSlide();
          }
          touchStartX.current = null;
        }}
      >
        {/* Sliding track */}
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              aria-hidden={index !== activeIndex}
              className="relative min-w-full overflow-hidden"
              style={{ backgroundColor: slide.themeBg }}
            >
              <div className="relative grid min-h-[290px] items-center sm:min-h-[330px] md:min-h-[360px] md:grid-cols-12">
                {/* Background artwork image */}
                <img
                  src={slide.image}
                  alt={slide.imageAlt}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
                />

                {/* Left readability scrim */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(95deg, ${slide.themeBg}F5 0%, ${slide.themeBg}DC 48%, ${slide.themeBg}25 100%)`,
                  }}
                />

                {/* Editorial slide copy */}
                <div className="relative z-10 px-6 py-7 sm:px-10 sm:py-9 md:col-span-7 md:py-10 lg:px-12">
                  <span
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-[#FAF8F3] uppercase backdrop-blur-sm"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: slide.themeAccent }}
                    />
                    {slide.eyebrow}
                  </span>

                  <h1 className="mt-3 font-serif text-2xl leading-tight font-semibold tracking-tight text-[#FAF8F3] sm:text-4xl lg:text-[2.65rem]">
                    {slide.title}
                  </h1>

                  <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#E5DEC9] sm:text-[15px]">
                    {slide.description}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSlideAction(slide)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-[#1A1816] shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
                      style={{ backgroundColor: slide.themeAccent }}
                    >
                      {slide.ctaLabel}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <a
                      href="#catalog"
                      className="inline-flex items-center rounded-full border border-white/25 px-4 py-2.5 text-sm font-medium text-[#FAF8F3] transition-colors hover:bg-white/10"
                    >
                      Browse All Books
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Previous / Next buttons */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous slide"
          className="absolute top-1/2 left-3 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55 sm:left-4"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next slide"
          className="absolute top-1/2 right-3 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55 sm:right-4"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bottom bar: slide indicators + autoplay control */}
        <div className="absolute right-0 bottom-0 left-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/45 to-transparent px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2" role="tablist" aria-label="Carousel slides">
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                  onClick={() => goToSlide(index)}
                  className={`h-2.5 cursor-pointer rounded-full transition-all ${
                    isActive
                      ? 'w-8 bg-[#FAF8F3]'
                      : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-white/85">
            <span className="hidden font-medium sm:inline">
              {activeIndex + 1} / {totalSlides}
            </span>
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-black/50"
            >
              {isPaused ? (
                <>
                  <Play className="h-3 w-3" />
                  <span>Play</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
