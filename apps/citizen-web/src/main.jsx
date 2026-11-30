import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API_BASE = import.meta.env.VITE_API_URL || "";
const regions = [
  "Adamawa", "Centre", "East", "Far North", "Littoral", "North",
  "North-West", "South", "South-West", "West"
];

async function api(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const payload = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(payload?.error?.message || `Request failed (${response.status}).`);
  return payload;
}

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem("papertrail-session")); } catch { return null; }
  });
  const [services, setServices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [availableOffices, setAvailableOffices] = useState([]);
  const [staffQueue, setStaffQueue] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [activeService, setActiveService] = useState(null);
  const [activeRequest, setActiveRequest] = useState(null);

  const token = session?.token;
  const user = session?.user;

  async function loadPortal() {
    setError("");
    try {
      const catalog = await api("/v1/services");
      setServices(catalog);
      if (user?.role === "citizen") {
        const result = await api("/v1/requests", { token });
        setRequests(result.requests);
      } else if (user?.role === "agent" || user?.role === "admin") {
        const [result, officeResult] = await Promise.all([
          api("/v1/agent/requests", { token }),
          api("/v1/offices")
        ]);
        setStaffQueue(result.requests);
        setAvailableOffices(officeResult.offices);
      } else if (user?.role === "office") {
        const result = await api("/v1/office/requests", { token });
        setStaffQueue(result.requests);
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    if (token) loadPortal();
    else api("/v1/services").then(setServices).catch((requestError) => setError(requestError.message));
  }, [token, user?.role]);

  useEffect(() => {
    if (!token) return undefined;
    const timer = window.setInterval(loadPortal, 30000);
    return () => window.clearInterval(timer);
  }, [token, user?.role]);

  function signOut() {
    localStorage.removeItem("papertrail-session");
    setSession(null);
    setRequests([]);
    setStaffQueue([]);
    setActiveService(null);
    setActiveRequest(null);
  }

  async function authenticate(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    if (authMode === "register") {
      payload.passwordAcknowledged = form.get("passwordAcknowledged") === "on";
    }
    try {
      const result = await api(`/v1/auth/${authMode === "register" ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      localStorage.setItem("papertrail-session", JSON.stringify(result));
      setSession(result);
      setNotice(authMode === "register" ? "Account created. Your profile will prefill future applications." : "Welcome back.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function startRequest(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      const result = await api("/v1/requests", {
        token,
        method: "POST",
        body: JSON.stringify({
          serviceCode: activeService.code,
          location: form.get("location")?.trim() || undefined,
          details: {
            purpose: form.get("purpose"),
            description: form.get("description")
          }
        })
      });
      setActiveRequest({ ...result.request, service: activeService });
      setActiveService(null);
      setNotice("Draft created. Add the required documents before submitting.");
      await loadPortal();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function uploadDocument(requestId, documentType, file) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      await api(`/v1/requests/${requestId}/documents?type=${encodeURIComponent(documentType)}`, {
        token,
        method: "POST",
        body
      });
      const detail = await api(`/v1/requests/${requestId}`, { token });
      setActiveRequest((current) => ({ ...current, ...detail.request }));
      setNotice(`${file.name} uploaded.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest(request) {
    setBusy(true);
    setError("");
    try {
      await api(`/v1/requests/${request.id}/submit`, { token, method: "POST" });
      setActiveRequest(null);
      setNotice("Application submitted. You can follow updates from My applications.");
      await loadPortal();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function resumeDraft(request) {
    setError("");
    try {
      const result = await api(`/v1/requests/${request.id}`, { token });
      setActiveRequest({
        ...result.request,
        service: services.find((service) => service.code === request.service_code)
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function selectService(service) {
    setActiveService(service);
  }

  async function staffAction(path, method = "POST", body = {}) {
    setBusy(true);
    setError("");
    try {
      await api(path, { token, method, body: JSON.stringify(body) });
      setNotice("Request updated.");
      await loadPortal();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function relayOfficeUpdates(requestId) {
    setBusy(true);
    setError("");
    try {
      const result = await api(`/v1/agent/requests/${requestId}/office-updates`, { token });
      const unrelayed = result.updates.filter((item) => !item.relayedAt);
      if (!unrelayed.length) {
        setNotice("There are no new office updates to relay.");
        return;
      }
      for (const update of unrelayed) {
        await staffAction(`/v1/agent/requests/${requestId}/relay`, "POST", { officeUpdateId: update.id });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
      await loadPortal();
    }
  }

  if (!token || !user) {
    return (
      <main className="auth-shell">
        <header className="brand-header">
          <div className="brand-mark">P</div>
          <div><h1>PaperTrail</h1><p>Public services, without the paper chase.</p></div>
        </header>
        <section className="auth-card">
          <div className="tabs" role="tablist">
            <button className={authMode === "login" ? "tab active" : "tab"} onClick={() => setAuthMode("login")}>Sign in</button>
            <button className={authMode === "register" ? "tab active" : "tab"} onClick={() => setAuthMode("register")}>Create account</button>
          </div>
          <form onSubmit={authenticate} className="form-grid">
            {authMode === "register" && <>
              <label className="wide">Full legal name (as shown on your birth certificate)
                <input name="fullName" autoComplete="name" required maxLength="160" />
              </label>
              <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
              <label>Phone number<input name="phone" type="tel" autoComplete="tel" required /></label>
              <label>Date of birth<input name="dateOfBirth" type="date" required /></label>
              <label>Place of birth<input name="placeOfBirth" required /></label>
              <label>Nationality<input name="nationality" defaultValue="Cameroonian" required /></label>
              <label>Gender / sex as on identity record
                <select name="gender" required defaultValue=""><option value="" disabled>Select</option><option>Female</option><option>Male</option><option>Other / not specified</option></select>
              </label>
              <label>Mother’s full name (if known)<input name="motherName" autoComplete="off" /></label>
              <label>Father’s full name (if known)<input name="fatherName" autoComplete="off" /></label>
              <label>Region
                <select name="region" required defaultValue=""><option value="" disabled>Select your region</option>{regions.map((region) => <option key={region}>{region}</option>)}</select>
              </label>
            </>}
            {authMode === "login" && <label className="wide">Email address<input name="email" type="email" autoComplete="email" required /></label>}
            <label className="wide">Password
              <input name="password" type="password" autoComplete={authMode === "register" ? "new-password" : "current-password"} minLength={authMode === "register" ? 12 : undefined} required />
              {authMode === "register" && <small>Use 12+ characters, including uppercase, lowercase and a number.</small>}
            </label>
            {authMode === "register" && <label className="acknowledgement wide">
              <input name="passwordAcknowledged" type="checkbox" required />
              <span>I understand PaperTrail cannot recover my password. I will remember it and keep it private.</span>
            </label>}
            <button className="primary wide" disabled={busy}>{busy ? "Please wait…" : authMode === "register" ? "Create my account" : "Sign in"}</button>
          </form>
          <p className="privacy-note">Your profile is used to prefill service applications. Only provide documents requested for the service you choose.</p>
        </section>
        <Messages error={error} notice={notice} />
      </main>
    );
  }

  const selectedDocuments = activeRequest?.documents || [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActiveRequest(null); setActiveService(null); }}>
          <span className="brand-mark">P</span><strong>PaperTrail</strong>
        </a>
        <div className="account"><div><strong>{user.fullName}</strong><small>{user.role === "citizen" ? user.email : `${user.role}${user.officeCode ? ` · ${user.officeCode}` : ""}`}</small></div><button className="quiet" onClick={signOut}>Sign out</button></div>
      </header>
      <Messages error={error} notice={notice} />

      {user.role === "citizen" && activeService && (
        <section className="panel">
          <button className="back" onClick={() => setActiveService(null)}>← Services</button>
          <p className="eyebrow">New application</p><h2>{activeService.name}</h2>
          <p>{activeService.description}</p>
          <p className="guidance"><strong>Before you start:</strong> {activeService.guidance}</p>
          <form className="form-grid" onSubmit={startRequest}>
            {activeService.code === "location_permit" && <label>Request type<select name="purpose"><option value="shop">Shop / business location</option><option value="building">Building / construction</option></select></label>}
            {["land_title", "location_permit"].includes(activeService.code) && <label className="wide">Property or site location<input name="location" maxLength="240" placeholder="Region, municipality, neighbourhood, or parcel reference" required /></label>}
            <label className="wide">What are you applying for?<textarea name="description" rows="3" maxLength="1000" placeholder="Briefly describe your request" required /></label>
            <button className="primary" disabled={busy}>Continue to documents</button>
          </form>
        </section>
      )}

      {user.role === "citizen" && activeRequest && (
        <section className="panel">
          <button className="back" onClick={() => setActiveRequest(null)}>← My applications</button>
          <p className="eyebrow">Draft application</p><h2>{activeRequest.service?.name || activeRequest.serviceCode}</h2>
          <p>Request ID: <code>{activeRequest.id}</code></p>
          <div className="guidance"><strong>Checklist guidance:</strong> {activeRequest.service?.guidance || "Follow the requirements shown for your selected service."} Staff may request additional documents.</div>
          <div className="document-list">
            {(activeRequest.service?.requiredDocuments || []).map((document) => {
              const uploaded = selectedDocuments.find((item) => item.type === document.type);
              return <DocumentUpload key={document.type} document={document} uploaded={uploaded} requestId={activeRequest.id} busy={busy} onUpload={uploadDocument} required />;
            })}
            <h3>Optional or conditional documents</h3>
            {(activeRequest.service?.optionalDocuments || []).map((document) => {
              const uploaded = selectedDocuments.find((item) => item.type === document.type);
              return <DocumentUpload key={document.type} document={document} uploaded={uploaded} requestId={activeRequest.id} busy={busy} onUpload={uploadDocument} />;
            })}
          </div>
          <p className="privacy-note">Accepted: PDF, JPEG or PNG; maximum 12 MB per file. Upload only documents needed for this application.</p>
          <button className="primary" disabled={busy} onClick={() => submitRequest(activeRequest)}>Submit application</button>
        </section>
      )}

      {user.role === "citizen" && !activeService && !activeRequest && (
        <>
          <section className="welcome">
            <p className="eyebrow">Citizen portal</p><h1>Good day, {user.fullName.split(" ")[0]}.</h1>
            <p>Your profile is ready. Choose a service to begin; the agent team will help route it to the correct office.</p>
          </section>
          <section className="section-block">
            <div className="section-title"><div><p className="eyebrow">Available services</p><h2>What do you need help with?</h2></div></div>
            <div className="service-grid">{services.map((service) => <article className="service-card" key={service.code}>
              <span className="service-icon">{service.code === "national_id" ? "ID" : service.code === "birth_certificate" ? "BC" : service.code === "land_title" ? "LT" : "LP"}</span>
              <h3>{service.name}</h3><p>{service.description}</p><button className="text-button" onClick={() => selectService(service)}>Start application <span>→</span></button>
            </article>)}</div>
          </section>
          <section className="section-block">
            <div className="section-title"><div><p className="eyebrow">Track progress</p><h2>My applications</h2></div><button className="quiet" onClick={loadPortal}>Refresh</button></div>
            {requests.length ? <div className="request-list">{requests.map((item) => <CitizenRequestCard
              key={item.id}
              item={item}
              service={services.find((service) => service.code === item.service_code)}
              token={token}
              onRefresh={loadPortal}
              onError={setError}
              onNotice={setNotice}
              onResume={resumeDraft}
            />)}</div> : <div className="empty-state">You haven’t submitted an application yet.</div>}
          </section>
        </>
      )}

      {user.role !== "citizen" && (
        <StaffConsole
          user={user}
          queue={staffQueue}
          token={token}
          busy={busy}
          onRefresh={loadPortal}
          onAction={staffAction}
          onRelay={relayOfficeUpdates}
          offices={availableOffices}
        />
      )}
    </main>
  );
}

function DocumentUpload({ document, uploaded, requestId, busy, onUpload, required }) {
  return <label className="upload-row">
    <span><strong>{document.label}{required ? " *" : ""}</strong><small>{uploaded ? `Uploaded: ${uploaded.name}` : required ? "Required to submit" : "If available or requested"}</small></span>
    <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={busy} onChange={(event) => onUpload(requestId, document.type, event.target.files?.[0])} />
  </label>;
}

function StaffConsole({ user, queue, token, busy, onRefresh, onAction, onRelay, offices }) {
  const isAgent = user.role === "agent" || user.role === "admin";
  return <section className="section-block">
    <div className="section-title"><div><p className="eyebrow">{isAgent ? "Agent work queue" : "Office review queue"}</p><h1>{isAgent ? "Application intake" : "Requests routed to your office"}</h1></div><button className="quiet" onClick={onRefresh}>Refresh</button></div>
    <p className="guidance">Applicant documents contain sensitive personal data. Open only what you need to process an assigned request.</p>
    {queue.length ? <div className="staff-list">{queue.map((item) => <StaffRequest key={item.id} item={item} isAgent={isAgent} token={token} busy={busy} onAction={onAction} onRelay={onRelay} offices={offices} />)}</div> : <div className="empty-state">No requests are waiting for your role.</div>}
  </section>;
}

function StaffRequest({ item, isAgent, token, busy, onAction, onRelay, offices }) {
  const [officeStatus, setOfficeStatus] = useState("in_progress");
  const [officeMessage, setOfficeMessage] = useState("");
  const [eta, setEta] = useState("");
  const [routingMode, setRoutingMode] = useState("parallel");
  const [selectedOffices, setSelectedOffices] = useState([]);
  const claimed = item.assigned_agent;
  const serviceOffices = offices.filter((office) => office.serviceCode === item.service_code);

  function toggleOffice(code) {
    setSelectedOffices((current) => current.includes(code)
      ? current.filter((officeCode) => officeCode !== code)
      : [...current, code]);
  }

  return <article className="staff-card">
    <div className="staff-card-head"><div><p className="eyebrow">{item.service_code} · {item.location}</p><h3>{item.citizen_name}</h3><p>{item.citizen_email} · {item.citizen_phone}</p><p>{item.citizen_date_of_birth} · {item.citizen_place_of_birth} · {item.citizen_nationality}</p><p>Parent/guardian: {item.citizen_mother_name || "—"} / {item.citizen_father_name || "—"}</p></div><span className={`status status-${item.status}`}>{labelStatus(item.status)}</span></div>
    <p>Request <code>{item.id}</code></p>
    {item.location !== "Not specified" && <p>Location: {item.location}</p>}
    {isAgent && item.office_tasks?.length > 0 && <div className="route-summary">
      <strong>Current office route</strong>
      {item.office_tasks.map((task) => <span key={task.office_code}>Stage {task.stage}: {task.office_code} · {labelStatus(task.status)}</span>)}
    </div>}
    <div className="staff-docs"><strong>Documents</strong>{(item.documents || []).map((doc) => <button key={doc.id} className="text-button" onClick={async () => {
      try {
        const response = await fetch(`${API_BASE}/v1/requests/${item.id}/documents/${doc.id}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error("Unable to open document.");
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (error) { window.alert(error.message); }
    }}>{doc.name} ({doc.type})</button>)}</div>
    {isAgent && !claimed && <button className="primary" disabled={busy} onClick={() => onAction(`/v1/agent/requests/${item.id}/claim`)}>Claim request</button>}
    {isAgent && claimed && item.status === "claimed" && <form className="form-grid office-form" onSubmit={(event) => {
      event.preventDefault();
      onAction(`/v1/agent/requests/${item.id}/forward`, "POST", { officeCodes: selectedOffices, routingMode });
      setSelectedOffices([]);
    }}>
      <fieldset className="wide route-options">
        <legend>Choose responsible office(s)</legend>
        {serviceOffices.map((office) => <label key={office.code} className="route-option">
          <input type="checkbox" checked={selectedOffices.includes(office.code)} onChange={() => toggleOffice(office.code)} />
          <span>{office.name} — {office.municipality}, {office.region}</span>
        </label>)}
      </fieldset>
      <label className="wide">How should they review?
        <select value={routingMode} onChange={(event) => setRoutingMode(event.target.value)}>
          <option value="parallel">At the same time (parallel)</option>
          <option value="sequential">One after another, in selection order</option>
        </select>
      </label>
      {routingMode === "sequential" && selectedOffices.length > 1 && <small className="wide">Review order: {selectedOffices.map((code, index) => `${index + 1}. ${serviceOffices.find((office) => office.code === code)?.name || code}`).join(" → ")}</small>}
      <button className="primary" disabled={busy || !selectedOffices.length}>Forward to selected office(s)</button>
    </form>}
    {isAgent && claimed && <div className="relay-area"><button className="quiet" disabled={busy} onClick={() => onRelay(item.id)}>Check and relay office update</button><small>Relay forwards new office messages and their estimated completion dates to the citizen.</small></div>}
    {!isAgent && <form className="form-grid office-form" onSubmit={(event) => {
      event.preventDefault();
      onAction(`/v1/office/requests/${item.id}/update`, "POST", { status: officeStatus, message: officeMessage, eta: eta || null });
      setOfficeMessage("");
    }}>
      <label>Decision / progress<select value={officeStatus} onChange={(event) => setOfficeStatus(event.target.value)}><option value="in_progress">In progress</option><option value="requires_information">More information needed</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
      <label>Estimated completion (optional)<input type="date" value={eta} onChange={(event) => setEta(event.target.value)} /></label>
      <label className="wide">Message to agent<textarea rows="2" maxLength="1000" value={officeMessage} onChange={(event) => setOfficeMessage(event.target.value)} required /></label>
      <button className="primary" disabled={busy}>Send update to agent</button>
    </form>}
  </article>;
}

function CitizenRequestCard({ item, service, token, onRefresh, onError, onNotice, onResume }) {
  const [replying, setReplying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [documentType, setDocumentType] = useState("");

  async function sendReply(event) {
    event.preventDefault();
    setBusy(true);
    onError("");
    try {
      const form = new FormData(event.currentTarget);
      const file = form.get("file");
      if (file instanceof File && file.size > 0) {
        if (!documentType) throw new Error("Choose a document type for the upload.");
        const upload = new FormData();
        upload.append("file", file);
        await api(`/v1/requests/${item.id}/documents?type=${encodeURIComponent(documentType)}`, {
          token,
          method: "POST",
          body: upload
        });
      }
      await api(`/v1/requests/${item.id}/respond`, {
        token,
        method: "POST",
        body: JSON.stringify({ message: form.get("message") })
      });
      setReplying(false);
      onNotice("Your response was sent to the assigned agent.");
      await onRefresh();
    } catch (requestError) {
      onError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const documentOptions = [...(service?.requiredDocuments || []), ...(service?.optionalDocuments || [])];
  return <article className="request-card">
    <div><h3>{item.service_name}</h3><p>{item.location} · Created {new Date(item.created_at).toLocaleDateString()}</p>{item.status === "draft" && <button className="text-button draft-action" onClick={() => onResume(item)}>Continue draft</button>}</div>
    <div className="request-status"><span className={`status status-${item.status}`}>{labelStatus(item.status)}</span>{item.eta && <small>Estimated by {new Date(item.eta).toLocaleDateString()}</small>}</div>
    <details className="updates"><summary>Updates ({item.updates?.length || 0})</summary>{(item.updates || []).map((update) => <p key={update.id}><strong>{labelStatus(update.status)}</strong> — {update.message}{update.eta && ` · Estimate: ${new Date(update.eta).toLocaleDateString()}`}</p>)}</details>
    {item.status === "requires_information" && <div className="citizen-reply">
      {!replying ? <button className="quiet" onClick={() => setReplying(true)}>Reply / provide requested information</button> : <form className="form-grid" onSubmit={sendReply}>
        <label className="wide">Upload a requested document (optional)
          <div className="file-reply">
            <select value={documentType} onChange={(event) => setDocumentType(event.target.value)}><option value="">Choose document type</option>{documentOptions.map((document) => <option key={document.type} value={document.type}>{document.label}</option>)}</select>
            <input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" />
          </div>
        </label>
        <label className="wide">Your message<textarea name="message" rows="3" maxLength="1000" required /></label>
        <button className="primary" disabled={busy}>{busy ? "Sending…" : "Send response to agent"}</button>
      </form>}
    </div>}
  </article>;
}

function Messages({ error, notice }) {
  return <>{error && <div className="message error" role="alert">{error}</div>}{notice && !error && <div className="message success" role="status">{notice}</div>}</>;
}

function labelStatus(status = "") {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

createRoot(document.getElementById("root")).render(<App />);
