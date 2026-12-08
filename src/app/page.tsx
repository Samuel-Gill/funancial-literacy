import Link from 'next/link';
import {Brand} from '@/components/brand';

export default function Home() {
  return (
    <main id="main" className="landing" data-theme="garden">
      <header className="topbar">
        <div className="brand">
          <Brand width={60} height={60} priority />
          <span>Funancial Literacy</span>
        </div>
        <div className="actions">
          <Link className="button secondary" href="/workspace">
            Open workspace
          </Link>
          <Link className="button" href="/login">
            Sign in
          </Link>
        </div>
      </header>

      <section className="hero hero-home">
        <div>
          <p className="eyebrow">GRADES 1–5 · V0.2 FOUNDATION</p>
          <h1>Make it Make Cents!</h1>
          <p className="lead">
            A financial literacy world where children learn through adventures, while teachers and families
            gain practical tools to guide the journey.
          </p>
          <div className="actions">
            <Link className="button" href="/workspace">
              Enter Funancial Literacy
            </Link>
            <Link className="button secondary" href="/login">
              Sign in to your account
            </Link>
          </div>
          <p className="fine">Brand-integrated development build • Synthetic accounts only</p>
        </div>

        <div className="hero-art branded-panel">
          <Brand mascot width={480} height={400} priority />
          <div className="island">
            <strong>Turning Challenges into Change!</strong>
          </div>
        </div>
      </section>

      <section className="tiles feature-grid">
        <article>
          <span className="tile-icon">🎒</span>
          <h2>Student adventure world</h2>
          <p>
            Playful, age-appropriate learning with money missions, practice activities and a bright visual
            identity powered by Numero.
          </p>
        </article>
        <article>
          <span className="tile-icon">📘</span>
          <h2>Teacher support</h2>
          <p>
            View class progress, quick teaching ideas and next-step recommendations based on student practice.
          </p>
        </article>
        <article>
          <span className="tile-icon">🐷</span>
          <h2>Family engagement</h2>
          <p>
            Parents can monitor linked learners, celebrate progress and try short at-home financial literacy
            conversations.
          </p>
        </article>
      </section>
    </main>
  );
}
