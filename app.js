const STORAGE_KEY = "rongo-election-portal-v1";

const initialState = {
  electionOpen: false,
  electionName: "RUSA General Elections 2026",
  electionDate: "Schedule to be confirmed · 8:00 AM – 5:00 PM",
  voters: [
    { id: "RU2021001", name: "Achieng' Atieno", faculty: "Education", year: "Year 3", email: "a.atieno@rongovarsity.ac.ke" },
    { id: "RU2021014", name: "Brian Otieno", faculty: "Business", year: "Year 2", email: "b.otieno@rongovarsity.ac.ke" },
    { id: "RU2022042", name: "Cynthia Wanjiku", faculty: "Health Sciences", year: "Year 3", email: "c.wanjiku@rongovarsity.ac.ke" },
    { id: "RU2022078", name: "David Kiptoo", faculty: "Agriculture", year: "Year 2", email: "d.kiptoo@rongovarsity.ac.ke" },
    { id: "RU2023012", name: "Esther Adhiambo", faculty: "Education", year: "Year 1", email: "e.adhiambo@rongovarsity.ac.ke" },
    { id: "RU2023057", name: "Felix Mwangi", faculty: "Business", year: "Year 1", email: "f.mwangi@rongovarsity.ac.ke" },
    { id: "RU2021103", name: "Grace Naliaka", faculty: "Health Sciences", year: "Year 3", email: "g.naliaka@rongovarsity.ac.ke" },
    { id: "RU2022119", name: "Hassan Juma", faculty: "Agriculture", year: "Year 2", email: "h.juma@rongovarsity.ac.ke" }
  ],
  candidates: [
    { id: "C001", name: "Angela Akinyi", faculty: "Education", year: "Year 3", position: "Chairperson", slogan: "A voice for every student" },
    { id: "C002", name: "Kevin Ouma", faculty: "Business", year: "Year 3", position: "Chairperson", slogan: "Together, we move forward" },
    { id: "C003", name: "Mercy Chebet", faculty: "Health Sciences", year: "Year 2", position: "Vice Chairperson", slogan: "Listening. Leading. Delivering." },
    { id: "C004", name: "Peter Odhiambo", faculty: "Agriculture", year: "Year 3", position: "Vice Chairperson", slogan: "Students first, always" },
    { id: "C005", name: "Faith Wambui", faculty: "Business", year: "Year 2", position: "Secretary General", slogan: "Clear communication, real change" },
    { id: "C006", name: "Samuel Kiplangat", faculty: "Education", year: "Year 3", position: "Secretary General", slogan: "A stronger association" }
  ],
  positions: ["Chairperson", "Vice Chairperson", "Secretary General"],
  stations: [
    { name: "Main Hall", area: "Main Campus · Ground floor", coordinator: "Election Commission Desk" },
    { name: "Education Block", area: "Education Faculty · Room E12", coordinator: "Faculty Election Desk" }
  ],
  resultsAnnounced: false,
  announcedAt: null,
  votedStudentIds: [],
  ballots: [],
  audit: [
    { message: "Candidate nominations approved", detail: "Election Commission · Main office", time: "Today, 9:15 AM", type: "♧" },
    { message: "Voter register verified", detail: "Election Commission · Main office", time: "Today, 8:40 AM", type: "♙" },
    { message: "Polling stations confirmed", detail: "Election Commission · Main office", time: "Yesterday, 3:20 PM", type: "⌖" }
  ]
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(initialState);
    const parsed = JSON.parse(saved);
    return { ...structuredClone(initialState), ...parsed };
  } catch (error) {
    console.error("Could not load election demo data:", error);
    toast("Saved demo data could not be loaded. Sample data has been restored.", true);
    return structuredClone(initialState);
  }
}

let state;
let activePage = "dashboard";
let ballotMode = "Online";
let verifiedVoter = null;
let verifiedStation = "";
let voterSearch = "";
let voterFilter = "all";
let candidateFilter = "all";

const content = document.getElementById("app-content");
const modalRoot = document.getElementById("modal-root");
const toastRoot = document.getElementById("toast-root");
state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save election demo data:", error);
    toast("Changes could not be saved in this browser.", true);
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase();
}

function toast(message, error = false) {
  const node = document.createElement("div");
  node.className = `toast${error ? " error" : ""}`;
  node.textContent = message;
  toastRoot.appendChild(node);
  window.setTimeout(() => node.remove(), 3200);
}

function addAudit(message, detail) {
  const now = new Date();
  const time = `Today, ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  state.audit.unshift({ message, detail, time, type: "✓" });
}

function voted(id) {
  return state.votedStudentIds.includes(id);
}

function totalTurnout() {
  return state.voters.length ? Math.round((state.votedStudentIds.length / state.voters.length) * 100) : 0;
}

function setupLocked() {
  return state.electionOpen || state.ballots.length > 0;
}

function pageHeading(eyebrow, title, subtitle, actions = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="subtitle">${subtitle}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ""}</div>`;
}

function renderDashboard() {
  const onlineCount = state.ballots.filter(ballot => ballot.mode === "Online").length;
  const stationCount = state.ballots.length - onlineCount;
  const actions = `<button class="button button-secondary" data-action="election-settings" ${setupLocked() ? "disabled title=\"Election settings are locked after voting starts\"" : ""}>⚙ Election settings</button><button class="button button-secondary" data-action="toggle-election">${state.electionOpen ? "Close voting" : "Open voting"}</button><button class="button button-primary" data-action="open-ballot">＋ Cast a vote</button>`;
  return `${pageHeading("ELECTION OVERVIEW", "Good morning, Election team", `Here’s what’s happening with ${escapeHtml(state.electionName)}.`, actions)}
    <section class="stat-grid" aria-label="Election statistics">
      <article class="stat-card"><div class="stat-top"><span>Registered voters</span><span class="stat-icon">♙</span></div><div class="stat-number">${state.voters.length.toLocaleString()}</div><div class="stat-foot"><span class="positive">Verified</span> student register</div></article>
      <article class="stat-card"><div class="stat-top"><span>Approved candidates</span><span class="stat-icon">♧</span></div><div class="stat-number">${state.candidates.length}</div><div class="stat-foot">Across ${state.positions.length} ballot positions</div></article>
      <article class="stat-card"><div class="stat-top"><span>Voter turnout</span><span class="stat-icon">↗</span></div><div class="stat-number">${totalTurnout()}%</div><div class="stat-foot">${state.votedStudentIds.length} of ${state.voters.length} students have voted</div></article>
      <article class="stat-card"><div class="stat-top"><span>Ballots cast</span><span class="stat-icon">▤</span></div><div class="stat-number">${state.ballots.length}</div><div class="stat-foot">${onlineCount} online <span>·</span> ${stationCount} in-person</div></article>
    </section>
    <section class="dashboard-grid">
      <article class="election-banner"><div class="banner-content"><div class="banner-eyebrow"><i></i>${state.electionOpen ? "VOTING IS OPEN" : state.ballots.length ? "VOTING IS CLOSED" : "SETUP IN PROGRESS"}</div><h2>${escapeHtml(state.electionName)}</h2><p>${state.electionOpen ? "The ballot is live. Eligible students can cast their vote online or at a polling station." : state.ballots.length ? "Voting has ended. The election team can review the final tally and announce results." : "Review the voter register, ballot and polling stations before opening voting."}</p><div class="banner-bottom"><span class="banner-date">${escapeHtml(state.electionDate)} <span>· Rongo University</span></span><button class="banner-link" data-page="ballot">View ballot <span>→</span></button></div></div></article>
      <article class="panel turnout-panel"><div class="panel-header"><div><h2>Voter turnout</h2><p>Participation across all voting channels</p></div><span class="status-pill ${state.electionOpen ? "" : state.ballots.length ? "status-closed" : "status-draft"}">${state.electionOpen ? "LIVE" : state.ballots.length ? "CLOSED" : "SETUP"}</span></div><div class="turnout-big"><strong>${totalTurnout()}%</strong><span>of registered students</span></div><div class="progress-track"><span style="width:${Math.min(totalTurnout(), 100)}%"></span></div><div class="turnout-caption"><span>${state.votedStudentIds.length} voted</span><span>${Math.max(state.voters.length - state.votedStudentIds.length, 0)} remaining</span></div><div class="turnout-detail"><span>Online ballots</span><strong>${onlineCount}</strong></div><div class="turnout-detail" style="margin-top:0;border-top:0;padding-top:8px"><span>Polling station ballots</span><strong>${stationCount}</strong></div></article>
    </section>
    <section class="lower-grid">
      <article class="panel chart-panel"><div class="panel-header"><div><h2>Voting activity</h2><p>Ballots recorded by channel</p></div><span class="status-pill">${state.ballots.length} BALLOTS</span></div><div class="chart-area">${renderActivityChart(onlineCount, stationCount)}</div><div class="chart-legend"><span class="legend-item"><i class="legend-dot"></i>Online</span><span class="legend-item"><i class="legend-dot alt"></i>Polling station</span></div></article>
      <article class="panel"><div class="section-heading"><h2>Recent activity</h2><button class="text-button" data-page="audit">View audit trail →</button></div>${renderActivityList(state.audit.slice(0, 4))}</article>
    </section>
    <div class="disclaimer"><strong>Demo portal:</strong> This browser-based prototype stores its sample election data on this device only. Use an authenticated server, secure ballot storage, and independent election procedures before any real election.</div>`;
}

function renderActivityChart(onlineCount, stationCount) {
  const total = Math.max(onlineCount + stationCount, 1);
  const series = [
    { label: "8–10 AM", online: Math.min(onlineCount, 1), station: Math.min(stationCount, 1) },
    { label: "10–12 PM", online: Math.max(onlineCount - 1, 0), station: Math.max(stationCount - 1, 0) },
    { label: "12–2 PM", online: 0, station: 0 },
    { label: "2–4 PM", online: 0, station: 0 },
    { label: "4–5 PM", online: 0, station: 0 }
  ];
  return series.map(item => {
    const maxHeight = Math.max(...series.map(entry => entry.online + entry.station), 1);
    const onlineHeight = item.online ? Math.max(8, item.online / maxHeight * 95) : 3;
    const stationHeight = item.station ? Math.max(8, item.station / maxHeight * 95) : 3;
    return `<div class="chart-column"><div class="chart-bar-wrap"><span class="chart-bar" style="height:${onlineHeight}%"></span><span class="chart-bar alt" style="height:${stationHeight}%"></span></div><span class="chart-label">${item.label}</span></div>`;
  }).join("");
}

function renderActivityList(items) {
  if (!items.length) return `<div class="empty-state">No activity recorded yet.</div>`;
  return `<div class="activity-list">${items.map(item => `<div class="activity-item"><span class="activity-marker">${escapeHtml(item.type || "✓")}</span><div class="activity-copy"><strong>${escapeHtml(item.message)}</strong><small>${escapeHtml(item.detail)} · ${escapeHtml(item.time)}</small></div></div>`).join("")}</div>`;
}

function renderVoters() {
  const actions = `<div class="filter-row"><label class="search-box"><span>⌕</span><input id="voter-search" value="${escapeHtml(voterSearch)}" placeholder="Search name or student ID" aria-label="Search voters"></label><select class="filter-select" id="voter-filter" aria-label="Filter voter status"><option value="all" ${voterFilter === "all" ? "selected" : ""}>All statuses</option><option value="voted" ${voterFilter === "voted" ? "selected" : ""}>Voted</option><option value="not-voted" ${voterFilter === "not-voted" ? "selected" : ""}>Not voted</option></select><button class="button button-primary" data-action="add-voter" ${setupLocked() ? "disabled title=\"Register voters before polls open\"" : ""}>＋ Add student</button></div>`;
  const rows = state.voters.filter(voter => {
    const search = voterSearch.toLowerCase();
    const matchesText = !search || voter.name.toLowerCase().includes(search) || voter.id.toLowerCase().includes(search) || voter.faculty.toLowerCase().includes(search);
    const matchesStatus = voterFilter === "all" || (voterFilter === "voted" ? voted(voter.id) : !voted(voter.id));
    return matchesText && matchesStatus;
  });
  return `${pageHeading("ELECTION OFFICE", "Voter register", "Manage eligible Rongo University students and track voting status.", actions)}
    <section class="panel"><div class="section-heading"><h2>Student register <span style="color:#9aa39e;font-size:9px;font-weight:400">(${rows.length} shown)</span></h2><button class="text-button" data-action="export-voters">↓ Export CSV</button></div><div class="table-wrap"><table><thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>FACULTY</th><th>YEAR</th><th>VOTING STATUS</th><th>ACTION</th></tr></thead><tbody>${rows.length ? rows.map(voter => `<tr><td><div class="person-cell"><span class="avatar">${initials(voter.name)}</span><span><strong>${escapeHtml(voter.name)}</strong><small>${escapeHtml(voter.email)}</small></span></div></td><td>${escapeHtml(voter.id)}</td><td>${escapeHtml(voter.faculty)}</td><td>${escapeHtml(voter.year)}</td><td><span class="status-pill ${voted(voter.id) ? "status-voted" : "status-pending"}">${voted(voter.id) ? "VOTED" : "NOT VOTED"}</span></td><td><div class="table-actions"><button class="icon-action" data-action="voter-details" data-id="${escapeHtml(voter.id)}" aria-label="View voter details">View</button></div></td></tr>`).join("") : `<tr><td colspan="6"><div class="empty-state"><strong>No students found</strong>Try another search or add a student to the register.</div></td></tr>`}</tbody></table></div><div class="table-meta">Showing ${rows.length} of ${state.voters.length} registered students · Voter identity is kept separate from ballot choices.</div></section>
    <div class="disclaimer"><strong>Eligibility note:</strong> Confirm student identity and enrollment with the official university registry before approving a real voter register.</div>`;
}

function renderCandidates() {
  const actions = `<select class="filter-select" id="candidate-filter" aria-label="Filter candidates by position"><option value="all" ${candidateFilter === "all" ? "selected" : ""}>All positions</option>${state.positions.map(position => `<option value="${escapeHtml(position)}" ${candidateFilter === position ? "selected" : ""}>${escapeHtml(position)}</option>`).join("")}</select><button class="button button-primary" data-action="add-candidate" ${setupLocked() ? "disabled title=\"Manage candidates before polls open\"" : ""}>＋ Add candidate</button>`;
  const candidates = state.candidates.filter(candidate => candidateFilter === "all" || candidate.position === candidateFilter);
  return `${pageHeading("ELECTION OFFICE", "Candidates", "Review approved nominees and the positions on this year's ballot.", actions)}
    <div class="panel" style="margin-bottom:15px"><div class="section-heading"><h2>Ballot positions</h2><div class="heading-actions"><span class="status-pill">${state.positions.length} POSITIONS</span><button class="button button-secondary button-small" data-action="add-position" ${setupLocked() ? "disabled title=\"Manage positions before polls open\"" : ""}>＋ Add position</button></div></div><div class="table-wrap"><table><thead><tr><th>POSITION</th><th>CANDIDATES</th><th>BALLOT STATUS</th></tr></thead><tbody>${state.positions.map(position => `<tr><td><strong style="color:#42544a;font-weight:600">${escapeHtml(position)}</strong></td><td>${state.candidates.filter(candidate => candidate.position === position).length}</td><td><span class="status-pill">ON BALLOT</span></td></tr>`).join("")}</tbody></table></div></div>
    <div class="section-heading" style="padding-left:0;padding-right:0;border:0"><h2>Approved candidates <span style="color:#9aa39e;font-size:9px;font-weight:400">(${candidates.length})</span></h2></div>
    <section class="candidate-grid">${candidates.length ? candidates.map(candidate => `<article class="candidate-card"><div class="candidate-top"><span class="avatar">${initials(candidate.name)}</span><span class="status-pill">APPROVED</span></div><div class="candidate-info"><h3>${escapeHtml(candidate.name)}</h3><p>${escapeHtml(candidate.faculty)} · ${escapeHtml(candidate.year)}</p></div><div class="candidate-position">Running for <strong>${escapeHtml(candidate.position)}</strong></div><div class="candidate-footer"><span>“${escapeHtml(candidate.slogan || "Ready to serve students")}”</span><span>${escapeHtml(candidate.id)}</span></div></article>`).join("") : `<article class="panel empty-state"><strong>No candidates for this position</strong>Add a candidate to begin building the ballot.</article>`}</section>
    <div class="disclaimer"><strong>Nomination process:</strong> Verify each nominee’s eligibility and required supporting documents through the commission before approving candidates for a live election.</div>`;
}

function renderBallot() {
  const title = ballotMode === "Online" ? "Online voting" : "Polling station voting";
  let ballotContent = "";
  if (!state.electionOpen) {
    ballotContent = `<div class="empty-state"><strong>Voting is currently closed</strong>The election administrator must open the election before ballots can be cast.</div>`;
  } else if (!verifiedVoter) {
    ballotContent = `<div class="ballot-step"><h3>Verify your student eligibility</h3><p>Enter your registered student ID to access the ballot. Each eligible student may vote once.</p><form id="voter-verification"><div class="form-field"><label for="student-id">Student ID</label><input class="form-control" id="student-id" name="studentId" placeholder="e.g. RU2021001" autocomplete="off" required></div>${ballotMode === "Polling station" ? `<div class="form-field"><label for="station-name">Polling station</label><select class="form-control" id="station-name" name="station" required>${state.stations.map(station => `<option value="${escapeHtml(station.name)}" ${verifiedStation === station.name ? "selected" : ""}>${escapeHtml(station.name)}</option>`).join("")}</select></div>` : ""}<button class="button button-primary" type="submit">Verify &amp; continue →</button></form></div>`;
  } else {
    ballotContent = `<div class="ballot-step"><h3>Welcome, ${escapeHtml(verifiedVoter.name.split(" ")[0])}</h3><p>Make one selection for each position. Your ballot selections are recorded without your student identity.</p><form id="cast-ballot">${state.positions.map(position => {
      const candidates = state.candidates.filter(candidate => candidate.position === position);
      return `<fieldset class="ballot-position" style="border-left:0;border-right:0;border-top:0;border-bottom:1px solid #eef1ef;padding-left:0;padding-right:0"><legend class="ballot-position-title" style="width:100%"><h3>${escapeHtml(position)}</h3><span>Select one</span></legend>${candidates.length ? candidates.map(candidate => `<label class="candidate-choice"><input type="radio" name="${escapeHtml(position)}" value="${escapeHtml(candidate.id)}" required><span class="avatar">${initials(candidate.name)}</span><span><strong>${escapeHtml(candidate.name)}</strong><small>${escapeHtml(candidate.faculty)}</small></span></label>`).join("") : `<p class="subtitle">No approved candidates for this position.</p>`}</fieldset>`;
    }).join("")}<div class="privacy-note"><strong>Ballot privacy:</strong> The voter ID is used only to prevent duplicate voting. It is not stored alongside your candidate selections.</div><button class="button button-primary" type="submit">Review &amp; submit ballot</button><button class="button button-secondary" type="button" data-action="cancel-ballot">Cancel</button></form></div>`;
  }
  return `${pageHeading("VOTING", "Voting & ballot", "A single, consistent ballot for online and in-person voting channels.", `<span class="status-pill ${state.electionOpen ? "" : "status-closed"}">${state.electionOpen ? "ELECTION OPEN" : "ELECTION CLOSED"}</span>`)}
    <section class="ballot-layout"><article class="panel"><div class="panel-header"><div><h2>${title}</h2><p>${ballotMode === "Online" ? "Cast a ballot from any device with your student ID." : "Assist a verified student at an approved polling station."}</p></div><span class="status-pill">${state.positions.length} POSITIONS</span></div><div class="ballot-panel"><div class="ballot-tabs"><button class="ballot-tab ${ballotMode === "Online" ? "active" : ""}" data-mode="Online">Online ballot</button><button class="ballot-tab ${ballotMode === "Polling station" ? "active" : ""}" data-mode="Polling station">Polling station</button></div>${ballotContent}</div></article>
    <aside class="panel ballot-aside"><h2>How voting works</h2><p>Students may vote through either channel. A student can only submit one ballot.</p><div class="checklist"><div class="check-item"><span>1</span><div><strong>Verify eligibility</strong><br>Confirm a valid student ID in the register.</div></div><div class="check-item"><span>2</span><div><strong>Choose representatives</strong><br>Select one candidate for each position.</div></div><div class="check-item"><span>3</span><div><strong>Submit your ballot</strong><br>Your selections are counted anonymously.</div></div><div class="check-item"><span>✓</span><div><strong>Prevent duplicate votes</strong><br>Voter status is marked separately from choices.</div></div></div><div class="info-box">Polling station mode is intended for use by authorized election staff with the voter present. The same eligibility checks apply.</div></aside></section>
    <div class="disclaimer"><strong>Prototype limitation:</strong> This ballot runs entirely in your browser and is not suitable for a real election. Production elections require server-side identity controls, tamper-resistant ballot handling, independent audits, and a tested recovery plan.</div>`;
}

function getTally(position) {
  const candidates = state.candidates.filter(candidate => candidate.position === position);
  const votes = candidates.map(candidate => ({
    candidate,
    count: state.ballots.reduce((sum, ballot) => sum + (ballot.choices[position] === candidate.id ? 1 : 0), 0)
  }));
  const total = votes.reduce((sum, row) => sum + row.count, 0);
  return { votes, total };
}

function renderResults() {
  const hasResults = state.ballots.length > 0;
  const announceButton = state.resultsAnnounced
    ? `<span class="status-pill">RESULTS ANNOUNCED</span>`
    : `<button class="button button-primary" data-action="announce-winner">Announce results</button>`;
  return `${pageHeading("ELECTION OFFICE", "Live results", "Transparent vote counts by position, updated as ballots are submitted.", `<button class="button button-secondary" data-action="export-results">↓ Export results</button>${announceButton}`)}
    <section class="results-summary"><div><h2>${state.electionOpen ? "Preliminary count" : state.resultsAnnounced ? "Official results" : "Final count"}</h2><p>${state.electionOpen ? "Results are provisional while voting remains open." : state.resultsAnnounced ? `Results announced ${escapeHtml(state.announcedAt || "")}.` : "Voting is closed. Review the tally before announcing official results."} Ballots are anonymous.</p></div><div class="results-total"><strong>${state.ballots.length}</strong><span>total ballots cast · ${totalTurnout()}% turnout</span></div></section>
    <section class="results-grid">${state.positions.map(position => {
      const { votes, total } = getTally(position);
      const max = votes.length ? Math.max(...votes.map(row => row.count)) : 0;
      const tied = votes.filter(row => row.count === max && max > 0).length > 1;
      return `<article class="result-card"><h3>${escapeHtml(position)}</h3><p>${total} vote${total === 1 ? "" : "s"} counted</p>${hasResults && votes.length ? votes.sort((a, b) => b.count - a.count).map(row => {
        const percent = total ? Math.round(row.count / total * 100) : 0;
        const isLeader = row.count === max && max > 0 && !tied;
        const winnerLabel = state.resultsAnnounced && isLeader ? "WINNER" : !state.electionOpen && isLeader ? "LEADING" : "";
        return `<div class="result-candidate"><div class="result-name"><strong>${escapeHtml(row.candidate.name)}${winnerLabel ? ` <span class="winner-label">· ${winnerLabel}</span>` : ""}</strong><span>${row.count} · ${percent}%</span></div><div class="result-track"><span style="width:${percent}%"></span></div></div>`;
      }).join("") : `<div class="result-empty">No ballots have been cast yet.</div>`}<div class="result-note">${state.resultsAnnounced ? tied ? "Tie — follow election rules to resolve." : "Official result announced" : state.electionOpen ? "Live provisional tally" : tied ? "Tie — follow election rules to resolve." : "Final tally pending official announcement."}</div></article>`;
    }).join("")}</section>
    <div class="disclaimer"><strong>Count integrity:</strong> Live tallies are provisional. Final results should only be announced after polls close and the election commission completes its prescribed verification and dispute process.</div>`;
}

function renderStations() {
  const locations = state.stations;
  return `${pageHeading("ELECTION OFFICE", "Polling stations", "Coordinate in-person voting locations and track assisted ballots.", `<button class="button button-primary" data-action="add-station" ${setupLocked() ? "disabled title=\"Configure stations before polls open\"" : ""}>＋ Add station</button>`)}
    <div class="station-grid">${locations.length ? locations.map((station, index) => {
      const stationVotes = state.ballots.filter(ballot => ballot.mode === "Polling station" && ballot.station === station.name).length;
      return `<article class="station-card"><div class="station-card-head"><div><h3>${escapeHtml(station.name)}</h3><p>${escapeHtml(station.area)}</p></div><span class="status-pill ${state.electionOpen ? "" : "status-closed"}">${state.electionOpen ? "OPEN" : "CLOSED"}</span></div><div class="station-meta"><div><span>Station coordinator</span><strong>${escapeHtml(station.coordinator)}</strong></div><div><span>Station code</span><strong>RU-${index + 1}H-2026</strong></div></div><div class="station-progress"><span>In-person ballots</span><div class="progress-track"><span style="width:${state.ballots.length ? Math.min(stationVotes / state.ballots.length * 100, 100) : 0}%"></span></div><strong>${stationVotes}</strong></div><button class="button button-secondary button-small" style="margin-top:14px" data-action="station-vote" data-station="${escapeHtml(station.name)}">Record in-person vote →</button></article>`;
    }).join("") : `<article class="panel empty-state"><strong>No polling stations configured</strong>Add a station before recording in-person ballots.</article>`}</div>
    <div class="panel" style="margin-top:15px"><div class="section-heading"><h2>Station checklist</h2><span class="status-pill ${state.electionOpen ? "" : "status-closed"}">${state.electionOpen ? "ELECTION DAY" : "AFTER POLLS"}</span></div><div class="checklist" style="padding:5px 17px 15px"><div class="check-item"><span>✓</span><div>Verify student ID against the approved register before issuing a ballot.</div></div><div class="check-item"><span>✓</span><div>Check voter status to confirm they have not already voted through either channel.</div></div><div class="check-item"><span>✓</span><div>Keep the ballot private; do not record a voter's identity alongside their choices.</div></div></div></div>
    <div class="disclaimer"><strong>Station operations:</strong> Staff access, station assignments, and audit records require authenticated server-side controls in a production deployment.</div>`;
}

function renderAudit() {
  return `${pageHeading("ELECTION OFFICE", "Audit trail", "A chronological record of election administration and voting activity.", `<button class="button button-secondary" data-action="export-audit">↓ Export log</button>`)}
    <section class="panel"><div class="section-heading"><h2>Election activity</h2><span class="status-pill">${state.audit.length} EVENTS</span></div>${state.audit.length ? `<div class="activity-list">${state.audit.map(item => `<div class="activity-item"><span class="activity-marker">${escapeHtml(item.type || "✓")}</span><div class="activity-copy"><strong>${escapeHtml(item.message)}</strong><small>${escapeHtml(item.detail)} · ${escapeHtml(item.time)}</small></div></div>`).join("")}</div>` : `<div class="empty-state">No activity has been recorded.</div>`}<div class="table-meta">Demo activity log stored in this browser. A production audit log must be immutable and server-side.</div></section>
    <div class="disclaimer"><strong>Audit readiness:</strong> This log is for demonstration only. Real election records must be access-controlled, independently reviewable, and protected against modification.</div>`;
}

const pageRenderers = {
  dashboard: renderDashboard,
  voters: renderVoters,
  candidates: renderCandidates,
  ballot: renderBallot,
  results: renderResults,
  stations: renderStations,
  audit: renderAudit
};

const pageNames = {
  dashboard: "Overview",
  voters: "Voter register",
  candidates: "Candidates",
  ballot: "Voting & ballot",
  results: "Live results",
  stations: "Polling stations",
  audit: "Audit trail"
};

function render() {
  content.innerHTML = (pageRenderers[activePage] || renderDashboard)();
  document.getElementById("breadcrumb-current").textContent = pageNames[activePage] || "Overview";
  document.getElementById("nav-voter-count").textContent = state.voters.length;
  document.querySelectorAll(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.page === activePage));
}

function goTo(page) {
  if (!pageRenderers[page]) return;
  activePage = page;
  document.getElementById("sidebar").classList.remove("open");
  render();
}

function openModal(title, subtitle, fields, submitLabel, onSubmit) {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="close-modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><h2 id="modal-title">${title}</h2><p>${subtitle}</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Close dialog">×</button></div><form id="modal-form">${fields}<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">${submitLabel}</button></div></form></section></div>`;
  modalRoot.querySelector(".modal").addEventListener("click", event => event.stopPropagation());
  modalRoot.querySelector("[data-action='close-modal']").addEventListener("click", closeModal);
  modalRoot.querySelectorAll("button[data-action='close-modal']").forEach(button => button.addEventListener("click", closeModal));
  modalRoot.querySelector("#modal-form").addEventListener("submit", event => {
    event.preventDefault();
    onSubmit(new FormData(event.currentTarget));
  });
  const firstInput = modalRoot.querySelector("input, select");
  if (firstInput) firstInput.focus();
}

function closeModal() {
  modalRoot.innerHTML = "";
}

function showVoterModal() {
  if (setupLocked()) return toast("Voter registration is locked after voting starts.", true);
  openModal("Add student to register", "Register an eligible student voter.", `
    <div class="form-field"><label for="voter-name">Full name</label><input class="form-control" id="voter-name" name="name" required></div>
    <div class="form-row"><div class="form-field"><label for="voter-id">Student ID</label><input class="form-control" id="voter-id" name="id" placeholder="RU2024..." required></div><div class="form-field"><label for="voter-year">Year of study</label><select class="form-control" id="voter-year" name="year"><option>Year 1</option><option>Year 2</option><option>Year 3</option><option>Year 4</option></select></div></div>
    <div class="form-field"><label for="voter-faculty">Faculty</label><select class="form-control" id="voter-faculty" name="faculty" required><option value="">Select faculty</option><option>Education</option><option>Business</option><option>Health Sciences</option><option>Agriculture</option><option>Arts and Social Sciences</option></select></div>
    <div class="form-field"><label for="voter-email">University email</label><input class="form-control" id="voter-email" name="email" type="email" required></div>`, "Add voter", form => {
    const voter = Object.fromEntries(form.entries());
    voter.id = voter.id.trim().toUpperCase();
    if (state.voters.some(item => item.id.toLowerCase() === voter.id.toLowerCase())) return toast("That student ID is already registered.", true);
    state.voters.push(voter);
    addAudit("Student added to voter register", `${voter.id} · ${voter.name}`);
    saveState();
    closeModal();
    render();
    toast("Student added to the voter register.");
  });
}

function showCandidateModal() {
  if (setupLocked()) return toast("Candidate nominations are locked after voting starts.", true);
  if (!state.positions.length) return toast("Add a ballot position before adding candidates.", true);
  openModal("Add candidate", "Add a nominee to an existing ballot position.", `
    <div class="form-field"><label for="candidate-name">Full name</label><input class="form-control" id="candidate-name" name="name" required></div>
    <div class="form-row"><div class="form-field"><label for="candidate-faculty">Faculty</label><select class="form-control" id="candidate-faculty" name="faculty" required><option>Education</option><option>Business</option><option>Health Sciences</option><option>Agriculture</option><option>Arts and Social Sciences</option></select></div><div class="form-field"><label for="candidate-year">Year of study</label><select class="form-control" id="candidate-year" name="year"><option>Year 1</option><option>Year 2</option><option>Year 3</option><option>Year 4</option></select></div></div>
    <div class="form-field"><label for="candidate-position">Ballot position</label><select class="form-control" id="candidate-position" name="position">${state.positions.map(position => `<option>${escapeHtml(position)}</option>`).join("")}</select></div>
    <div class="form-field"><label for="candidate-slogan">Campaign statement <span style="color:#a1aaa5;font-weight:400">(optional)</span></label><input class="form-control" id="candidate-slogan" name="slogan" maxlength="70"></div>`, "Add candidate", form => {
    const candidate = Object.fromEntries(form.entries());
    candidate.id = `C${String(Date.now()).slice(-6)}`;
    state.candidates.push(candidate);
    addAudit("Candidate added to ballot", `${candidate.name} · ${candidate.position}`);
    saveState();
    closeModal();
    render();
    toast("Candidate added to the ballot.");
  });
}

function showPositionModal() {
  if (setupLocked()) return toast("Ballot positions are locked after voting starts.", true);
  openModal("Add ballot position", "Add a position to the student association ballot.", `
    <div class="form-field"><label for="position-name">Position name</label><input class="form-control" id="position-name" name="position" placeholder="e.g. Treasurer" required></div>`, "Add position", form => {
    const position = String(form.get("position") || "").trim();
    if (!position) return toast("Enter a position name.", true);
    if (state.positions.some(item => item.toLowerCase() === position.toLowerCase())) return toast("That ballot position already exists.", true);
    state.positions.push(position);
    addAudit("Ballot position added", position);
    saveState();
    closeModal();
    render();
    toast("Ballot position added.");
  });
}

function showStationModal() {
  if (setupLocked()) return toast("Polling stations are locked after voting starts.", true);
  openModal("Add polling station", "Configure an approved in-person voting location.", `
    <div class="form-field"><label for="station-name-input">Station name</label><input class="form-control" id="station-name-input" name="name" required></div>
    <div class="form-field"><label for="station-area-input">Location</label><input class="form-control" id="station-area-input" name="area" placeholder="Campus and room" required></div>
    <div class="form-field"><label for="station-coordinator">Coordinator</label><input class="form-control" id="station-coordinator" name="coordinator" required></div>`, "Add station", form => {
    const station = Object.fromEntries(form.entries());
    if (state.stations.some(item => item.name.toLowerCase() === station.name.trim().toLowerCase())) return toast("A station with that name already exists.", true);
    station.name = station.name.trim();
    station.area = station.area.trim();
    station.coordinator = station.coordinator.trim();
    state.stations.push(station);
    addAudit("Polling station configured", `${station.name} · ${station.area}`);
    saveState();
    closeModal();
    render();
    toast("Polling station added.");
  });
}

function showElectionSettings() {
  if (setupLocked()) return toast("Election settings are locked after voting starts.", true);
  openModal("Election settings", "Update the election name and scheduled date.", `
    <div class="form-field"><label for="election-name">Election name</label><input class="form-control" id="election-name" name="name" value="${escapeHtml(state.electionName)}" required></div>
    <div class="form-field"><label for="election-date">Schedule</label><input class="form-control" id="election-date" name="date" value="${escapeHtml(state.electionDate)}" required><span class="hint">Enter the election date and voting hours.</span></div>`, "Save settings", form => {
    state.electionName = String(form.get("name") || "").trim();
    state.electionDate = String(form.get("date") || "").trim();
    addAudit("Election settings updated", state.electionName);
    saveState();
    closeModal();
    render();
    toast("Election settings saved.");
  });
}

function verifyStudent(form) {
  const studentId = String(form.get("studentId") || "").trim().toUpperCase();
  const student = state.voters.find(voter => voter.id.toUpperCase() === studentId);
  if (!student) return toast("Student ID not found in the eligible voter register.", true);
  if (voted(student.id)) return toast("This student has already voted.", true);
  if (ballotMode === "Polling station") {
    verifiedStation = String(form.get("station") || "");
    if (!state.stations.some(station => station.name === verifiedStation)) return toast("Choose a configured polling station.", true);
  } else {
    verifiedStation = "";
  }
  verifiedVoter = student;
  render();
  toast("Student verified. Please complete the ballot.");
}

function submitBallot(form) {
  if (!verifiedVoter || !state.electionOpen) return toast("Ballot cannot be submitted right now.", true);
  if (voted(verifiedVoter.id)) {
    verifiedVoter = null;
    render();
    return toast("This student has already voted.", true);
  }
  const values = Object.fromEntries(form.entries());
  if (!state.positions.length || state.positions.some(position => !state.candidates.some(candidate => candidate.position === position))) {
    return toast("The ballot is incomplete. Contact the election administrator.", true);
  }
  const missingPosition = state.positions.find(position => !values[position]);
  if (missingPosition) return toast(`Select a candidate for ${missingPosition}.`, true);
  const confirmed = window.confirm("Submit this ballot? Your choices cannot be changed after submission.");
  if (!confirmed) return;
  const voterId = verifiedVoter.id;
  state.ballots.push({
    choices: Object.fromEntries(state.positions.map(position => [position, values[position]])),
    mode: ballotMode,
    ...(ballotMode === "Polling station" ? { station: verifiedStation } : {}),
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  state.votedStudentIds.push(voterId);
  addAudit(ballotMode === "Online" ? "Online ballot submitted" : "Polling station ballot recorded", "Student identity stored separately from ballot choices");
  saveState();
  verifiedVoter = null;
  render();
  toast("Your ballot has been recorded. Thank you for participating.");
}

function exportCsv(filename, rows) {
  const csv = rows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportVoters() {
  exportCsv("rongo-voter-register.csv", [
    ["Student ID", "Name", "Email", "Faculty", "Year", "Voting status"],
    ...state.voters.map(voter => [voter.id, voter.name, voter.email, voter.faculty, voter.year, voted(voter.id) ? "Voted" : "Not voted"])
  ]);
}

function exportResults() {
  exportCsv("rongo-election-results.csv", [
    ["Position", "Candidate", "Votes", "Percentage"],
    ...state.positions.flatMap(position => {
      const { votes, total } = getTally(position);
      return votes.map(row => [position, row.candidate.name, row.count, `${total ? Math.round(row.count / total * 100) : 0}%`]);
    })
  ]);
}

function exportAudit() {
  exportCsv("rongo-election-audit.csv", [
    ["Event", "Detail", "Time"],
    ...state.audit.map(item => [item.message, item.detail, item.time])
  ]);
}

function announceResults() {
  if (state.resultsAnnounced) return toast("Official results have already been announced.", true);
  if (state.electionOpen) return toast("Close voting before announcing official results.", true);
  if (!state.ballots.length) return toast("There are no ballots to announce.", true);
  const winners = state.positions.map(position => {
    const { votes } = getTally(position);
    const max = votes.length ? Math.max(...votes.map(row => row.count)) : 0;
    const leaders = votes.filter(row => row.count === max && max > 0);
    return `${position}: ${leaders.length === 1 ? leaders[0].candidate.name : "Tie"}`;
  });
  const confirmed = window.confirm(`Announce these results?\n\n${winners.join("\n")}\n\nMake sure the commission has completed its official verification.`);
  if (!confirmed) return;
  state.resultsAnnounced = true;
  state.announcedAt = new Date().toLocaleString();
  state.audit.unshift({ message: "Official election results announced", detail: winners.join(" · "), time: state.announcedAt, type: "✓" });
  saveState();
  render();
  toast("Election results announcement recorded.");
}

function toggleElection() {
  if (!state.electionOpen) {
    if (!state.voters.length) return toast("Add eligible students before opening voting.", true);
    if (!state.positions.length) return toast("Add ballot positions before opening voting.", true);
    if (state.positions.some(position => !state.candidates.some(candidate => candidate.position === position))) {
      return toast("Every ballot position needs at least one candidate before opening voting.", true);
    }
    if (!state.stations.length) return toast("Configure at least one polling station before opening voting.", true);
  }
  const nextStatus = state.electionOpen ? "close" : "open";
  const message = state.electionOpen
    ? "Close voting now? Students will no longer be able to submit a ballot."
    : "Open voting now? Eligible students will be able to cast their ballot.";
  if (!window.confirm(message)) return;
  state.electionOpen = !state.electionOpen;
  if (state.electionOpen) {
    state.resultsAnnounced = false;
    state.announcedAt = null;
  }
  addAudit(`Election ${nextStatus === "close" ? "closed" : "opened"} for voting`, "Election Commission · Main office");
  saveState();
  render();
  toast(`Voting ${state.electionOpen ? "opened" : "closed"}.`);
}

document.addEventListener("click", event => {
  const pageLink = event.target.closest("[data-page]");
  if (pageLink) {
    event.preventDefault();
    goTo(pageLink.dataset.page);
    return;
  }
  const modeButton = event.target.closest("[data-mode]");
  if (modeButton) {
    ballotMode = modeButton.dataset.mode;
    verifiedVoter = null;
    if (ballotMode === "Online") verifiedStation = "";
    render();
    return;
  }
  const action = event.target.closest("[data-action]");
  if (!action) return;
  switch (action.dataset.action) {
    case "add-voter": showVoterModal(); break;
    case "add-candidate": showCandidateModal(); break;
    case "add-position": showPositionModal(); break;
    case "election-settings": showElectionSettings(); break;
    case "open-ballot": ballotMode = "Online"; verifiedVoter = null; verifiedStation = ""; goTo("ballot"); break;
    case "station-vote": ballotMode = "Polling station"; verifiedVoter = null; verifiedStation = action.dataset.station || ""; goTo("ballot"); break;
    case "cancel-ballot": verifiedVoter = null; render(); break;
    case "export-voters": exportVoters(); break;
    case "export-results": exportResults(); break;
    case "export-audit": exportAudit(); break;
    case "announce-winner": announceResults(); break;
    case "toggle-election": toggleElection(); break;
    case "close-modal": closeModal(); break;
    case "add-station": showStationModal(); break;
    case "voter-details": {
      const voter = state.voters.find(item => item.id === action.dataset.id);
      if (voter) toast(`${voter.name} · ${voter.id} · ${voted(voter.id) ? "Voted" : "Not voted"}`);
      break;
    }
  }
});

document.addEventListener("submit", event => {
  if (event.target.id === "voter-verification") {
    event.preventDefault();
    verifyStudent(new FormData(event.target));
  }
  if (event.target.id === "cast-ballot") {
    event.preventDefault();
    submitBallot(new FormData(event.target));
  }
});

document.addEventListener("input", event => {
  if (event.target.id === "voter-search") {
    voterSearch = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const input = document.getElementById("voter-search");
    input.focus();
    input.setSelectionRange(cursor, cursor);
  }
});

document.addEventListener("change", event => {
  if (event.target.id === "voter-filter") {
    voterFilter = event.target.value;
    render();
  }
  if (event.target.id === "candidate-filter") {
    candidateFilter = event.target.value;
    render();
  }
});

document.getElementById("mobile-menu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

render();
