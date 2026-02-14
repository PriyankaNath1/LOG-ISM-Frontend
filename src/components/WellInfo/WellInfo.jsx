import "./WellInfo.css";

function WellInfo({ well }) {
  const info = well?.wellInfo || [];

  if (!info.length) {
    return null;
  }

  const wellNameItem = info.find(
    (item) => item.mnemonic?.toUpperCase() === "WELL"
  );

  const displayName =
    wellNameItem?.value || well.wellName || "Well information";

  return (
    <div className="card well-info-card">
      <div className="well-info-header">
        <div className="well-info-title">{displayName}</div>
        <div className="well-info-subtitle">Well information block</div>
      </div>

      <div className="well-info-grid">
        {info.map((item) => (
          <div
            key={item.mnemonic}
            className="well-info-item"
          >
            <div className="well-info-label">
              {item.mnemonic}
              {item.unit && (
                <span className="well-info-unit">
                  {" "}
                  ({item.unit})
                </span>
              )}
            </div>
            {item.value && (
              <div className="well-info-value">{item.value}</div>
            )}
            {item.description && (
              <div className="well-info-desc">{item.description}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default WellInfo;
