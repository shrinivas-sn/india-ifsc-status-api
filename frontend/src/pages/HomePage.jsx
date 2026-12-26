import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { DEFAULT_SITE_URL, NOTE } from '../content/site';

export default function HomePage({ origin }) {
  const base = origin || DEFAULT_SITE_URL;
  const sampleCurl = `curl -s "${base}/v1/ifsc/CORP0000208"`;

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <span className="hero-kicker">KEYLESS REST API · CORS * · PUBLIC DOMAIN DATASET</span>
          <h1>Check whether an Indian IFSC code is still listed</h1>
          <p className="lede">
            Look up any 11-character IFSC code against historical <code>razorpay/ifsc</code> releases since December 2024
            and six published bank merger sheets. See <code>listed</code>, <code>replaced</code>, or <code>no_longer_listed</code> — never guessed.
          </p>
          <div className="hero-actions">
            <Link to="/playground" className="button">Try the playground</Link>
            <Link to="/docs" className="button button--secondary">Read API docs</Link>
          </div>

          <div className="stat-grid">
            <div className="stat-card">
              <strong>{snapshot.counts.total.toLocaleString('en-IN')}</strong>
              <span>Tracked IFSC codes</span>
            </div>
            <div className="stat-card">
              <strong>{snapshot.counts.listed.toLocaleString('en-IN')}</strong>
              <span>Listed in {snapshot.latest_release.tag}</span>
            </div>
            <div className="stat-card">
              <strong>{snapshot.counts.sheet_pairs.toLocaleString('en-IN')}</strong>
              <span>Sourced merger pairs</span>
            </div>
            <div className="stat-card">
              <strong>{snapshot.counts.no_longer_listed.toLocaleString('en-IN')}</strong>
              <span>No longer listed</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Three explicit statuses</h2>
          <div className="card-grid">
            <div className="card">
              <StatusBadge tone="ok">listed</StatusBadge>
              <h3 style={{ marginTop: '0.65rem' }}>Present in latest release</h3>
              <p className="muted">
                The code appears in <code>{snapshot.latest_release.tag}</code> (published {snapshot.latest_release.published_at.slice(0, 10)}).
              </p>
            </div>
            <div className="card">
              <StatusBadge tone="warn">replaced</StatusBadge>
              <h3 style={{ marginTop: '0.65rem' }}>Mapped in a merger sheet</h3>
              <p className="muted">
                Absent from the latest release, with a sourced replacement in one of the six merger CSV sheets and a check on whether that successor is still listed.
              </p>
            </div>
            <div className="card">
              <StatusBadge tone="danger">no_longer_listed</StatusBadge>
              <h3 style={{ marginTop: '0.65rem' }}>Dropped without a sheet pair</h3>
              <p className="muted">
                Seen in an earlier release since December 2024 but absent from the latest release, with its <code>last_seen</code> tag.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap measure">
          <h2>Quick start</h2>
          <CodeSnippet label="curl" text={sampleCurl} />
          <p className="notice">{NOTE}</p>
        </div>
      </section>
    </>
  );
}
