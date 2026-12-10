type ComingSoonProps = {
  title: string;
  description: string;
  phase: string;
  features: string[];
};

function ComingSoon({
  title,
  description,
  phase,
  features
}: ComingSoonProps) {
  return (
    <>
      <div className="page-heading">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <section className="coming-soon-panel">
        <div className="coming-soon-icon">✦</div>

        <span className="coming-soon-label">
          {phase}
        </span>

        <h2>Coming Soon</h2>

        <p>
          This section is currently under development.
          The following capabilities are planned:
        </p>

        <div className="planned-features">
          {features.map(feature => (
            <div className="planned-feature" key={feature}>
              <span>✓</span>
              {feature}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export default ComingSoon;