import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';

export default function StatusPage() {
  return (
    <div className="wrap section">
      <h1>Status &amp; Data Coverage</h1>
      <p className="lede">
        Static build snapshot of the committed dataset powering this API.
      </p>

      <div className="stat-grid">
        <div className="stat-card">
          <strong>{snapshot.latest_release.tag}</strong>
          <span>Latest razorpay/ifsc release</span>
        </div>
        <div className="stat-card">
          <strong>{snapshot.releases_compared.length}</strong>
          <span>Releases compared since Dec 2024</span>
        </div>
        <div className="stat-card">
          <strong>{snapshot.counts.shards}</strong>
          <span>Bank-prefix JSON shards</span>
        </div>
        <div className="stat-card">
          <strong>{snapshot.counts.replacements_no_longer_listed}</strong>
          <span>Sheet replacements no longer listed</span>
        </div>
      </div>

      <section className="section">
        <h2>Merger sheets included</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Merged Bank</th>
                <th>Acquirer</th>
                <th>Pairs</th>
                <th>Replacements no longer listed</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.mergers.map((m) => (
                <tr key={m.id}>
                  <td>{m.merged_bank}</td>
                  <td>{m.acquirer}</td>
                  <td><code>{m.pair_count.toLocaleString('en-IN')}</code></td>
                  <td>
                    <StatusBadge tone={m.replacements_no_longer_listed > 0 ? 'warn' : 'ok'}>
                      {m.replacements_no_longer_listed}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Recent releases compared</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tag</th>
                <th>Published</th>
              </tr>
            </thead>
            <tbody>
              {[...snapshot.releases_compared].reverse().map((r) => (
                <tr key={r.tag}>
                  <td><code>{r.tag}</code></td>
                  <td>{r.published_at.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
