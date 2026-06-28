import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Use · How Things Work',
  description: 'Terms and conditions for using How Things Work.',
};

const EFFECTIVE = 'July 1, 2025';

export default function TermsPage() {
  return (
    <div className="max-w-2xl mx-auto py-10">
      <h1 className="text-2xl font-extrabold text-text-primary mb-1">Terms of Use</h1>
      <p className="text-xs text-text-muted mb-8">Effective date: {EFFECTIVE}</p>

      <div className="space-y-7 text-text-secondary leading-relaxed text-sm">
        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">1. Acceptance</h2>
          <p>By using How Things Work you agree to these Terms. If you do not agree, please do not use the service.</p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">2. Use of the service</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>You must be at least 13 years old.</li>
            <li>You are responsible for your account security.</li>
            <li>You agree not to disrupt or abuse the service.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">3. User content</h2>
          <p>
            Reactions and feedback you submit remain yours. By submitting, you grant How Things Work a non-exclusive, royalty-free licence to display
            that content on the platform. You must not submit unlawful or harmful content.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">4. Intellectual property</h2>
          <p>
            All article content, diagrams, and branding are owned by Amit Upadhyay or their respective creators. Do not reproduce platform content
            without permission.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">5. Disclaimer of warranties</h2>
          <p>
            The service is provided &ldquo;as is&rdquo; without warranties of any kind. We do not guarantee the accuracy or completeness of any
            article content.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">6. Limitation of liability</h2>
          <p>
            To the fullest extent permitted by law, How Things Work and its operator shall not be liable for any indirect or consequential damages.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">7. Changes</h2>
          <p>Continued use after an update constitutes acceptance of the revised Terms.</p>
        </section>

        <section>
          <h2 className="text-base font-bold text-text-primary mb-2">8. Contact</h2>
          <p>
            Questions? Email{' '}
            <a href="mailto:connect@howthingswork.live" className="text-accent underline underline-offset-2">
              connect@howthingswork.live
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
