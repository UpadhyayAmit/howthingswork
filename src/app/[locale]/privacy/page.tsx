import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy · How Things Work',
  description: 'How How Things Work collects, uses, and protects your data.',
};

const EFFECTIVE = 'July 1, 2025';

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto py-10">
      <h1 className="text-2xl font-extrabold text-text-primary mb-1">Privacy Policy</h1>
      <p className="text-xs text-text-muted mb-8">Effective date: {EFFECTIVE}</p>

      <div className="space-y-7 text-text-secondary leading-relaxed text-sm">
        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">1. Who we are</h2>
          <p>
            How Things Work is operated by Amit Upadhyay. Contact:{' '}
            <a href="mailto:privacy@howthingswork.live" className="text-accent underline underline-offset-2">
              privacy@howthingswork.live
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">2. Data we collect</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-text-primary">Account data</strong> — Name, email, and profile picture provided through our sign-in system
              when you create an account.
            </li>
            <li>
              <strong className="text-text-primary">Usage data</strong> — Reactions, helpful/not-helpful votes, and comments you submit on
              articles.
            </li>
            <li>
              <strong className="text-text-primary">Contact data</strong> — Name, email, subject, message from the contact form.
            </li>
            <li>
              <strong className="text-text-primary">Analytics</strong> — Aggregated, anonymised page-view data. No personal identifiers stored.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">3. How we use your data</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To display your reactions and feedback on articles.</li>
            <li>To respond to contact inquiries.</li>
            <li>To improve the platform by understanding which topics are most helpful.</li>
          </ul>
          <p className="mt-2">We never sell your personal data.</p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">4. Service providers</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-text-primary">Authentication provider</strong> — Helps create accounts, sign users in, and protect sessions.
            </li>
            <li>
              <strong className="text-text-primary">Data storage provider</strong> — Stores user-generated content such as comments, reactions,
              and feedback.
            </li>
            <li>
              <strong className="text-text-primary">Hosting provider</strong> — Delivers How Things Work pages and application files securely.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">5. Data retention &amp; deletion</h2>
          <p>
            Account data is retained while you have an account. Request deletion at{' '}
            <a href="mailto:privacy@howthingswork.live" className="text-accent underline underline-offset-2">
              privacy@howthingswork.live
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">6. Cookies</h2>
          <p>
            We use essential cookies for authentication, preferences, and basic site functionality. Optional analytics runs only after you choose
            “Allow analytics” in the cookie banner. No advertising cookies are used.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">7. Changes</h2>
          <p>Material changes are communicated by updating the effective date above.</p>
        </section>
      </div>
    </div>
  );
}
