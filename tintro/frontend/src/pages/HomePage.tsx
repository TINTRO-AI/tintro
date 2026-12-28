import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import {
  ArrowRight,
  Compass,
  Crown,
  Film,
  Folder,
  Heart,
  Home,
  Menu,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { HERO_COLLAGE_IMAGES, HOME_TEMPLATES } from '../data/templates';
import { createSearchStream } from '../streams/reactiveStreams';
import { useStores } from '../stores/RootStore';
import type { HomeTemplateCategory } from '../types/design';
import styles from './HomePage.module.css';

type SidebarSection =
  | 'home'
  | 'explore'
  | 'projects'
  | 'favorites'
  | 'community'
  | 'settings';

const CATEGORIES: { value: HomeTemplateCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'posters', label: 'Posters' },
  { value: 'social', label: 'Social Media' },
  { value: 'presentations', label: 'Presentations' },
  { value: 'logos', label: 'Logos' },
  { value: 'resumes', label: 'Resumes' },
];

export const HomePage = observer(function HomePage() {
  const { workspaceStore, editorStore } = useStores();
  const navigate = useNavigate();

  const [rawSearch, setRawSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<HomeTemplateCategory>('all');
  const [activeNav, setActiveNav] = useState<SidebarSection>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const searchStreamRef = useRef<ReturnType<typeof createSearchStream> | null>(
    null,
  );

  useEffect(() => {
    const stream = createSearchStream((q) => setSearchQuery(q), 120);
    searchStreamRef.current = stream;
    return () => stream.dispose();
  }, []);

  const filteredTemplates = useMemo(() => {
    return HOME_TEMPLATES.filter((tpl) => {
      if (activeNav === 'favorites' && !workspaceStore.isFavorite(tpl.title)) {
        return false;
      }
      const matchesSearch =
        tpl.title.toLowerCase().includes(searchQuery) ||
        tpl.category.toLowerCase().includes(searchQuery);
      const matchesCategory =
        selectedCategory === 'all' || tpl.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [activeNav, searchQuery, selectedCategory, workspaceStore.favorites]);

  const handleNavClick = (section: SidebarSection) => {
    setActiveNav(section);
    setSidebarOpen(false);
    if (section === 'projects') {
      navigate('/studio');
    }
  };

  return (
    <div className={styles.shell}>
      <header className={styles.topNav}>
        <div className={styles.navGroup}>
          <button
            type="button"
            className={styles.menuToggle}
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <Menu size={18} />
          </button>

          <Link to="/" className={styles.brand}>
            Tintro
          </Link>
        </div>

        <div className={styles.navGroup}>
          <button
            type="button"
            className={styles.btnUpload}
            onClick={() => navigate('/studio')}
          >
            <Plus size={16} />
            <span>Create Design</span>
          </button>

          <button
            type="button"
            className={styles.btnUpgrade}
            onClick={() => navigate('/studio?template=modern-agency')}
          >
            <Crown size={15} />
            <span>Try Pro</span>
          </button>

          <Link to="/login" className={styles.profileIcon} aria-label="Profile">
            <User size={17} />
          </Link>
        </div>
      </header>

      <div className={styles.dashboard}>
        <aside
          className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}
        >
          <nav className={styles.navIcons} aria-label="Workspace navigation">
            <button
              type="button"
              className={`${styles.navBtn} ${activeNav === 'home' ? styles.navBtnActive : ''}`}
              onClick={() => {
                handleNavClick('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <Home size={17} />
              <span>Home</span>
            </button>

            <button
              type="button"
              className={`${styles.navBtn} ${activeNav === 'explore' ? styles.navBtnActive : ''}`}
              onClick={() => {
                handleNavClick('explore');
                document
                  .getElementById('home-templates')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <Compass size={17} />
              <span>Explore</span>
            </button>

            <Link to="/studio" className={styles.navBtn}>
              <Folder size={17} />
              <span>Design Studio</span>
            </Link>

            <Link to="/studio?panel=adjust" className={styles.navBtn}>
              <SlidersHorizontal size={17} />
              <span>Photo Editor</span>
            </Link>

            <Link to="/video" className={styles.navBtn}>
              <Film size={17} />
              <span>Video Maker</span>
            </Link>

            <button
              type="button"
              className={`${styles.navBtn} ${activeNav === 'favorites' ? styles.navBtnActive : ''}`}
              onClick={() => {
                handleNavClick('favorites');
                document
                  .getElementById('home-templates')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <Heart size={17} />
              <span>Favorites</span>
              {workspaceStore.favorites.length > 0 && (
                <span className={styles.badgeCount}>
                  {workspaceStore.favorites.length}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`${styles.navBtn} ${activeNav === 'community' ? styles.navBtnActive : ''}`}
              onClick={() => {
                handleNavClick('community');
                document
                  .getElementById('home-community')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <Users size={17} />
              <span>Community</span>
            </button>
          </nav>

          <button
            type="button"
            className={`${styles.navBtn} ${activeNav === 'settings' ? styles.navBtnActive : ''}`}
            onClick={() => {
              handleNavClick('settings');
              navigate('/login');
            }}
          >
            <Settings size={17} />
            <span>Account</span>
          </button>
        </aside>

        <main className={styles.main}>
          <section className={styles.topbar}>
            <div className={styles.search}>
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={rawSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setRawSearch(val);
                  searchStreamRef.current?.push(val);
                }}
                placeholder="Search templates, designs..."
                aria-label="Search templates"
              />
            </div>

            <div className={styles.userChip} style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              {workspaceStore.user ? (
                <>
                  <span>
                    Signed in: <strong>{workspaceStore.user.name}</strong> ({workspaceStore.user.email})
                  </span>
                  <button
                    type="button"
                    className={styles.linkAction}
                    onClick={() => {
                      workspaceStore.signOut();
                      navigate('/login');
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <span>Current design: {editorStore.designName}</span>
                  <Link to="/signup" className={styles.linkAction}>
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </section>

          <section className={styles.hero}>
            <div className={styles.heroLeft}>
              <span className={styles.tag}>GLIMPSE YOU</span>
              <h1>
                YOUR IDEAS.
                <br />
                YOUR BEST WORKS.
              </h1>
              <p>
                Discover inspiration, explore creative templates and bring your
                imagination to life.
              </p>
              <button
                type="button"
                className={styles.btn}
                onClick={() => navigate('/studio')}
              >
                <span>Open Design Studio</span>
                <ArrowRight size={16} />
              </button>
            </div>

            <div className={styles.heroRight}>
              {HERO_COLLAGE_IMAGES.map((img) => (
                <img key={img.alt} src={img.src} alt={img.alt} />
              ))}
            </div>
          </section>

          <section className={styles.suiteGrid} aria-label="Creative Suite tools">
            <Link to="/studio" className={styles.suiteCard}>
              <span
                className={styles.suiteIcon}
                style={{ background: 'linear-gradient(135deg, #7866ed, #a78bfa)' }}
              >
                <Sparkles size={20} />
              </span>
              <div>
                <strong>Design Studio</strong>
                <span>Templates, vector shapes, freehand brush &amp; layers</span>
              </div>
            </Link>

            <Link to="/studio?panel=adjust" className={styles.suiteCard}>
              <span
                className={styles.suiteIcon}
                style={{ background: 'linear-gradient(135deg, #0ea5e9, #6366f1)' }}
              >
                <SlidersHorizontal size={20} />
              </span>
              <div>
                <strong>Photo Editor</strong>
                <span>Photoshop filters, tone sliders, blur &amp; blend modes</span>
              </div>
            </Link>

            <Link to="/video" className={styles.suiteCard}>
              <span
                className={styles.suiteIcon}
                style={{ background: 'linear-gradient(135deg, #f43f5e, #fb923c)' }}
              >
                <Film size={20} />
              </span>
              <div>
                <strong>Video Maker</strong>
                <span>InShot-style timeline, transitions, beats &amp; WebM export</span>
              </div>
            </Link>
          </section>

          <section className={styles.categories}>
            <div className={styles.sectionHeader}>
              <h2>Explore Categories</h2>
              <button
                type="button"
                className={styles.linkAction}
                onClick={() => {
                  setActiveNav('home');
                  setSelectedCategory('all');
                }}
              >
                View All
              </button>
            </div>

            <div className={styles.categoryList}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  className={`${styles.categoryBtn} ${
                    selectedCategory === cat.value
                      ? styles.categoryBtnActive
                      : ''
                  }`}
                  onClick={() => setSelectedCategory(cat.value)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </section>

          <section className={styles.popular} id="home-templates">
            <div className={styles.sectionHeader}>
              <div>
                <h2>
                  {activeNav === 'favorites'
                    ? 'Your Favorites'
                    : 'Popular Templates'}
                </h2>
                <p>
                  {activeNav === 'favorites'
                    ? 'Templates saved in your browser via MobX + localStorage.'
                    : 'Discover designs loved by creators.'}
                </p>
              </div>
              <button
                type="button"
                className={styles.linkAction}
                onClick={() => navigate('/studio')}
              >
                Start Blank
              </button>
            </div>

            <div className={styles.cards}>
              {filteredTemplates.map((tpl) => {
                const saved = workspaceStore.isFavorite(tpl.title);
                return (
                  <article className={styles.card} key={tpl.id}>
                    <div className={styles.cardImage}>
                      <img src={tpl.image} alt={tpl.alt} />
                      <button
                        type="button"
                        className={`${styles.favoriteBtn} ${
                          saved ? styles.favoriteBtnActive : ''
                        }`}
                        aria-label={
                          saved ? 'Remove from favorites' : 'Add to favorites'
                        }
                        aria-pressed={saved}
                        onClick={() => workspaceStore.toggleFavorite(tpl.title)}
                      >
                        <Heart
                          size={16}
                          fill={saved ? '#ff476e' : 'none'}
                        />
                      </button>
                    </div>

                    <div className={styles.cardInfo}>
                      <span>{tpl.label}</span>
                      <h3>{tpl.title}</h3>
                      <Link
                        to={`/studio?template=${tpl.starterId}`}
                        className={styles.viewBtn}
                      >
                        Edit Design
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredTemplates.length === 0 && (
              <p className={styles.emptyMessage}>
                {activeNav === 'favorites'
                  ? 'No favorite templates yet. Click the heart icon on any card to save it.'
                  : 'No templates found.'}
              </p>
            )}
          </section>

          <section className={styles.community} id="home-community">
            <div>
              <h2>Creativity deserves to be seen.</h2>
              <p>
                Share your work, inspire others and become part of our creative
                community.
              </p>
              <Link to="/studio" className={styles.btn}>
                Share Your Work
              </Link>
            </div>

            <Sparkles
              size={64}
              strokeWidth={1.6}
              className={styles.communityIcon}
              aria-hidden="true"
            />
          </section>

          <footer className={styles.footer}>
            <h2>Tintro</h2>
            <p>Discover. Create. Inspire.</p>
            <p>© 2026 Tintro. All rights reserved.</p>
          </footer>
        </main>
      </div>
    </div>
  );
});
