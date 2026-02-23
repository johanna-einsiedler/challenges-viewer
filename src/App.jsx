import { useMemo, useState } from "react";
import conditions from "./data/conditions.json";
import challenges from "./data/challenges.json";
import conditionLinks from "./data/links_conditions.json";
import amplifierLinks from "./data/links_amplifiers.json";
import challengeLinks from "./data/links_challenges.json";
import amplifiers from "./data/amplifiers.json";
import mitigators from "./data/mitigators.json";
import mitigatorLinks from "./data/links_mitigators.json";

// ─── HELPERS ─────────────────────────────────────────────────────────
const lookup = (list, id) => list.find((x) => x.id === id);
const toArray = (val) => (Array.isArray(val) ? val : val ? [val] : []);
const uniqById = (arr) => {
  const seen = new Set();
  return arr.filter((item) => {
    if (!item || !item.id) return false;
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};
const formatCitationLabel = (citation) => {
  if (!citation || typeof citation !== "string") return null;
  const yearMatch = citation.match(/(19|20)\d{2}/);
  const year = yearMatch ? yearMatch[0] : null;
  const authorPart = citation.split(/[.,]/)[0].trim();
  if (!authorPart) return year || null;
  return year ? `${authorPart}, ${year}` : authorPart;
};
const normalizeCitation = (c) => {
  if (!c) return null;
  if (typeof c === "string") {
    return { label: formatCitationLabel(c) || c, full: c, url: null };
  }
  if (typeof c === "object") {
    const label = c.label || formatCitationLabel(c.full || c.text || "");
    return {
      label: label || c.full || c.text || null,
      full: c.full || c.text || c.label || null,
      url: c.url || null,
    };
  }
  return null;
};

const mitigatorsList = Array.isArray(mitigators) ? mitigators : toArray(mitigators);
const mitigatorLinksList = Array.isArray(mitigatorLinks) ? mitigatorLinks : toArray(mitigatorLinks);

// ─── PRESENTATION COMPONENTS ─────────────────────────────────────────
const Chip = ({ label, id, accent, onClick, clickable = false, fullWidth = true }) => (
  <button
    onClick={onClick}
    style={{
      display: "flex",
      alignItems: "flex-start",
      gap: 6,
      padding: "6px 10px",
      border: "1.5px solid #d4d4d4",
      borderRadius: 5,
      background: "#fff",
      cursor: clickable ? "pointer" : "default",
      fontFamily: "'Georgia', serif",
      fontSize: 11.5,
      color: "#222",
      textAlign: "left",
      lineHeight: 1.3,
      width: fullWidth ? "100%" : "auto",
      transition: "border-color 0.15s, box-shadow 0.15s",
    }}
    onMouseEnter={(e) => {
      if (clickable) {
        e.currentTarget.style.borderColor = accent;
        e.currentTarget.style.boxShadow = `0 0 0 1px ${accent}44`;
      }
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.borderColor = "#d4d4d4";
      e.currentTarget.style.boxShadow = "none";
    }}
  >
    <span
      style={{
        fontSize: 8,
        fontWeight: 700,
        color: accent,
        letterSpacing: 0.4,
        whiteSpace: "nowrap",
        background: `${accent}14`,
        padding: "2px 5px",
        borderRadius: 3,
        flexShrink: 0,
        marginTop: 1,
      }}
    >
      {id}
    </span>
    <span>{label}</span>
  </button>
);

const ColSection = ({ title, items, accent, onSelect, emptyText, clickable = false }) => (
  <div
    style={{
      border: "1.5px solid #e8e8e8",
      borderRadius: 8,
      padding: 12,
      background: "#fafafb",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      minWidth: 0,
    }}
  >
    <div
      style={{
        fontSize: 8.5,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: 1.4,
        color: accent,
        marginBottom: 8,
        whiteSpace: "nowrap",
      }}
    >
      {title}
    </div>
    {items.length === 0 ? (
      <div style={{ fontSize: 11, color: "#b0b0b0", fontStyle: "italic" }}>{emptyText || "None"}</div>
    ) : (
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {items.map((item) => (
          <Chip
            key={item.id}
            id={item.id}
            label={item.shortName || item.name}
            accent={accent}
            clickable={clickable}
            onClick={() => clickable && onSelect(item.id)}
          />
        ))}
      </div>
    )}
  </div>
);

const RowSection = ({ title, items, accent, emptyText, onSelect, clickable = false }) => (
  <div
    style={{
      border: "1.5px solid #e8e8e8",
      borderRadius: 8,
      padding: "12px 14px",
      background: "#fafafb",
    }}
  >
    <div
      style={{
        fontSize: 8.5,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: 1.4,
        color: accent,
        marginBottom: 8,
      }}
    >
      {title}
    </div>
    {items.length === 0 ? (
      <div style={{ fontSize: 11, color: "#b0b0b0", fontStyle: "italic" }}>{emptyText || "None"}</div>
    ) : (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {items.map((item) => (
          <Chip
            key={item.id}
            id={item.id}
            label={item.shortName || item.name}
            accent={accent}
            clickable={clickable}
            fullWidth={false}
            onClick={() => clickable && onSelect(item.id)}
          />
        ))}
      </div>
    )}
  </div>
);

const HDash = ({ color }) => <div style={{ width: 12, borderTop: `2px dashed ${color}`, alignSelf: "center" }} />;
const VDash = ({ color }) => (
  <div style={{ height: 18, borderLeft: `2px dashed ${color}`, margin: "10px auto" }} aria-hidden="true" />
);

// ─── MAIN ───────────────────────────────────────────────────────────
function App() {
  const defaultChallenge = challenges.find((c) => c.type === "root") || challenges[0] || {};
  const [selectedId, setSelectedId] = useState(defaultChallenge.id || "");
  const [selectedType, setSelectedType] = useState("challenge");
  const [tooltip, setTooltip] = useState({ show: false, text: "", x: 0, y: 0 });

  const {
    selected,
    upstreamChallenges,
    downstreamChallenges,
    linkedConditions,
    linkedAmplifiers,
    linkedMitigators,
    conditionRoots,
    conditionDownstream,
    amplifierRootGroups,
  } = useMemo(() => {
    const selectedChallenge = selectedType === "challenge" ? lookup(challenges, selectedId) : null;
    const selectedCondition = selectedType === "condition" ? lookup(conditions, selectedId) : null;
    const selectedAmplifier = selectedType === "amplifier" ? lookup(amplifiers, selectedId) : null;
    const selectedMitigator = selectedType === "mitigator" ? lookup(mitigatorsList, selectedId) : null;
    const node = selectedChallenge || selectedCondition || selectedAmplifier || selectedMitigator || null;

    // Normalize link fields for flexibility
    const linkChallengeId = (link) => link.challengeId || link.to || link.target || link.challenge || null;
    const linkConditionId = (link) => link.conditionId || link.from || link.source || link.condition || null;
    const linkAmplifierId = (link) => link.amplifierId || link.from || link.source || link.amplifier || null;
    const linkMitigatorId = (link) => link.mitigatorId || link.from || link.source || link.mitigator || null;

    // Challenge navigation
    const upstream =
      selectedType === "challenge"
        ? uniqById(
            challengeLinks
              .filter((link) => link.to === selectedId)
              .map((link) => lookup(challenges, link.from))
              .filter(Boolean)
          )
        : [];

    const downstream =
      selectedType === "challenge"
        ? uniqById(
            challengeLinks
              .filter((link) => link.from === selectedId)
              .map((link) => lookup(challenges, link.to))
              .filter(Boolean)
          )
        : [];

    // Conditions for challenges (direct + inherited from upstream roots)
    let conditionsForChallenge = [];
    if (selectedType === "challenge" && selectedChallenge) {
      const direct = conditionLinks
        .filter((cl) => linkChallengeId(cl) === selectedId)
        .map((cl) => lookup(conditions, linkConditionId(cl)))
        .filter(Boolean);

      const upstreamRoots = upstream.filter((c) => c.type === "root");
      const inherited = conditionLinks
        .filter((cl) => upstreamRoots.some((root) => root.id === linkChallengeId(cl)))
        .map((cl) => lookup(conditions, linkConditionId(cl)))
        .filter(Boolean);

      conditionsForChallenge = uniqById([...direct, ...inherited]);
    }

    // Condition-centric view
    let rootsForCondition = [];
    let downstreamForCondition = [];
    if (selectedType === "condition" && selectedCondition) {
      rootsForCondition = uniqById(
        conditionLinks
          .filter((cl) => linkConditionId(cl) === selectedId)
          .map((cl) => lookup(challenges, linkChallengeId(cl)))
          .filter(Boolean)
      );

      const downstreamFromRoots = rootsForCondition
        .flatMap((root) =>
          challengeLinks
            .filter((link) => link.from === root.id)
            .map((link) => lookup(challenges, link.to))
            .filter(Boolean)
        );

      downstreamForCondition = uniqById(downstreamFromRoots);
    }

    // Amplifier-centric view: only roots directly linked, downstream of those roots
    let rootGroupsForAmplifier = [];
    if (selectedType === "amplifier" && selectedAmplifier) {
      const rootLinks = amplifierLinks
        .filter((link) => linkAmplifierId(link) === selectedId)
        .map((link) => {
          const target = lookup(challenges, linkChallengeId(link));
          return { target, mechanism: link.mechanism || "Mechanism not specified" };
        })
        .filter(({ target }) => target && target.type === "root");

      const rootMap = new Map();
      rootLinks.forEach(({ target, mechanism }) => {
        if (!rootMap.has(target.id)) {
          rootMap.set(target.id, {
            root: { id: target.id, name: target.shortName || target.name, mechanism },
            downstream: [],
          });
        }

        const group = rootMap.get(target.id);
        const down = challengeLinks
          .filter((link) => link.from === target.id || linkChallengeId(link) === target.id)
          .map((link) => lookup(challenges, link.to || linkChallengeId(link)))
          .filter((c) => c && c.type === "downstream");

        down.forEach((child) => {
          if (!group.downstream.find((d) => d.id === child.id)) {
            group.downstream.push({ id: child.id, name: child.shortName || child.name, mechanism });
          }
        });
      });

      rootGroupsForAmplifier = Array.from(rootMap.values());
    }

    const amps =
      selectedType === "challenge"
        ? uniqById(
            amplifierLinks
              .filter((link) => linkChallengeId(link) === selectedId)
              .map((link) => lookup(amplifiers, linkAmplifierId(link)))
              .filter(Boolean)
          )
        : [];

    const mits =
      selectedType === "challenge"
        ? uniqById(
            mitigatorLinksList
              .filter((link) => linkChallengeId(link) === selectedId)
              .map((link) => lookup(mitigatorsList, linkMitigatorId(link)))
              .filter(Boolean)
          )
        : [];

    return {
      selected: node,
      upstreamChallenges: upstream,
      downstreamChallenges: downstream,
      linkedConditions: selectedType === "challenge" ? conditionsForChallenge : [],
      linkedAmplifiers: amps,
      linkedMitigators: mits,
      conditionRoots: rootsForCondition,
      conditionDownstream: downstreamForCondition,
      amplifierRootGroups: rootGroupsForAmplifier,
    };
  }, [selectedId, selectedType]);

  const citationChips = useMemo(
    () => toArray((selected || {}).citation || (selected || {}).citations).map(normalizeCitation).filter(Boolean),
    [selected]
  );

  const hasAmplifiers = linkedAmplifiers.length > 0;
  const hasMitigators = linkedMitigators.length > 0;
  const hasDownstream = downstreamChallenges.length > 0;
  const showConditionRelations = selectedType === "condition";
  const showAmplifierRelations = selectedType === "amplifier";
  const hasAmplifierRoots = amplifierRootGroups.length > 0;

  const selectNode = (type, id) => {
    setSelectedType(type);
    setSelectedId(id);
    setTooltip({ show: false, text: "", x: 0, y: 0 });
  };

  const centerCard = (
    <div
      style={{
        flex: 1,
        border: "2px solid #222",
        borderRadius: 10,
        padding: "16px 20px",
        background: "#fff",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        minWidth: 0,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 6 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            background: "#222",
            color: "#fff",
            padding: "3px 10px",
            borderRadius: 4,
            letterSpacing: 0.5,
          }}
        >
          {selected?.id || selectedId}
        </span>
        <span
          style={{
            fontSize: 9,
            textTransform: "uppercase",
            letterSpacing: 1,
            color:
              selectedType === "challenge"
                ? selected?.type === "root"
                  ? "#7C3AED"
                  : "#D97706"
                : selectedType === "amplifier"
                ? "#DC2626"
                : selectedType === "mitigator"
                ? "#059669"
                : "#6B7280",
            fontWeight: 600,
          }}
        >
          {selectedType}
        </span>
      </div>
      <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 6px", lineHeight: 1.3 }}>
        {selected?.name || selected?.shortName || selectedId || "Select a node"}
      </h2>
      <p style={{ fontSize: 12, color: "#555", lineHeight: 1.6, margin: "0 0 12px" }}>
        {selected?.description || "No description available."}
      </p>
      <div
        style={{
          display: "flex",
          gap: 12,
          paddingTop: 10,
          borderTop: "1px solid #eee",
          flexWrap: "wrap",
        }}
      >
        {[
          { label: "Cond.", count: linkedConditions.length, color: "#6B7280" },
          { label: "Up", count: upstreamChallenges.length, color: "#7C3AED" },
          { label: "Down", count: downstreamChallenges.length, color: "#D97706" },
          { label: "Amp.", count: linkedAmplifiers.length, color: "#DC2626" },
          { label: "Mit.", count: linkedMitigators.length, color: "#059669" },
        ].map((s) => (
          <div key={s.label} style={{ fontSize: 10, color: s.color, fontWeight: 600 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{s.count}</span>{" "}
            <span style={{ textTransform: "uppercase", letterSpacing: 0.5, fontSize: 8 }}>{s.label}</span>
          </div>
        ))}
      </div>
      {citationChips.length > 0 && (
        <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
          {citationChips.map((c) => (
            <button
              key={c.label}
              style={{
                border: "1px solid #d4d4d4",
                background: "#f8f8f8",
                borderRadius: 4,
                padding: "4px 8px",
                fontSize: 10,
                color: "#444",
                cursor: c.url ? "pointer" : "default",
                fontFamily: "'Georgia', serif",
              }}
              aria-label={`Citation ${c.label}`}
              onMouseEnter={(e) => {
                if (!c.full) return;
                setTooltip({ show: true, text: c.full, x: e.clientX + 12, y: e.clientY + 12 });
              }}
              onMouseMove={(e) => {
                if (!c.full) return;
                setTooltip((t) => ({ ...t, x: e.clientX + 12, y: e.clientY + 12 }));
              }}
              onMouseLeave={() => setTooltip({ show: false, text: "", x: 0, y: 0 })}
              onClick={() => {
                if (c.url) window.open(c.url, "_blank", "noopener,noreferrer");
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      style={{
        fontFamily: "'Georgia', 'Times New Roman', serif",
        maxWidth: 1120,
        margin: "0 auto",
        padding: "20px 12px",
        color: "#222",
        background: "#fff",
        minHeight: "100vh",
      }}
    >
      {/* Header + dropdown */}
      <div style={{ textAlign: "center", marginBottom: 22 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 3px", letterSpacing: -0.3 }}>
          Challenge Explorer
        </h1>
        <p style={{ fontSize: 11, color: "#999", margin: "0 0 14px", fontStyle: "italic" }}>
          Select a challenge to explore its connections
        </p>
        <select
          value={selectedType === "challenge" ? selectedId : ""}
          onChange={(e) => selectNode("challenge", e.target.value)}
          style={{
            fontFamily: "'Georgia', serif",
            fontSize: 13,
            padding: "8px 12px",
            borderRadius: 6,
            border: "1.5px solid #333",
            background: "#fff",
            cursor: "pointer",
            minWidth: 300,
            color: "#222",
          }}
        >
          <optgroup label="Root Challenges">
            {challenges
              .filter((c) => c.type === "root")
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}: {c.name}
                </option>
              ))}
          </optgroup>
          <optgroup label="Downstream Challenges">
            {challenges
              .filter((c) => c.type === "downstream")
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}: {c.name}
                </option>
              ))}
          </optgroup>
        </select>
      </div>

      {hasAmplifiers && (
        <>
          <RowSection
            title="Amplifiers"
            items={linkedAmplifiers}
            accent="#DC2626"
            emptyText="No amplifiers linked"
            onSelect={(id) => selectNode("amplifier", id)}
            clickable
          />
          <VDash color="#DC2626" />
        </>
      )}

      {/* ── MAIN HORIZONTAL ROW ── */}
      {showConditionRelations ? (
        <div style={{ display: "flex", alignItems: "stretch", gap: 0 }}>
          {centerCard}
          {conditionRoots.length > 0 && (
            <>
              <HDash color="#7C3AED" />
              <div style={{ width: 165, flexShrink: 0 }}>
                <ColSection
                  title="Related Root Challenges"
                  items={conditionRoots}
                  accent="#7C3AED"
                  onSelect={(id) => selectNode("challenge", id)}
                  emptyText="None"
                  clickable
                />
              </div>
            </>
          )}
          {conditionDownstream.length > 0 && (
            <>
              <HDash color="#D97706" />
              <div style={{ width: 165, flexShrink: 0 }}>
                <ColSection
                  title="Linked Downstream"
                  items={conditionDownstream}
                  accent="#D97706"
                  onSelect={(id) => selectNode("challenge", id)}
                  emptyText="None"
                  clickable
                />
              </div>
            </>
          )}
        </div>
      ) : showAmplifierRelations ? (
        <div style={{ display: "flex", alignItems: "stretch", gap: 0 }}>
          {centerCard}
          {hasAmplifierRoots && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginLeft: 12 }}>
              {amplifierRootGroups.map((group) => (
                <div key={group.root.id} style={{ display: "flex", alignItems: "stretch", gap: 8 }}>
                  <div
                    style={{
                      border: "1.5px solid #e8e8e8",
                      borderRadius: 8,
                      padding: 12,
                      background: "#fafafb",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      width: 200,
                      flexShrink: 0,
                    }}
                  >
                    <button
                      onClick={() => selectNode("challenge", group.root.id)}
                      style={{
                        textAlign: "left",
                        border: "1px solid #e5e5e5",
                        borderRadius: 6,
                        padding: "8px 10px",
                        background: "#fff",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#DC2626", letterSpacing: 0.3 }}>
                        {group.root.id}
                      </span>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "#222" }}>{group.root.name}</span>
                      <span style={{ fontSize: 11, color: "#555", lineHeight: 1.4 }}>{group.root.mechanism}</span>
                    </button>
                  </div>
                  {group.downstream.length > 0 && (
                    <>
                      <HDash color="#D97706" />
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                          minWidth: 200,
                        }}
                      >
                        {group.downstream.map((d) => (
                          <button
                            key={`${group.root.id}-${d.id}`}
                            onClick={() => selectNode("challenge", d.id)}
                            style={{
                              textAlign: "left",
                              border: "1px solid #e5e5e5",
                              borderRadius: 6,
                              padding: "8px 10px",
                              background: "#fff",
                              cursor: "pointer",
                              display: "flex",
                              flexDirection: "column",
                              gap: 4,
                            }}
                          >
                            <span style={{ fontSize: 10, fontWeight: 700, color: "#D97706", letterSpacing: 0.3 }}>
                              {d.id}
                            </span>
                            <span style={{ fontSize: 11.5, fontWeight: 600, color: "#222" }}>{d.name}</span>
                            <span style={{ fontSize: 11, color: "#555", lineHeight: 1.4 }}>{d.mechanism}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "stretch", gap: 0 }}>
          {/* Conditions (far left) */}
          <div style={{ width: 170, flexShrink: 0 }}>
            <ColSection
              title="Conditions Violated"
              items={linkedConditions}
              accent="#6B7280"
              onSelect={(id) => selectNode("condition", id)}
              emptyText="None"
              clickable
            />
          </div>

          {upstreamChallenges.length > 0 && (
            <>
              <HDash color="#6B7280" />
              <div style={{ width: 165, flexShrink: 0 }}>
                <ColSection
                  title="Upstream"
                  items={upstreamChallenges}
                  accent="#7C3AED"
                  onSelect={(id) => selectNode("challenge", id)}
                  emptyText="None (root)"
                  clickable
                />
              </div>
            </>
          )}

          <HDash color={upstreamChallenges.length > 0 ? "#7C3AED" : "#6B7280"} />

          {/* ── CENTER CARD ── */}
          {centerCard}

          {hasDownstream && (
            <>
              <HDash color="#D97706" />
              <div style={{ width: 165, flexShrink: 0 }}>
                <ColSection
                  title="Downstream"
                  items={downstreamChallenges}
                  accent="#D97706"
                  onSelect={(id) => selectNode("challenge", id)}
                  emptyText="None"
                  clickable
                />
              </div>
            </>
          )}
        </div>
      )}

      {hasMitigators && (
        <>
          <VDash color="#059669" />
          <RowSection
            title="Mitigators"
            items={linkedMitigators}
            accent="#059669"
            emptyText="No mitigators linked"
            onSelect={(id) => selectNode("mitigator", id)}
            clickable
          />
        </>
      )}

      {tooltip.show && tooltip.text && (
        <div
          style={{
            position: "fixed",
            top: tooltip.y,
            left: tooltip.x,
            background: "#111",
            color: "#fff",
            padding: "8px 10px",
            borderRadius: 6,
            fontSize: 10,
            maxWidth: 260,
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            pointerEvents: "none",
            zIndex: 9999,
          }}
        >
          {tooltip.text}
        </div>
      )}

      <div style={{ textAlign: "center", marginTop: 22, fontSize: 9.5, color: "#bbb", fontStyle: "italic" }}>
        Click any challenge chip to navigate
      </div>
    </div>
  );
}

export default App;