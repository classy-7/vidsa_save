import { Link } from 'react-router-dom';

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>VidSave processes media files you upload or links you submit solely to perform the conversion you requested.</p>
      <ul>
        <li>Uploaded files are stored temporarily on our server only while a job runs and are deleted automatically (jobs expire after about 1 hour).</li>
        <li>We do not sell, share, or publish your files or personal data.</li>
        <li>Server logs may include IP addresses for security and rate-limiting purposes.</li>
        <li>YouTube links are analyzed only through YouTube's official oEmbed endpoint; we do not store YouTube video data.</li>
      </ul>
      <p>By using this service you confirm you own the content or have the rights to process it.</p>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>By using VidSave you agree to the following:</p>
      <ul>
        <li>Only upload or process content you own or are explicitly authorized to use. Do not use this service to infringe copyright or violate any platform's terms of service.</li>
        <li>YouTube downloads are not offered; YouTube links are used only for official oEmbed metadata previews.</li>
        <li>We do not guarantee availability and may rate-limit or remove abusive usage.</li>
        <li>Files are processed "as is"; ensure they are not malicious or illegal.</li>
      </ul>
      <p>Questions? Contact us through the feedback option on the site.</p>
    </LegalPage>
  );
}

function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-extrabold text-ink">{title}</h1>
      <div className="prose prose-sm mt-6 space-y-4 text-ink-soft [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:leading-relaxed">
        {children}
      </div>
      <Link to="/" className="mt-8 inline-block text-sm font-semibold text-brand-600 hover:underline">
        ← Back to home
      </Link>
    </main>
  );
}
