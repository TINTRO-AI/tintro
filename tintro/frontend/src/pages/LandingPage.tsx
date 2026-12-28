import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import {
  ArrowRight,
  ArrowUp,
  Film,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  FAQS,
  HERO_ILLUSTRATION,
  HOW_IT_WORKS_STEPS,
  LANDING_TEMPLATES,
  TESTIMONIALS,
  WHY_FEATURES,
} from '../data/templates';
import { useStores } from '../stores/RootStore';
import { createSearchStream } from '../streams/reactiveStreams';
import { triggerButtonRipple } from '../components/ripple';
import type { LandingTemplateCategory } from '../types/design';
import styles from './LandingPage.module.css';

const CATEGORIES: { value: LandingTemplateCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'portfolio', label: 'Portfolio' },
  { value: 'presentation', label: 'Presentation' },
  { value: 'agency', label: 'Agency' },
  { value: 'food', label: 'Food' },
  { value: 'love', label: 'Creative' },
];

export const LandingPage = observer(function LandingPage() {
  const { workspaceStore } = useStores();
  const navigate = useNavigate();
  const isSignedIn = Boolean(workspaceStore.user);

  const [rawSearch, setRawSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<LandingTemplateCategory>('all');
  const [scrolled, setScrolled] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [visibleSteps, setVisibleSteps] = useState<number[]>([]);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  const searchStreamRef = useRef<ReturnType<typeof createSearchStream> | null>(
    null,
  );

  useEffect(() => {
    const stream = createSearchStream((normalized) => {
      setSearchQuery(normalized);
    }, 120);
    searchStreamRef.current = stream;
    return () => stream.dispose();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 50);
      setShowTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setVisibleSteps(HOW_IT_WORKS_STEPS.map((_, idx) => idx));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(
              (entry.target as HTMLElement).dataset.stepIndex,
            );
            setVisibleSteps((prev) =>
              prev.includes(index) ? prev : [...prev, index],
            );
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 },
    );

    stepRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, []);

  const filteredTemplates = useMemo(() => {
    return LANDING_TEMPLATES.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery) ||
        item.category.toLowerCase().includes(searchQuery);
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className={styles.page}>
      <header
        className={`${styles.navbar} ${scrolled ? styles.navbarScrolled : ''}`}
      >
        <a href="#home" className={styles.logo}>
          TINTRO
        </a>

        <nav className={styles.navLinks} aria-label="Primary navigation">
          <a href="#home">Home</a>
          <a href="#tools">Tools</a>
          <a href="#templates">Templates</a>
          <a href="#features">Features</a>
          <a href="#contact">Contact</a>
          <button
            className={`${styles.gradientBtn} ${styles.signin}`}
            type="button"
            onClick={(e) => {
              triggerButtonRipple(e);
              navigate(isSignedIn ? '/home' : '/login');
            }}
          >
            {isSignedIn ? 'Open Dashboard' : 'Sign In'}
          </button>
        </nav>
      </header>

      <section className={styles.hero} id="home">
        <div className={`${styles.bgBlur} ${styles.blur1}`} />
        <div className={`${styles.bgBlur} ${styles.blur2}`} />

        <div className={styles.heroWrapper}>
          <div className={styles.heroImage}>
            <div className={styles.imageGlow} />
            <img src={HERO_ILLUSTRATION} alt="Creative designer using Tintro" />
          </div>

          <div className={styles.heroContent}>
            <span className={styles.heroTag}>UNLEASH YOUR CREATIVITY</span>
            <h1>
              Develop Your Passion
              <br />
              <span>Design Your Empire</span>
            </h1>
            <p>
              All-in-one creative studio: Canva-style templates &amp; layers,
              Photoshop-style photo editing, and an InShot-style video maker —
              powered by TypeScript, React, MobX &amp; RxJS.
            </p>
            <div className={styles.heroActions}>
              <button
                className={`${styles.gradientBtn} ${styles.heroBtn}`}
                type="button"
                onClick={(e) => {
                  triggerButtonRipple(e);
                  navigate(isSignedIn ? '/home' : '/signup');
                }}
              >
                Get Started Free
              </button>
              <button
                className={styles.secondaryBtn}
                type="button"
                onClick={() => navigate(isSignedIn ? '/studio' : '/login')}
              >
                Open Studio Editor
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.suiteSection} id="tools">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionTag}>ONE CONNECTED WORKFLOW</span>
          <h2>Create Step by Step</h2>
          <p>Move seamlessly from design to photo editing to video reels.</p>
        </div>

        <div className={styles.suiteGrid}>
          <Link
            to={isSignedIn ? '/studio' : '/login'}
            className={styles.suiteCard}
          >
            <div className={styles.suiteTop}>
              <span
                className={styles.suiteIcon}
                style={{ background: 'linear-gradient(135deg, #7866ed, #a78bfa)' }}
              >
                <Sparkles size={22} />
              </span>
              <span className={styles.suiteStep}>STEP 01</span>
            </div>
            <h3>Design Studio</h3>
            <p>
              Start with 8+ templates, vector shapes, text styling, freehand
              brush strokes, and HD 2x PNG export.
            </p>
            <span className={styles.suiteCta}>
              Launch Studio <ArrowRight size={15} />
            </span>
          </Link>

          <Link
            to={isSignedIn ? '/studio?panel=adjust' : '/login'}
            className={styles.suiteCard}
          >
            <div className={styles.suiteTop}>
              <span
                className={styles.suiteIcon}
                style={{ background: 'linear-gradient(135deg, #0ea5e9, #6366f1)' }}
              >
                <SlidersHorizontal size={22} />
              </span>
              <span className={styles.suiteStep}>STEP 02</span>
            </div>
            <h3>Photo Editor</h3>
            <p>
              Apply Photoshop-style filters, brightness, contrast, blur, flip,
              rotation, blend modes, shadows, and layer visibility.
            </p>
            <span className={styles.suiteCta}>
              Edit Photos <ArrowRight size={15} />
            </span>
          </Link>

          <Link
            to={isSignedIn ? '/video' : '/login'}
            className={styles.suiteCard}
          >
            <div className={styles.suiteTop}>
              <span
                className={styles.suiteIcon}
                style={{ background: 'linear-gradient(135deg, #f43f5e, #fb923c)' }}
              >
                <Film size={22} />
              </span>
              <span className={styles.suiteStep}>STEP 03</span>
            </div>
            <h3>Video Maker</h3>
            <p>
              Send designs into an InShot-style timeline with 16:9 / 9:16
              ratios, transitions, music loops, and WebM export.
            </p>
            <span className={styles.suiteCta}>
              Create Video <ArrowRight size={15} />
            </span>
          </Link>
        </div>
      </section>

      <section className={styles.why} id="features">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionTag}>WHY TINTRO?</span>
          <h2>Why Choose Tintro?</h2>
          <p>Everything you need to turn your ideas into beautiful designs.</p>
        </div>

        <div className={styles.blocks}>
          {WHY_FEATURES.map((feat) => (
            <div className={styles.block} key={feat.title}>
              <img src={feat.icon} alt={feat.alt} className={styles.icon} />
              <h3>{feat.title}</h3>
              <p>{feat.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.templateDiscovery}>
        <div className={styles.discoveryHeading}>
          <span className={styles.sectionTag}>FIND YOUR INSPIRATION</span>
          <h2>What would you like to create?</h2>
          <p>
            Explore creative ideas and find a template that matches your vision.
          </p>
        </div>

        <label className={styles.templateSearch}>
          <Search size={20} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            id="templateSearch"
            value={rawSearch}
            onChange={(e) => {
              const value = e.target.value;
              setRawSearch(value);
              searchStreamRef.current?.push(value);
            }}
            placeholder="Search portfolios, presentations, food templates..."
            aria-label="Search templates"
          />
        </label>

        <div className={styles.categoryFilters}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              className={`${styles.categoryFilter} ${
                selectedCategory === cat.value
                  ? styles.categoryFilterActive
                  : ''
              }`}
              onClick={(e) => {
                triggerButtonRipple(e);
                setSelectedCategory(cat.value);
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.templates} id="templates">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionTag}>EXPLORE DESIGNS</span>
          <h2>Popular Templates</h2>
          <p>Find a starting point for your next creative project.</p>
        </div>

        <div className={styles.stackWrapper}>
          {filteredTemplates.map((tpl) => (
            <article className={styles.stackCard} key={tpl.id}>
              <div className={styles.cardImage}>
                <img src={tpl.image} alt={tpl.alt} loading="lazy" />
                <span className={styles.badge}>{tpl.badge}</span>
              </div>
              <div className={styles.cardContent}>
                <h3>{tpl.title}</h3>
                <button
                  className={`${styles.gradientBtn} ${styles.templateBtn}`}
                  type="button"
                  onClick={(e) => {
                    triggerButtonRipple(e);
                    navigate(
                      isSignedIn ? `/studio?template=${tpl.id}` : '/login',
                    );
                  }}
                >
                  Use Template
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredTemplates.length === 0 && (
          <p className={styles.noResults}>
            No templates found. Try another search.
          </p>
        )}
      </section>

      <section className={styles.howModern}>
        <div className={styles.sectionHeading}>
          <span className={styles.sectionTag}>SIMPLE PROCESS</span>
          <h2>How It Works</h2>
          <p>Everything you need to build your designs in minutes.</p>
        </div>

        <div className={styles.howContainer}>
          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <div
              key={step.number}
              data-step-index={index}
              ref={(el) => {
                stepRefs.current[index] = el;
              }}
              className={`${styles.howItem} ${
                visibleSteps.includes(index) ? styles.howItemShow : ''
              }`}
            >
              <div className={styles.number}>{step.number}</div>
              <div className={styles.howCard}>
                <img src={step.icon} alt={step.alt} className={styles.icon} />
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.testimonials}>
        <div className={styles.testimonialHeading}>
          <span className={styles.sectionTag}>COMMUNITY LOVE</span>
          <h2>Made for Creative Minds</h2>
          <p>A creative space where ideas become designs.</p>
        </div>

        <div className={styles.testimonialGrid}>
          {TESTIMONIALS.map((item) => (
            <article className={styles.testimonialCard} key={item.author}>
              <div className={styles.stars} aria-label="5 out of 5 stars">
                ★★★★★
              </div>
              <p>&ldquo;{item.quote}&rdquo;</p>
              <h3>{item.author}</h3>
              <span>{item.role}</span>
            </article>
          ))}
        </div>

        <p className={styles.testimonialNote}>
          Example testimonials — replace these with real user feedback when
          available.
        </p>
      </section>

      <section className={styles.faqSection}>
        <div className={styles.faqHeading}>
          <span className={styles.sectionTag}>GOT QUESTIONS?</span>
          <h2>Frequently Asked Questions</h2>
          <p>Some quick answers to help you get started.</p>
        </div>

        <div className={styles.faqContainer}>
          {FAQS.map((faq) => (
            <details className={styles.faqItem} key={faq.question}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.cta} id="contact">
        <div className={styles.ctaInner}>
          <span className={styles.sectionTag}>YOUR IDEAS START HERE</span>
          <h2>Start Building Today</h2>
          <p>Create stunning designs in minutes. No complexity. No limits.</p>
          <button
            className={`${styles.gradientBtn} ${styles.ctaBtn}`}
            type="button"
            onClick={(e) => {
              triggerButtonRipple(e);
              navigate(isSignedIn ? '/home' : '/signup');
            }}
          >
            Get Started Free
          </button>
        </div>
      </section>

      <footer className={styles.siteFooter}>
        <div className={styles.footerContent}>
          <div className={styles.footerBrand}>
            <h2>TINTRO</h2>
            <p>Discover ideas. Create designs. Express yourself.</p>
          </div>

          <nav className={styles.footerLinks} aria-label="Footer navigation">
            <a href="#home">Home</a>
            <a href="#tools">Tools</a>
            <a href="#templates">Templates</a>
            <a href="#features">Features</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>

        <div className={styles.footerBottom}>
          © 2026 Tintro. All rights reserved.
        </div>
      </footer>

      <button
        type="button"
        className={`${styles.backToTop} ${showTop ? styles.backToTopVisible : ''}`}
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={20} />
      </button>
    </div>
  );
});
