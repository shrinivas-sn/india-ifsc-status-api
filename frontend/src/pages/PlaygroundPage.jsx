import { useEffect, useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import StatusBadge from '../components/StatusBadge';
import { DEFAULT_SITE_URL } from '../content/site';

const SAMPLES = [
  { label: 'CORP0000208 (replaced)', value: 'CORP0000208' },
  { label: 'ORBC0101685 (replaced)', value: 'ORBC0101685' },
  { label: 'PUNB0168510 (listed)', value: 'PUNB0168510' },
  { label: 'SGBA0000123 (no longer listed)', value: 'SGBA0000123' },
  { label: 'BADCODE (400 error)', value: 'BADCODE' },
];

export default function PlaygroundPage({ origin }) {
  const [endpoint, setEndpoint] = useState('ifsc');
  const [code, setCode] = useState('CORP0000208');
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [displayBase, setDisplayBase] = useState(origin || DEFAULT_SITE_URL);

  useEffect(() => {
    if (!origin && typeof window !== 'undefined') {
      setDisplayBase(window.location.origin);
    }
  }, [origin]);

  const path =
    endpoint === 'ifsc'
      ? `/v1/ifsc/${encodeURIComponent(code.trim())}`
      : endpoint === 'mergers'
        ? '/v1/mergers'
        : '/v1/meta';

  const curl = `curl -s "${displayBase}${path}"`;

  async function runRequest(e) {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(path);
      setStatus(res.status);
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setStatus(0);
      setResult({ error: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="wrap section">
      <h1>Playground</h1>
      <p className="lede">Send live requests to the API and inspect the exact JSON envelope.</p>

      <form className="playground-form" onSubmit={runRequest}>
        <CustomSelect
          id="endpoint-select"
          label="Endpoint"
          value={endpoint}
          onChange={setEndpoint}
          options={[
            { value: 'ifsc', label: 'GET /v1/ifsc/{code}' },
            { value: 'mergers', label: 'GET /v1/mergers' },
            { value: 'meta', label: 'GET /v1/meta' },
          ]}
        />
        {endpoint === 'ifsc' && (
          <label className="field" htmlFor="ifsc-input">
            <span>IFSC code</span>
            <input
              id="ifsc-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CORP0000208"
              autoComplete="off"
            />
          </label>
        )}
        <button type="submit" className="button" disabled={loading}>
          {loading ? 'Loading...' : 'Send request'}
        </button>
      </form>

      {endpoint === 'ifsc' && (
        <div className="chip-row" aria-label="Sample IFSC codes">
          {SAMPLES.map((s) => (
            <button key={s.value} type="button" className="chip" onClick={() => setCode(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      <CodeSnippet label="curl" text={curl} />

      {result && (
        <section className="section--tight">
          <div style={{ marginBottom: '0.5rem' }}>
            <StatusBadge tone={status >= 200 && status < 300 ? 'ok' : status === 400 ? 'warn' : 'danger'}>
              HTTP {status}
            </StatusBadge>
          </div>
          <JsonViewer label="Response body" data={result} />
        </section>
      )}
    </div>
  );
}
