import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Cross, Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy policy for Divine Pilgrim web and Android pilgrimage companions.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPolicy() {
  return (
    <main className="pilgrim-page">
      <header className="pilgrim-page-header">
        <Cross size={22} strokeWidth={1} />
        <p className="pilgrim-eyebrow">LEGAL &amp; TRUST</p>
        <h1>
          Privacy <em>Policy</em>
        </h1>
        <p>Last updated: April 24, 2026</p>
      </header>

      <div className="pilgrim-page-body">
        <div className="pilgrim-prose">
          <section>
            <h2>Introduction</h2>
            <div>
              <p>
                Divine Pilgrim (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) is committed to protecting your privacy.
                This Privacy Policy explains how we collect, use, and safeguard your information
                when you use our mobile application and website.
              </p>
            </div>
          </section>

          <section className="pilgrim-prose-divided">
            <h2>Information We Collect</h2>
            <div>
              <p>
                Divine Pilgrim is designed to respect your privacy. We do not collect, store,
                or share personal information. The app provides virtual pilgrimage experiences
                without requiring user accounts or personal data.
              </p>
            </div>
          </section>

          <section className="pilgrim-prose-divided">
            <h2>Local Storage</h2>
            <div>
              <p>
                The app may use local storage on your device to save your preferences and
                progress. This data remains on your device and is not transmitted to our servers.
              </p>
            </div>
          </section>

          <section className="pilgrim-prose-divided">
            <h2>Third-Party Services</h2>
            <div>
              <p>Our app may use third-party services for functionality such as:</p>
              <ul>
                <li>Google Maps API for location services</li>
                <li>Content delivery networks for images and audio</li>
              </ul>
              <p>
                These services have their own privacy policies governing their use of information.
              </p>
            </div>
          </section>

          <section className="pilgrim-prose-divided">
            <h2>Children&apos;s Privacy</h2>
            <div>
              <p>
                Our app is suitable for all ages. We do not knowingly collect personal information
                from children or any users.
              </p>
            </div>
          </section>

          <section className="pilgrim-prose-divided">
            <h2>Changes to This Policy</h2>
            <div>
              <p>
                We may update this Privacy Policy from time to time. Any changes will be posted
                on this page with an updated revision date.
              </p>
            </div>
          </section>

          <section className="pilgrim-prose-divided">
            <h2>Contact Us</h2>
            <div>
              <p>
                If you have questions about this Privacy Policy, please contact us at:
              </p>
              <div className="pilgrim-contact-card">
                <Mail size={22} strokeWidth={1} />
                <a href="mailto:feedback@divinepilgrim.com">
                  feedback@divinepilgrim.com
                </a>
              </div>
            </div>
          </section>

          <div className="pilgrim-page-back">
            <Link href="/">
              <ArrowLeft size={16} /> Back to Divine Pilgrim
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
