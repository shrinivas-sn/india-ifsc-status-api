import CodeSnippet from '../components/CodeSnippet';
import { API_ENDPOINTS } from '../content/apiReference';
import { DEFAULT_SITE_URL, NOTE } from '../content/site';

export default function DocsPage({ origin }) {
  const base = origin || DEFAULT_SITE_URL;
  const sampleEnvelope = JSON.stringify(
    {
      success: true,
      data: {
        ifsc: 'CORP0000208',
        status: 'replaced',
        bank: null,
        branch: null,
        last_seen: null,
        replaced_by: 'UBIN0902080',
        replacement_source: 'https://github.com/razorpay/ifsc/releases/download/1.5.7/corp-ubin.csv',
        replacement_listed: true,
        note: NOTE,
      },
      meta: {
        count: 1,
        latest_release: 'v2.0.62',
        source: 'razorpay/ifsc releases and published merger sheets',
      },
    },
    null,
    2,
  );

  return (
    <div className="wrap section measure">
      <h1>API Documentation</h1>
      <p className="lede">
        All routes are free, keyless, CORS-enabled (<code>*</code>), and rate limited to 100 requests per 15 minutes per IP address on each server instance.
      </p>

      <section className="section">
        <h2>Base URL</h2>
        <CodeSnippet label="Base URL" text={base} />
      </section>

      <section className="section">
        <h2>Endpoints</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Route</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {API_ENDPOINTS.map((ep) => (
                <tr key={ep.path}>
                  <td><code>{ep.method} {ep.path}</code></td>
                  <td>
                    {ep.summary}
                    <div className="muted" style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>{ep.query}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Response envelope</h2>
        <p>Every successful data response carries a <code>note</code>: &ldquo;{NOTE}&rdquo;</p>
        <CodeSnippet label="200 OK — GET /v1/ifsc/CORP0000208" text={sampleEnvelope} />
      </section>

      <section className="section">
        <h2>Error codes</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>HTTP</th>
                <th>Code</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>400</td>
                <td><code>INVALID_IFSC</code></td>
                <td>Input does not match <code>[A-Z]{'{4}'}0[A-Z0-9]{'{6}'}</code> or code is missing.</td>
              </tr>
              <tr>
                <td>404</td>
                <td><code>UNKNOWN_IFSC</code></td>
                <td>Not in the releases or merger sheets checked. This does not mean the code is invalid.</td>
              </tr>
              <tr>
                <td>429</td>
                <td><code>RATE_LIMITED</code></td>
                <td>More than 100 requests in 15 minutes from the same IP on this server instance.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
