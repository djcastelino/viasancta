import Link from 'next/link';
import { ArrowLeft, Cross, Mail } from 'lucide-react';
import discoveryPhotos from '@/public/discovery-photos.json';
import { showPrayerSection } from '../lib/sectionVisibility';

export const metadata = {
  title: 'About',
  description: 'Discover Divine Pilgrim: sacred architecture, biblical mountains, 3D sacred trails of the saints, and the daily six-clue Scripture challenge.',
  alternates: {
    canonical: '/about',
  },
};

export default function AboutPage() {
  return (
    <main className="pilgrim-page">
      {/* Header */}
      <header className="pilgrim-page-header">
        <Cross size={22} strokeWidth={1} />
        <p className="pilgrim-eyebrow">OUR STORY</p>
        <h1>
          About <em>Divine Pilgrim</em>
        </h1>
        <p>Virtual sacred journeys. Everyday grace.</p>
      </header>

      {/* Content */}
      <div className="pilgrim-page-body">
        <div className="pilgrim-prose">

          {/* What is Divine Pilgrim */}
          <section>
            <h2>
              What is Divine Pilgrim?
            </h2>
            <div>
              <p>
                Divine Pilgrim is a <strong>Catholic discovery and learning project</strong>.
                Explore sacred architecture, discover the mountains woven through Scripture, trace the real-world footsteps of the saints on 3D Sacred Trails,
                and grow your biblical knowledge with a daily six-clue challenge.
              </p>
              <p>
                Created as a personal project and shared with the public, Divine Pilgrim combines
                images, audio journeys, and interactive learning to encourage curiosity about
                sacred places and Scripture.
              </p>
            </div>
          </section>

          {/* Our Experiences */}
          <section>
            <h2>
              Our Sacred Experiences
            </h2>
            <div>
              <div>
                <h3>Sacred Pilgrimages</h3>
                <ul>
                  <li><strong>Sacred Mountains:</strong> Explore biblical mountains, their landscapes, and the Scripture accounts associated with them, with audio journeys</li>
                  <li><strong>Sacred Architecture:</strong> Discover churches and basilicas, their history, design, and craftsmanship</li>
                  <li><strong>Sacred Trails:</strong> Walk in the footsteps of the saints (beginning with St. Augustine of Hippo) from birthplace to final resting place across an interactive 3D Earth, exploring historical notes, sacred artwork, and guided voice narration at every stop</li>
                </ul>
              </div>

              <div>
                <h3>Daily Spiritual Tools</h3>
                <ul>
                  <li><strong>Daily Scripture Challenge:</strong> Discover one biblical figure each day through six clues, with 365 challenges, an archive, and “Did you know?” fun facts after the answer</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Technology for Good */}
          <section>
            <h2>
              Technology Meets Faith
            </h2>
            <div>
              <p>
                Technology supports exploration and learning through these features:
              </p>
              <ul>
                <li><strong>Audio:</strong> Synthetic voices read journey narrations and Scripture quiz fun facts (powered by Azure Speech)</li>
                <li><strong>Background Music:</strong> Carefully selected ambient tracks create contemplative atmospheres</li>
                <li><strong>Progressive Web App:</strong> Works on any device, installable like a native app</li>
                <li><strong>AI-Created Sacred Trails &amp; 3D Cartography:</strong> Sacred Trails uses AI-assisted historical storytelling and museum-style scene illustrations paired with an interactive 3D WebGL Earth and voice narration</li>
                <li><strong>AI Assistance:</strong> AI assists with some journey explanations, trail narratives, and quiz fun facts. Divine Pilgrim is an independent project without ecclesiastical approval. Use our feedback address to suggest corrections.</li>
              </ul>
            </div>
          </section>

          <section id="photo-credits" className="pilgrim-prose-divided">
            <h2>Photo Credits &amp; Sources</h2>
            <p>Real photographs used in Discovery. Existing collection illustrations are identified separately.</p>
            <ul className="pilgrim-prose-small pilgrim-credit-list">
              {discoveryPhotos.map(photo => <li key={photo.id}>
                <strong>{photo.caption}</strong> — {photo.author} · {photo.rights}.{' '}
                <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">Source and public-domain record</a>.{' '}
                {photo.modifications}. Record checked {photo.checkedOn}.
              </li>)}
              <li>Map outline: Natural Earth, public-domain map data, distributed through world-atlas.</li>
            </ul>
          </section>

          {/* Credits */}
          <section className="pilgrim-prose-divided">
            <h2>
              Credits & Attribution
            </h2>
            <div className="pilgrim-prose-small">
              <p>
                <strong>Sacred Trails (AI-Created Trails, Free-Licensed Images &amp; Sacred Audio):</strong> The Sacred Trails experience combines AI-assisted trail narratives and museum-style scene artwork with public-domain and freely licensed 3D Earth satellite/relief cartography (NASA Blue Marble, Natural Earth, and Wikimedia Commons) and public-domain / Creative Commons sacred audio recordings from Wikimedia Commons (including monastic Gregorian chant, European church bell peals, J.S. Bach orchestral strings, and Johann Pachelbel cathedral pipe organ recordings), alongside procedural Web Audio spatial soundscapes.
              </p>



              <p>
                <strong>Background Music:</strong> Contemplative music by{' '}
                <a
                  href="https://incompetech.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Kevin MacLeod
                </a>
                {' '}from incompetech.com. Licensed under{' '}
                <a
                  href="http://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Creative Commons: By Attribution 4.0 License
                </a>
              </p>


              {showPrayerSection && (
              <p>
                <strong>Spiritual Warfare & Deliverance Ministry:</strong> Content inspired by the teaching of{' '}
                <a
                  href="https://www.youtube.com/@LogosVoiceTV"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Rev. Dr. John Jose Vettiyankal V.C.
                </a>
                , Logos Ministries, Bangalore. For healing, deliverance and anointing, visit{' '}
                <a
                  href="https://www.youtube.com/@LogosVoiceTV"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  logosvoice.tv
                </a>.
              </p>
              )}
            </div>
          </section>

          {/* Contact Us */}
          <section className="pilgrim-prose-divided">
            <h2>
              Contact Us
            </h2>
            <div>
              <p>
                We welcome your feedback, suggestions, and questions.
              </p>
              <div className="pilgrim-contact-card">
                <Mail size={22} strokeWidth={1} />
                <a href="mailto:feedback@divinepilgrim.com">
                  feedback@divinepilgrim.com
                </a>
              </div>
              <p className="pilgrim-prose-small">
                Whether you've found an error, have ideas for new features, or simply want to share
                how these virtual pilgrimages have touched your faith journey—we'd love to hear from you.
              </p>
            </div>
          </section>

          {/* SUPPORT SECTION - Change false to true after 1-3 months when you have user traction
              Good triggers: 1000+ users, approaching Azure free tier, proven engagement
          */}
          {false && <section id="support" className="border-t pt-8 scroll-mt-20">
            <h2>
              💝 Support This Ministry
            </h2>
            <div>
              <p className="text-lg">
                Divine Pilgrim will always be <strong>free for everyone</strong>. Your donation helps cover
                infrastructure costs and allows us to scale as more people discover these sacred experiences.
              </p>

              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 my-6">
                <h3 className="font-bold text-[#2C5F87] mb-3">What Your Donation Supports:</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-[#D4AF37] font-bold">☁️</span>
                    <span><strong>Cloud Hosting:</strong> Server infrastructure and automation workflows (~$20-50/month)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#D4AF37] font-bold">🎙️</span>
                    <span><strong>AI Voice Services:</strong> Premium neural voices from Azure (currently free tier, ~$10-30/month as we scale)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#D4AF37] font-bold">🔧</span>
                    <span><strong>Ongoing Development:</strong> New tours, features, and content improvements</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#D4AF37] font-bold">🌍</span>
                    <span><strong>Reaching More Souls:</strong> Marketing and outreach to share these sacred stories</span>
                  </li>
                </ul>
                <p className="text-xs text-gray-600 mt-4 italic">
                  Estimated monthly costs at scale: $50-100
                </p>
              </div>

              <div className="bg-white border-2 border-[#D4AF37] rounded-xl p-6 text-center">
                <h3 className="font-bold text-xl text-[#2C5F87] mb-4">How to Donate</h3>

                <div className="space-y-4 mb-6">
                  <p className="text-gray-600">Every donation helps:</p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <div className="bg-gradient-to-br from-[#f5f5f0] to-[#e8e8f5] px-6 py-3 rounded-lg">
                      <div className="font-bold text-[#2C5F87]">$5</div>
                      <div className="text-xs text-gray-600">Support hosting</div>
                    </div>
                    <div className="bg-gradient-to-br from-[#f5f5f0] to-[#e8e8f5] px-6 py-3 rounded-lg">
                      <div className="font-bold text-[#2C5F87]">$10</div>
                      <div className="text-xs text-gray-600">Cover weekly costs</div>
                    </div>
                    <div className="bg-gradient-to-br from-[#f5f5f0] to-[#e8e8f5] px-6 py-3 rounded-lg">
                      <div className="font-bold text-[#2C5F87]">$25</div>
                      <div className="text-xs text-gray-600">Half month's costs</div>
                    </div>
                    <div className="bg-gradient-to-br from-[#f5f5f0] to-[#e8e8f5] px-6 py-3 rounded-lg">
                      <div className="font-bold text-[#2C5F87]">Any Amount</div>
                      <div className="text-xs text-gray-600">Every dollar helps!</div>
                    </div>
                  </div>
                </div>

                {/* PayPal Button - User needs to replace with their actual PayPal link */}
                <div className="space-y-3">
                  <a
                    href="YOUR_PAYPAL_DONATE_LINK_HERE"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block bg-[#0070ba] hover:bg-[#005a94] text-white px-8 py-4 rounded-full font-bold text-lg transition-colors shadow-lg hover:shadow-xl"
                  >
                    💳 Donate via PayPal
                  </a>
                  <p className="text-xs text-gray-500">
                    Secure payment through PayPal (no account required)
                  </p>
                </div>
              </div>

              <div className="bg-gradient-to-r from-green-50 to-teal-50 rounded-xl p-6 text-center">
                <p className="text-sm text-gray-700 italic">
                  "Help us bring Saint Carlo Acutis' vision of digital Catholic education to life.
                  Unlike subscription apps that charge $90/year, Divine Pilgrim will always be free.
                  Your donation helps us cover infrastructure costs and reach more people with these sacred stories."
                </p>
              </div>

              <p className="text-sm text-gray-600 text-center">
                <strong>Thank you for your generosity!</strong> Every donation, no matter the size,
                helps us reach more souls and share the beauty of our Catholic faith.
              </p>
            </div>
          </section>}

          {/* Back to Tours */}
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

