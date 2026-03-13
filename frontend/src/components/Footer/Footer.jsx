import { useEffect, useState } from 'react';
import './Footer.css';
import { API_BASE_URL } from '../../config/api';


const DEFAULT_FOOTER_SECTIONS = [
  {
    id: 1,
    title: 'Company',
    links: [
      { id: 1, label: 'About Us', path: '/about' },
      { id: 2, label: 'Our Team', path: '/team' },
      { id: 3, label: 'Careers', path: '/careers' },
      { id: 4, label: 'Contact', path: '/contact' },
    ],
  },
  {
    id: 2,
    title: 'Exam Categories',
    links: [
      { id: 1, label: 'JEE MAINS', path: '/jee-mains' },
      { id: 2, label: 'NEET', path: '/neet' },
      { id: 3, label: 'UPSC', path: '/upsc' },
      { id: 4, label: 'Gov. Jobs', path: '/govt-jobs' },
    ],
  },
  {
    id: 3,
    title: 'Support',
    links: [
      { id: 1, label: 'Help Center', path: '/help' },
      { id: 2, label: 'Privacy Policy', path: '/privacy' },
      { id: 3, label: 'Terms of Service', path: '/terms' },
      { id: 4, label: 'FAQs', path: '/faqs' },
    ],
  },
];

function toSlug(path) {
  const raw = String(path || '').trim();

  if (!raw || raw === '#' || raw === '/') {
    return '';
  }

  const withoutQuery = raw.split('?')[0].split('#')[0];
  const withoutOrigin = withoutQuery.replace(/^https?:\/\/[^/]+/i, '');
  return withoutOrigin.replace(/^\/+/, '').replace(/\/+$/, '');
}

const Footer = ({ onOpenPage, onOpenPost, onBackToHome }) => {
  const currentYear = new Date().getFullYear();
  const [footerSections, setFooterSections] = useState(DEFAULT_FOOTER_SECTIONS);
  const [siteSettings, setSiteSettings] = useState({
    siteName: 'NEXTO',
    footerTagline:
      'Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams with expert guidance and comprehensive resources.',
    newsletterEnabled: true,
    newsletterTitle: 'Stay Updated',
    newsletterPlaceholder: 'Enter your email',
    newsletterButtonText: 'Subscribe',
  });

  useEffect(() => {
    async function loadFooterSections() {
      try {
        const [footerResponse, settingsResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/footer`),
          fetch(`${API_BASE_URL}/site-settings`),
        ]);

        const footerContentType = footerResponse.headers.get('content-type') || '';
        if (!footerContentType.includes('application/json')) {
          return;
        }

        const result = await footerResponse.json();
        if (!footerResponse.ok || !result.success) {
          return;
        }

        const safeSections = Array.isArray(result.data) ? result.data : [];
        if (safeSections.length > 0) {
          setFooterSections(safeSections);
        }

        const safeSocialLinks = Array.isArray(result.socialLinks) ? result.socialLinks : [];
        if (safeSocialLinks.length > 0) {
          setSocialLinks(
            safeSocialLinks.map((item) => ({
              name: String(item?.name || "").trim(),
              url: String(item?.url || "").trim(),
            })),
          );
        }

        const settingsContentType = settingsResponse.headers.get('content-type') || '';
        if (settingsContentType.includes('application/json')) {
          const settingsResult = await settingsResponse.json();
          if (settingsResponse.ok && settingsResult.success && settingsResult.data) {
            setSiteSettings((prev) => ({
              ...prev,
              ...settingsResult.data,
            }));
          }
        }
      } catch (_error) {
        // Keep static footer when API is unavailable.
      }
    }

    loadFooterSections();
  }, []);

  const DEFAULT_SOCIAL_LINKS = [
    {
      name: 'Facebook',
      url: 'https://facebook.com',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      )
    },
    {
      name: 'Twitter',
      url: 'https://twitter.com',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
        </svg>
      )
    },
    {
      name: 'Instagram',
      url: 'https://instagram.com',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      )
    },
    {
      name: 'YouTube',
      url: 'https://youtube.com',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      )
    },
    {
      name: 'LinkedIn',
      url: 'https://linkedin.com',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
      )
    },
    {
      name: 'Telegram',
      url: 'https://telegram.org',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
        </svg>
      )
    }
  ];

  const [socialLinks, setSocialLinks] = useState(
    DEFAULT_SOCIAL_LINKS.map((item) => ({ name: item.name, url: item.url })),
  );

  function getSocialIcon(name) {
    const normalized = String(name || "").trim().toLowerCase();
    const item = DEFAULT_SOCIAL_LINKS.find(
      (link) => String(link.name || "").trim().toLowerCase() === normalized,
    );

    return item?.icon || <span>{String(name || "S").trim().charAt(0).toUpperCase()}</span>;
  }

  return (
    <footer className="site-footer">
      {/* Main Footer Content */}
      <div className="footer-content">
        <div className="footer-grid">
          {/* Brand Section */}
          <div className="footer-brand">
            <h2 className="footer-logo">{siteSettings.siteName || 'NEXTO'}</h2>
            <p className="footer-tagline">
              {siteSettings.footerTagline}
            </p>
            
            {/* Newsletter */}
            {siteSettings.newsletterEnabled ? (
            <div className="newsletter">
              <h3 className="newsletter-title">{siteSettings.newsletterTitle || 'Stay Updated'}</h3>
              <form className="newsletter-form">
                <input 
                  type="email" 
                  placeholder={siteSettings.newsletterPlaceholder || 'Enter your email'} 
                  className="newsletter-input"
                  required
                />
                <button type="submit" className="newsletter-btn">
                  {siteSettings.newsletterButtonText || 'Subscribe'}
                </button>
              </form>
            </div>
            ) : null}
          </div>

          {footerSections.map((section) => (
            <div className="footer-column" key={section.id || section.title}>
              <h3 className="footer-column-title">{section.title}</h3>
              <ul className="footer-links">
                {(section.links || []).map((link) => (
                  <li key={`${section.id || section.title}-${link.id || link.path}`}>
                    <a
                      href={link.path}
                      onClick={(e) => {
                        const safePath = String(link.path || '').trim();
                        const isExternal = /^https?:\/\//i.test(safePath);

                        if (isExternal) {
                          return;
                        }

                        e.preventDefault();

                        const slug = toSlug(safePath);
                        if (!slug) {
                          if (onBackToHome) {
                            onBackToHome();
                          }
                          return;
                        }

                        if (slug.startsWith('news/')) {
                          const postSlug = slug.slice('news/'.length).trim();
                          if (postSlug && onOpenPost) {
                            onOpenPost(postSlug);
                          }
                          return;
                        }

                        if (onOpenPage) {
                          onOpenPage(slug);
                        }
                      }}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Bottom */}
      <div className="footer-bottom">
        <div className="footer-bottom-content">
          {/* Copyright */}
          <p className="copyright">
            © {currentYear} NEXTO. All rights reserved. Built with passion for students.
          </p>

          {/* Social Links */}
          <div className="social-links">
            {socialLinks.map((social, index) => (
              <a
                key={index}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label={social.name}
                title={social.name}
              >
                {getSocialIcon(social.name)}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
