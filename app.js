/* =========================================================
   WIOA Career Pathway Tracker
   Browser-only participant management application
   ========================================================= */

(() => {
  "use strict";

  /* =========================
     Constants and configuration
     ========================= */
  const STORAGE_KEY = "wioaCareerPathwayTrackerV1";
  const MS_PER_DAY = 86_400_000;
  const PROGRAMS = ["Adult", "DW", "ISY", "OSY"];
  const CONTACT_METHODS = ["Phone", "Text", "Email", "Office Visit", "Virtual", "Employer"];
  const CONTACT_OUTCOMES = ["Successful Contact", "Voicemail", "No Response", "Message Sent", "Rescheduled"];
  const BARRIER_TYPES = ["Transportation", "Housing", "Childcare", "Financial", "Food", "Mental Health", "Physical Health", "Technology", "Justice Involved", "Language", "Education", "Employment", "Other"];
  const BARRIER_SEVERITIES = ["Low", "Medium", "High", "Critical"];
  const BARRIER_STATUSES = ["Active", "Monitoring", "Improving", "Resolved"];
  const MILESTONE_STATUSES = ["Complete", "In Progress", "Not Started", "Incomplete", "Not Applicable"];
  const ACTIVITY_TYPES = ["Assessment", "Career Services", "Supportive Service", "ITA", "Training", "WEX", "OJT", "Employment", "Follow-Up", "Other"];
  const QUICK_ACTIVITY_OPTIONS = [
    { type: "Assessment", icon: "◫", description: "Assessments, testing, and career exploration" },
    { type: "Career Services", icon: "◎", description: "Job search, résumé, interview, or career planning" },
    { type: "Supportive Service", icon: "◆", description: "Transportation, tools, rent, childcare, or other support" },
    { type: "ITA", icon: "▤", description: "Individual Training Account or funded occupational training" },
    { type: "Training", icon: "△", description: "Other planned education or skills training" },
    { type: "WEX", icon: "▣", description: "Work experience or transitional employment" },
    { type: "OJT", icon: "◇", description: "On-the-job training with an employer" },
    { type: "Employment", icon: "▰", description: "Unsubsidized employment or job placement" },
    { type: "Follow-Up", icon: "↻", description: "Post-exit follow-up and retention services" },
    { type: "Other", icon: "＋", description: "Another planned activity to define later" }
  ];
  const QUICK_ACTIVITY_MILESTONE_NAMES = {
    "Assessment": "Assessment",
    "Career Services": "Career Services",
    "Supportive Service": "Supportive Services",
    "ITA": "ITA",
    "Training": "Training",
    "WEX": "WEX",
    "OJT": "OJT",
    "Employment": "Employment",
    "Follow-Up": "Follow-Up",
    "Other": "Other Planned Activity"
  };
  const ACTIVITY_STATUSES = ["Planned", "Active", "Paused", "Completed", "Cancelled"];
  const DOCUMENT_STATUSES = ["Complete", "Missing", "Expiring", "Not Required"];
  const REQUEST_TYPES = ["Eligibility", "Supportive Service", "ITA / Training", "WEX", "OJT", "Incentive", "Needs-Related Payment", "Exit", "Other"];
  const REQUEST_STATUSES = ["Pending Review", "Under Review", "Needs Correction", "Approved", "Denied", "Withdrawn"];
  const REQUEST_PRIORITIES = ["Routine", "High", "Urgent"];
  const OPEN_REQUEST_STATUSES = ["Pending Review", "Under Review", "Needs Correction"];

  const DEFAULT_TEMPLATES = {
    Adult: ["Enrollment", "Assessment", "Eligibility Complete", "ISS/IEP Developed", "Supportive Services", "Training", "Credential", "Employment", "Retention", "Follow-Up"],
    DW: ["Enrollment", "Assessment", "Eligibility Complete", "ISS/IEP Developed", "Supportive Services", "Training", "OJT", "Credential", "Employment", "Retention", "Follow-Up"],
    ISY: ["Enrollment", "Assessment", "Eligibility Complete", "ISS Developed", "Tutoring/Education", "Leadership", "WEX", "Credential", "Employment/Education", "Retention", "Follow-Up"],
    OSY: ["Enrollment", "Assessment", "Eligibility Complete", "ISS Developed", "Supportive Services", "Training", "WEX", "Credential", "Employment/Education", "Retention", "Follow-Up"]
  };

  const VIEW_META = {
    home: ["Participant Overview", "See caseload status, contact risk, milestones, and upcoming exits."],
    navigator: ["Career Navigator Dashboard", "Prioritize participant contact, tasks, WEX, training, and planned exits."],
    requests: ["Pending Requests", "Review requests awaiting approval, correction, or a final decision."],
    reports: ["Reports", "Build filtered reports and export participant data."],
    settings: ["Settings", "Manage backups, application options, and milestone templates."]
  };

  /* =========================
     Application state
     ========================= */
  let state = loadState();
  let activeView = "home";
  let selectedParticipantId = null;
  let selectedDrawerTab = "overview";
  let currentSort = { key: "daysSinceContact", direction: "desc" };
  let modalSubmitHandler = null;
  let importMode = "participants";
  let reportRows = [];
  let activeTemplateProgram = "Adult";

  /* =========================
     DOM references
     ========================= */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const dom = {
    pageTitle: $("#pageTitle"),
    pageSubtitle: $("#pageSubtitle"),
    metricCards: $("#metricCards"),
    participantTableBody: $("#participantTableBody"),
    participantCountLabel: $("#participantCountLabel"),
    emptyParticipantState: $("#emptyParticipantState"),
    globalSearch: $("#globalSearch"),
    filterGrid: $("#filterGrid"),
    programFilter: $("#programFilter"),
    navigatorFilter: $("#navigatorFilter"),
    statusFilter: $("#statusFilter"),
    barrierFilter: $("#barrierFilter"),
    trainingFilter: $("#trainingFilter"),
    activityFilter: $("#activityFilter"),
    contactFilter: $("#contactFilter"),
    exitFilter: $("#exitFilter"),
    participantDrawer: $("#participantDrawer"),
    participantDrawerBackdrop: $("#participantDrawerBackdrop"),
    drawerParticipantName: $("#drawerParticipantName"),
    drawerProgram: $("#drawerProgram"),
    drawerParticipantMeta: $("#drawerParticipantMeta"),
    drawerOverviewTab: $("#drawerOverviewTab"),
    drawerPathwayTab: $("#drawerPathwayTab"),
    drawerContactsTab: $("#drawerContactsTab"),
    drawerBarriersTab: $("#drawerBarriersTab"),
    drawerTasksTab: $("#drawerTasksTab"),
    drawerDocumentsTab: $("#drawerDocumentsTab"),
    modalBackdrop: $("#modalBackdrop"),
    modalTitle: $("#modalTitle"),
    modalBody: $("#modalBody"),
    modalForm: $("#modalForm"),
    modalSaveBtn: $("#modalSaveBtn"),
    importFileInput: $("#importFileInput"),
    restoreFileInput: $("#restoreFileInput"),
    toastContainer: $("#toastContainer"),
    sidebar: $("#sidebar"),
    requestMetricCards: $("#requestMetricCards"),
    requestTableBody: $("#requestTableBody"),
    requestCountLabel: $("#requestCountLabel"),
    emptyRequestState: $("#emptyRequestState"),
    requestSearch: $("#requestSearch"),
    requestStatusFilter: $("#requestStatusFilter"),
    requestTypeFilter: $("#requestTypeFilter"),
    requestNavigatorFilter: $("#requestNavigatorFilter"),
    requestPriorityFilter: $("#requestPriorityFilter"),
    requestDueFilter: $("#requestDueFilter"),
    pendingRequestNavCount: $("#pendingRequestNavCount")
  };

  /* =========================
     Initialization
     ========================= */
  document.addEventListener("DOMContentLoaded", init);

  function init() {
    applySettings();
    bindGlobalEvents();
    populateStaticFilters();
    renderAll();
    registerServiceWorker();
  }

  function bindGlobalEvents() {
    $$(".nav-item").forEach(button => button.addEventListener("click", () => switchView(button.dataset.view)));
    $("#mobileMenuBtn").addEventListener("click", () => dom.sidebar.classList.toggle("open"));
    $("#darkModeBtn").addEventListener("click", toggleDarkMode);
    $("#darkModeToggle").addEventListener("change", event => setDarkMode(event.target.checked));
    $("#toggleFiltersBtn").addEventListener("click", () => dom.filterGrid.classList.toggle("collapsed"));
    $("#clearFiltersBtn").addEventListener("click", clearFilters);
    dom.globalSearch.addEventListener("input", renderHome);
    [dom.programFilter, dom.navigatorFilter, dom.statusFilter, dom.barrierFilter, dom.trainingFilter, dom.activityFilter, dom.contactFilter, dom.exitFilter]
      .forEach(element => element.addEventListener("change", renderHome));

    $$("#participantTable th[data-sort]").forEach(header => header.addEventListener("click", () => updateSort(header.dataset.sort)));
    $("#quickAddParticipantBtn").addEventListener("click", openQuickAddParticipantForm);
    $("#quickAddParticipantHomeBtn").addEventListener("click", openQuickAddParticipantForm);
    $("#addParticipantBtn").addEventListener("click", () => openParticipantForm());
    $("#quickContactBtn").addEventListener("click", openQuickContactForm);
    $("#quickTaskBtn").addEventListener("click", openQuickTaskForm);
    $("#importParticipantsBtn").addEventListener("click", () => { importMode = "participants"; dom.importFileInput.click(); });
    $("#exportParticipantsBtn").addEventListener("click", () => exportParticipantsCsv(getFilteredParticipants()));
    dom.importFileInput.addEventListener("change", handleImportFile);

    $("#closeParticipantDrawer").addEventListener("click", closeParticipantDrawer);
    dom.participantDrawerBackdrop.addEventListener("click", closeParticipantDrawer);
    $$(".drawer-tab").forEach(button => button.addEventListener("click", () => switchDrawerTab(button.dataset.tab)));

    $("#modalCloseBtn").addEventListener("click", closeModal);
    $("#modalCancelBtn").addEventListener("click", closeModal);
    dom.modalBackdrop.addEventListener("click", event => { if (event.target === dom.modalBackdrop) closeModal(); });
    dom.modalForm.addEventListener("submit", handleModalSubmit);

    $("#navigatorDashboardSelect").addEventListener("change", renderNavigatorDashboard);
    $("#addRequestBtn").addEventListener("click", () => openRequestForm());
    $("#exportRequestsBtn").addEventListener("click", () => exportRequestsCsv(getFilteredRequests()));
    dom.requestSearch.addEventListener("input", renderPendingRequests);
    [dom.requestStatusFilter, dom.requestTypeFilter, dom.requestNavigatorFilter, dom.requestPriorityFilter, dom.requestDueFilter]
      .forEach(element => element.addEventListener("change", renderPendingRequests));
    $("#runReportBtn").addEventListener("click", renderReports);
    [$("#reportNavigator"), $("#reportProgram"), $("#reportBarrier"), $("#reportProvider"), $("#reportStatus"), $("#reportMilestone")]
      .forEach(element => element.addEventListener("change", renderReports));
    $("#reportCsvBtn").addEventListener("click", () => exportReportCsv(reportRows));
    $("#reportExcelBtn").addEventListener("click", () => exportReportExcel(reportRows));
    $("#reportPrintBtn").addEventListener("click", () => window.print());

    $("#backupJsonBtn").addEventListener("click", downloadJsonBackup);
    $("#restoreJsonBtn").addEventListener("click", () => dom.restoreFileInput.click());
    dom.restoreFileInput.addEventListener("change", restoreJsonBackup);
    $("#resetDemoBtn").addEventListener("click", resetSampleData);
    $("#clearAllDataBtn").addEventListener("click", clearAllData);
    $("#saveSettingsBtn").addEventListener("click", saveSettingsFromForm);
    $("#addTemplateMilestoneBtn").addEventListener("click", addTemplateMilestone);
    $("#saveTemplateBtn").addEventListener("click", saveTemplateEditor);

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        if (!dom.modalBackdrop.classList.contains("hidden")) closeModal();
        else if (dom.participantDrawer.classList.contains("open")) closeParticipantDrawer();
      }
    });
  }

  /* =========================
     State persistence and sample data
     ========================= */
  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return normalizeState(JSON.parse(saved));
    } catch (error) {
      console.warn("Unable to load saved data", error);
    }
    return createSampleState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn("Browser storage is unavailable; changes will last only for this session.", error);
    }
  }

  function normalizeState(raw) {
    const normalized = {
      version: 2,
      participants: Array.isArray(raw.participants) ? raw.participants : [],
      requests: Array.isArray(raw.requests) ? raw.requests : [],
      templates: raw.templates || createDefaultTemplates(),
      settings: {
        darkMode: Boolean(raw.settings?.darkMode),
        flashOverdue: raw.settings?.flashOverdue !== false,
        organizationName: raw.settings?.organizationName || "Workforce Program",
        defaultNavigator: raw.settings?.defaultNavigator || ""
      }
    };
    normalized.participants = normalized.participants.map(normalizeParticipant);
    normalized.requests = normalized.requests.map(normalizeRequest);
    PROGRAMS.forEach(program => {
      if (!Array.isArray(normalized.templates[program])) normalized.templates[program] = createDefaultTemplates()[program];
    });
    return normalized;
  }

  function normalizeRequest(request) {
    return {
      id: request.id || uid("r"),
      participantId: request.participantId || "",
      requestType: REQUEST_TYPES.includes(request.requestType) ? request.requestType : "Other",
      title: request.title || request.requestType || "Approval Request",
      submittedDate: request.submittedDate || todayISO(),
      neededByDate: request.neededByDate || "",
      amount: request.amount === "" || request.amount == null ? "" : Number(request.amount),
      provider: request.provider || "",
      status: REQUEST_STATUSES.includes(request.status) ? request.status : "Pending Review",
      priority: REQUEST_PRIORITIES.includes(request.priority) ? request.priority : "Routine",
      submittedBy: request.submittedBy || "",
      assignedApprover: request.assignedApprover || "",
      decisionDate: request.decisionDate || "",
      requestNotes: request.requestNotes || request.notes || "",
      reviewerNotes: request.reviewerNotes || "",
      documents: Array.isArray(request.documents) ? request.documents : [],
      createdAt: request.createdAt || new Date().toISOString(),
      updatedAt: request.updatedAt || new Date().toISOString()
    };
  }

  function normalizeParticipant(participant) {
    const hasProgramValue = Object.prototype.hasOwnProperty.call(participant, "program");
    const program = PROGRAMS.includes(participant.program) ? participant.program : (hasProgramValue ? "" : "Adult");
    return {
      id: participant.id || uid("p"),
      name: participant.name || "Unnamed Participant",
      sid: String(participant.sid || ""),
      program,
      careerNavigator: participant.careerNavigator || "Unassigned",
      phone: participant.phone || "",
      email: participant.email || "",
      employer: participant.employer || "",
      trainingProvider: participant.trainingProvider || "",
      enrollmentDate: Object.prototype.hasOwnProperty.call(participant, "enrollmentDate") ? participant.enrollmentDate : todayISO(),
      plannedExitDate: participant.plannedExitDate || "",
      followUpStartDate: participant.followUpStartDate || "",
      employmentStatus: participant.employmentStatus || "Not Employed",
      exitReason: participant.exitReason || "",
      credentialEarned: Boolean(participant.credentialEarned),
      notes: participant.notes || "",
      contacts: Array.isArray(participant.contacts) ? participant.contacts : [],
      barriers: Array.isArray(participant.barriers) ? participant.barriers : [],
      activities: Array.isArray(participant.activities) ? participant.activities : [],
      milestones: Array.isArray(participant.milestones) && participant.milestones.length
        ? participant.milestones.map(m => ({ id: m.id || uid("m"), name: m.name || "Milestone", status: m.status || "Not Started", included: m.included !== false, targetDate: m.targetDate || "", completionDate: m.completionDate || "", notes: m.notes || "", assignedStaff: m.assignedStaff || "", documents: Array.isArray(m.documents) ? m.documents : [] }))
        : createMilestonesFromTemplate(program),
      tasks: Array.isArray(participant.tasks) ? participant.tasks : [],
      documents: Array.isArray(participant.documents) ? participant.documents : []
    };
  }

  function createDefaultTemplates() {
    return Object.fromEntries(PROGRAMS.map(program => [program, DEFAULT_TEMPLATES[program].map((name, index) => ({ id: uid("tm"), name, included: true, order: index }))]));
  }

  function createMilestonesFromTemplate(program) {
    const templates = state?.templates?.[program] || createDefaultTemplates()[program];
    return templates.map(template => ({
      id: uid("m"),
      name: template.name,
      status: "Not Started",
      included: template.included !== false,
      targetDate: "",
      completionDate: "",
      notes: "",
      assignedStaff: "",
      documents: []
    }));
  }

  function createSampleState() {
    const templates = createDefaultTemplates();
    const navigators = ["Alicia Gomez", "Jordan Lee", "Marcus Reed", "Samantha Nguyen"];
    const createLocalMilestones = program => templates[program].map(template => ({
      id: uid("m"), name: template.name, status: "Not Started", included: template.included !== false,
      targetDate: "", completionDate: "", notes: "", assignedStaff: "", documents: []
    }));
    const makeMilestones = (program, statuses) => createLocalMilestones(program).map((milestone, index) => ({
      ...milestone,
      status: statuses[index] || "Not Started",
      completionDate: statuses[index] === "Complete" ? daysAgoISO(Math.max(4, 110 - index * 11)) : "",
      targetDate: statuses[index] !== "Complete" ? daysFromNowISO(10 + index * 12) : ""
    }));

    const participants = [
      {
        id: uid("p"), name: "Maya Johnson", sid: "927104", program: "Adult", careerNavigator: navigators[0], phone: "402-555-0101", email: "maya@example.org",
        employer: "", trainingProvider: "Metro Community College", enrollmentDate: daysAgoISO(145), plannedExitDate: daysFromNowISO(72), employmentStatus: "Not Employed", credentialEarned: false,
        contacts: [contact(daysAgoISO(6), "Phone", "Successful Contact", true, "Reviewed CNA training attendance and transportation plan.", "Training attendance remains on schedule.", "Transportation", "Upload attendance verification; confirm next bus pass.", daysFromNowISO(14), navigators[0])],
        barriers: [barrier("Transportation", "Medium", "Improving", daysAgoISO(90), "Bus route changed after training schedule adjustment.", "Provided monthly bus pass and route planning.", "Participant reports reliable transportation.")],
        activities: [activity("ITA", "Active", daysAgoISO(78), daysFromNowISO(48), "Metro Community College", 65)],
        milestones: makeMilestones("Adult", ["Complete", "Complete", "Complete", "Complete", "Complete", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"]),
        tasks: [task("Training Verification", daysFromNowISO(4), "Confirm attendance and satisfactory progress with provider.", "Open", navigators[0])],
        documents: [documentRecord("Eligibility Packet", "Complete", daysAgoISO(140)), documentRecord("Training Attendance", "Expiring", daysAgoISO(18))]
      },
      {
        id: uid("p"), name: "Devon Carter", sid: "927233", program: "DW", careerNavigator: navigators[1], phone: "402-555-0102", email: "devon@example.org",
        employer: "Heartland Fabrication", trainingProvider: "", enrollmentDate: daysAgoISO(208), plannedExitDate: daysFromNowISO(18), employmentStatus: "Employed", credentialEarned: true,
        contacts: [contact(daysAgoISO(24), "Email", "Successful Contact", true, "Confirmed employment start, wage, and work schedule.", "Employment is stable; participant requested evening follow-up.", "None", "Complete employment verification and exit review.", daysFromNowISO(3), navigators[1])],
        barriers: [],
        activities: [activity("Employment", "Active", daysAgoISO(46), "", "Heartland Fabrication", 100)],
        milestones: makeMilestones("DW", ["Complete", "Complete", "Complete", "Complete", "Complete", "Not Applicable", "Not Applicable", "Complete", "Complete", "In Progress", "Not Started"]),
        tasks: [task("Exit Review", daysFromNowISO(3), "Complete exit readiness review and verify employment documentation.", "Open", navigators[1])],
        documents: [documentRecord("Employment Verification", "Complete", daysAgoISO(22)), documentRecord("Credential", "Complete", daysAgoISO(40))]
      },
      {
        id: uid("p"), name: "Luis Martinez", sid: "927315", program: "OSY", careerNavigator: navigators[2], phone: "402-555-0103", email: "luis@example.org",
        employer: "", trainingProvider: "Nebraska Training Institute", enrollmentDate: daysAgoISO(180), plannedExitDate: daysFromNowISO(95), employmentStatus: "Not Employed", credentialEarned: false,
        contacts: [contact(daysAgoISO(33), "Text", "Message Sent", false, "Sent reminder requesting an appointment.", "No new progress confirmed.", "Housing", "Attempt phone and emergency contact outreach.", daysAgoISO(2), navigators[2]), contact(daysAgoISO(36), "Phone", "Successful Contact", true, "Discussed housing instability and paused training attendance.", "Participant planned to return after relocation.", "Housing", "Reconnect with housing referral and training provider.", daysAgoISO(20), navigators[2])],
        barriers: [barrier("Housing", "Critical", "Active", daysAgoISO(40), "Participant temporarily staying with friends.", "Referred to coordinated entry and emergency housing resources.", "Housing remains unstable.")],
        activities: [activity("Training", "Paused", daysAgoISO(84), daysFromNowISO(75), "Nebraska Training Institute", 38)],
        milestones: makeMilestones("OSY", ["Complete", "Complete", "Complete", "Complete", "Complete", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]),
        tasks: [], documents: [documentRecord("ISS", "Complete", daysAgoISO(170)), documentRecord("Training Progress", "Missing", "")]
      },
      {
        id: uid("p"), name: "Ava Thompson", sid: "927402", program: "ISY", careerNavigator: navigators[3], phone: "402-555-0104", email: "ava@example.org",
        employer: "", trainingProvider: "Central High School", enrollmentDate: daysAgoISO(98), plannedExitDate: daysFromNowISO(160), employmentStatus: "Student", credentialEarned: false,
        contacts: [contact(daysAgoISO(2), "Office Visit", "Successful Contact", true, "Reviewed school progress and summer WEX goals.", "Attendance and grades are improving.", "Technology", "Submit WEX application and issue laptop hotspot.", daysFromNowISO(12), navigators[3])],
        barriers: [barrier("Technology", "Low", "Monitoring", daysAgoISO(55), "Limited internet access at home.", "Issued hotspot and reviewed library access.", "Participant reports consistent access.")],
        activities: [activity("WEX", "Planned", daysFromNowISO(20), daysFromNowISO(80), "City Parks Department", 0)],
        milestones: makeMilestones("ISY", ["Complete", "Complete", "Complete", "Complete", "In Progress", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]),
        tasks: [task("WEX Site Visit", daysFromNowISO(34), "Complete first WEX site visit after placement begins.", "Open", navigators[3])],
        documents: [documentRecord("School Status", "Complete", daysAgoISO(95)), documentRecord("WEX Agreement", "Missing", "")]
      },
      {
        id: uid("p"), name: "Noah Williams", sid: "927488", program: "Adult", careerNavigator: navigators[0], phone: "402-555-0105", email: "noah@example.org",
        employer: "", trainingProvider: "Allied Health Academy", enrollmentDate: daysAgoISO(252), plannedExitDate: daysAgoISO(5), employmentStatus: "Not Employed", credentialEarned: false,
        contacts: [contact(daysAgoISO(44), "Phone", "Successful Contact", true, "Participant reported difficulty completing clinical hours.", "Training progress delayed.", "Childcare", "Identify evening childcare and obtain updated training plan.", daysAgoISO(30), navigators[0])],
        barriers: [barrier("Childcare", "High", "Active", daysAgoISO(70), "Childcare hours do not cover clinical schedule.", "Provided childcare referrals and discussed schedule modification.", "No placement secured.")],
        activities: [activity("ITA", "Active", daysAgoISO(160), daysFromNowISO(15), "Allied Health Academy", 72)],
        milestones: makeMilestones("Adult", ["Complete", "Complete", "Complete", "Complete", "Complete", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"]),
        tasks: [], documents: [documentRecord("Training Attendance", "Missing", ""), documentRecord("ISS Review", "Expiring", daysAgoISO(120))]
      },
      {
        id: uid("p"), name: "Priya Patel", sid: "927521", program: "DW", careerNavigator: navigators[1], phone: "402-555-0106", email: "priya@example.org",
        employer: "Apex Logistics", trainingProvider: "UNO Professional Studies", enrollmentDate: daysAgoISO(135), plannedExitDate: daysFromNowISO(62), employmentStatus: "Employed", credentialEarned: false,
        contacts: [contact(daysAgoISO(12), "Virtual", "Successful Contact", true, "Reviewed project management training and new employment.", "Training and employment are progressing.", "None", "Obtain credential result and employer verification.", daysFromNowISO(10), navigators[1])],
        barriers: [], activities: [activity("Training", "Active", daysAgoISO(90), daysFromNowISO(20), "UNO Professional Studies", 84), activity("Employment", "Active", daysAgoISO(18), "", "Apex Logistics", 100)],
        milestones: makeMilestones("DW", ["Complete", "Complete", "Complete", "Complete", "Complete", "In Progress", "Not Applicable", "In Progress", "Complete", "Not Started", "Not Started"]),
        tasks: [task("Credential Upload", daysFromNowISO(22), "Upload project management credential documentation.", "Open", navigators[1])],
        documents: [documentRecord("Employment Verification", "Complete", daysAgoISO(10)), documentRecord("Credential", "Missing", "")]
      },
      {
        id: uid("p"), name: "Ethan Brooks", sid: "927607", program: "OSY", careerNavigator: navigators[2], phone: "402-555-0107", email: "ethan@example.org",
        employer: "River City Auto", trainingProvider: "", enrollmentDate: daysAgoISO(120), plannedExitDate: daysFromNowISO(130), employmentStatus: "Not Employed", credentialEarned: false,
        contacts: [contact(daysAgoISO(21), "Text", "Successful Contact", true, "Confirmed WEX schedule and transportation plan.", "Participant started WEX and reports positive supervisor feedback.", "Transportation", "Complete initial site visit and verify hours.", daysFromNowISO(5), navigators[2])],
        barriers: [barrier("Transportation", "Medium", "Monitoring", daysAgoISO(80), "No personal vehicle.", "Provided bus pass and employer route information.", "Participant is arriving on time.")],
        activities: [activity("WEX", "Active", daysAgoISO(16), daysFromNowISO(45), "River City Auto", 26)],
        milestones: makeMilestones("OSY", ["Complete", "Complete", "Complete", "Complete", "Complete", "Not Applicable", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"]),
        tasks: [task("WEX Site Visit", daysFromNowISO(5), "Complete first WEX site visit and document supervisor feedback.", "Open", navigators[2])],
        documents: [documentRecord("WEX Agreement", "Complete", daysAgoISO(20)), documentRecord("I-9", "Complete", daysAgoISO(18))]
      },
      {
        id: uid("p"), name: "Sophia Kim", sid: "927644", program: "Adult", careerNavigator: navigators[3], phone: "402-555-0108", email: "sophia@example.org",
        employer: "Midtown Dental", trainingProvider: "College of Saint Mary", enrollmentDate: daysAgoISO(310), plannedExitDate: daysFromNowISO(7), followUpStartDate: daysAgoISO(40), employmentStatus: "Employed", exitReason: "Entered Employment", credentialEarned: true,
        contacts: [contact(daysAgoISO(8), "Phone", "Successful Contact", true, "Completed first follow-up contact and confirmed continued employment.", "Employment remains stable at 35 hours per week.", "None", "Schedule next follow-up contact.", daysFromNowISO(22), navigators[3])],
        barriers: [], activities: [activity("Follow-Up", "Active", daysAgoISO(40), daysFromNowISO(325), "", 12)],
        milestones: makeMilestones("Adult", ["Complete", "Complete", "Complete", "Complete", "Complete", "Complete", "Complete", "Complete", "Complete", "In Progress"]),
        tasks: [], documents: [documentRecord("Credential", "Complete", daysAgoISO(74)), documentRecord("Employment Verification", "Complete", daysAgoISO(40))]
      }
    ].map(normalizeParticipant);

    const requests = [
      {
        id: uid("r"), participantId: participants[0].id, requestType: "ITA / Training", title: "CNA Training Payment Approval",
        submittedDate: daysAgoISO(4), neededByDate: daysFromNowISO(6), amount: 4200, provider: "Metro Community College",
        status: "Pending Review", priority: "High", submittedBy: navigators[0], assignedApprover: "Program Manager",
        requestNotes: "Request includes tuition, required fees, and attendance documentation.", reviewerNotes: "", documents: ["ITA request", "Cost sheet", "Training schedule"]
      },
      {
        id: uid("r"), participantId: participants[4].id, requestType: "Supportive Service", title: "Childcare Assistance Request",
        submittedDate: daysAgoISO(9), neededByDate: daysAgoISO(1), amount: 680, provider: "Community Childcare Center",
        status: "Under Review", priority: "Urgent", submittedBy: navigators[0], assignedApprover: "Operations Manager",
        requestNotes: "Childcare is required for the participant to complete clinical hours.", reviewerNotes: "Verifying service dates and provider payment information.", documents: ["Provider invoice", "Participant justification"]
      },
      {
        id: uid("r"), participantId: participants[6].id, requestType: "WEX", title: "WEX Placement Approval",
        submittedDate: daysAgoISO(6), neededByDate: daysFromNowISO(3), amount: 3750, provider: "River City Auto",
        status: "Needs Correction", priority: "High", submittedBy: navigators[2], assignedApprover: "Youth Program Manager",
        requestNotes: "Approval requested for planned work experience hours and wages.", reviewerNotes: "Add the updated worksite agreement and correct the projected end date.", documents: ["WEX agreement draft", "Worksite information"]
      },
      {
        id: uid("r"), participantId: participants[5].id, requestType: "Supportive Service", title: "Credential Testing Fee",
        submittedDate: daysAgoISO(18), neededByDate: daysAgoISO(10), amount: 325, provider: "Certification Testing Center",
        status: "Approved", priority: "Routine", submittedBy: navigators[1], assignedApprover: "Program Manager", decisionDate: daysAgoISO(14),
        requestNotes: "Testing fee required to complete the participant's credential.", reviewerNotes: "Approved based on the training plan and itemized testing fee.", documents: ["Testing invoice", "Training plan"]
      }
    ].map(normalizeRequest);

    return {
      version: 2,
      templates,
      participants,
      requests,
      settings: { darkMode: false, flashOverdue: true, organizationName: "Workforce Program", defaultNavigator: navigators[0] }
    };
  }

  function contact(date, method, outcome, meaningful, summary, progress, barriersDiscussed, actionItems, nextContactDate, navigator) {
    return { id: uid("c"), date, method, outcome, meaningful, summary, progress, barriersDiscussed, actionItems, nextContactDate, careerNavigator: navigator };
  }
  function barrier(type, severity, status, dateIdentified, notes, actionsTaken, outcome) {
    return { id: uid("b"), type, severity, status, dateIdentified, notes, actionsTaken, resourcesProvided: actionsTaken, outcome };
  }
  function activity(type, status, startDate, endDate, provider, progress) {
    return { id: uid("a"), type, status, startDate, endDate, provider, progress: Number(progress) || 0, notes: "" };
  }
  function task(title, dueDate, description, status, assignedStaff) {
    return { id: uid("t"), title, dueDate, description, status, assignedStaff, source: "manual" };
  }
  function documentRecord(name, status, uploadedDate) {
    return { id: uid("d"), name, status, uploadedDate, expirationDate: "", notes: "" };
  }

  /* =========================
     Rendering orchestration
     ========================= */
  function renderAll() {
    populateStaticFilters();
    renderHome();
    renderNavigatorDashboard();
    renderPendingRequests();
    renderReports();
    renderSettings();
    if (selectedParticipantId) renderParticipantDrawer();
  }

  function switchView(view) {
    activeView = view;
    $$(".view").forEach(section => section.classList.remove("active-view"));
    $(`#${view}View`).classList.add("active-view");
    $$(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === view));
    [dom.pageTitle.textContent, dom.pageSubtitle.textContent] = VIEW_META[view];
    dom.sidebar.classList.remove("open");
    if (view === "navigator") renderNavigatorDashboard();
    if (view === "requests") renderPendingRequests();
    if (view === "reports") renderReports();
    if (view === "settings") renderSettings();
  }

  /* =========================
     Home dashboard
     ========================= */
  function renderHome() {
    const participants = getFilteredParticipants();
    renderMetricCards();
    renderParticipantTable(participants);
  }

  function renderMetricCards() {
    const metrics = calculateDashboardMetrics(state.participants);
    const cards = [
      ["Total Participants", metrics.total, "Active participant records", "◎", "var(--primary)", "var(--primary-soft)", ""],
      ["On Track", metrics.onTrack, "Current contact and no critical risk", "✓", "var(--success)", "var(--success-soft)", "on-track"],
      ["Needs Follow-Up", metrics.needsFollowUp, "20–29 days since contact", "!", "var(--warning)", "var(--warning-soft)", "needs-follow-up"],
      ["30+ Days No Contact", metrics.noContact, "Meaningful contact overdue", "⌛", "var(--danger)", "var(--danger-soft)", "no-contact"],
      ["In Follow-Up", metrics.inFollowUp, "Participants in follow-up services", "↻", "var(--info)", "var(--info-soft)", "in-follow-up"],
      ["Active Training", metrics.activeTraining, "ITA or training currently active", "▤", "var(--primary)", "var(--primary-soft)", "training"],
      ["Active WEX", metrics.activeWex, "Work experience currently active", "⚒", "var(--orange)", "var(--orange-soft)", "wex"],
      ["Planned Exits This Month", metrics.exitsThisMonth, "Exit dates in current month", "↗", "var(--gray)", "var(--gray-soft)", "exits-month"]
    ];
    dom.metricCards.innerHTML = cards.map(card => metricCardHtml(...card)).join("");
    $$(".metric-card.clickable", dom.metricCards).forEach(card => card.addEventListener("click", () => applyMetricFilter(card.dataset.metricFilter)));
  }

  function metricCardHtml(label, value, detail, icon, color, soft, filterKey = "") {
    return `<article class="metric-card ${filterKey ? "clickable" : ""}" ${filterKey ? `data-metric-filter="${escapeHtml(filterKey)}"` : ""} style="--metric-color:${color};--metric-soft:${soft}">
      <div class="metric-icon">${icon}</div>
      <div class="metric-label">${escapeHtml(label)}</div>
      <div class="metric-value">${value}</div>
      <div class="metric-detail">${escapeHtml(detail)}</div>
    </article>`;
  }

  function applyMetricFilter(key) {
    clearFilters(false);
    if (key === "on-track") dom.statusFilter.value = "On Track";
    if (key === "needs-follow-up") dom.contactFilter.value = "20-29";
    if (key === "no-contact") dom.contactFilter.value = "31+";
    if (key === "in-follow-up") dom.statusFilter.value = "In Follow-Up";
    if (key === "training") dom.trainingFilter.value = "active";
    if (key === "wex") dom.activityFilter.value = "WEX";
    if (key === "exits-month") dom.exitFilter.value = "month";
    renderHome();
  }

  function renderParticipantTable(participants) {
    const sorted = [...participants].sort(compareParticipants);
    dom.participantCountLabel.textContent = `${sorted.length} participant${sorted.length === 1 ? "" : "s"} shown`;
    dom.emptyParticipantState.classList.toggle("hidden", sorted.length > 0);
    dom.participantTableBody.innerHTML = sorted.map(participant => {
      const days = daysSinceMeaningfulContact(participant);
      const status = deriveParticipantStatus(participant);
      const progress = calculateProgress(participant);
      const barrier = getHighestBarrier(participant);
      const rowClass = contactRowClass(days, status);
      const nextMilestone = getNextMilestone(participant);
      const activeMilestones = participant.milestones.filter(m => m.included !== false);
      return `<tr class="participant-row ${rowClass} ${days > 30 ? "row-flash" : ""}" data-participant-id="${participant.id}">
        <td><div class="participant-name">${escapeHtml(participant.name)}</div><div class="subtext">${escapeHtml(participant.employer || participant.trainingProvider || "No employer/provider")}</div></td>
        <td>${escapeHtml(participant.sid)}</td>
        <td><span class="program-pill">${escapeHtml(participant.program || "Not Set")}</span></td>
        <td>${escapeHtml(participant.careerNavigator)}</td>
        <td><span class="contact-days ${contactTextClass(days)}">${days === null ? "No contact" : `${days} day${days === 1 ? "" : "s"}`}</span></td>
        <td>${statusPill(status)}</td>
        <td><div class="progress-cell"><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div><strong>${progress}%</strong></div></td>
        <td><div class="mini-milestones" title="${activeMilestones.filter(m => m.status === "Complete").length} of ${activeMilestones.length} complete">${activeMilestones.slice(0, 12).map(m => `<span class="mini-dot ${milestoneClass(m.status)}"></span>`).join("")}</div></td>
        <td>${barrier ? severityPill(barrier.severity) : `<span class="small-pill severity-low">None</span>`}</td>
        <td>${escapeHtml(nextMilestone?.name || "All complete")}</td>
        <td>${formatDate(participant.plannedExitDate) || "—"}</td>
      </tr>`;
    }).join("");
    $$(".participant-row", dom.participantTableBody).forEach(row => row.addEventListener("click", () => openParticipantDrawer(row.dataset.participantId)));
  }

  function getFilteredParticipants() {
    const query = dom.globalSearch?.value.trim().toLowerCase() || "";
    return state.participants.filter(participant => {
      const days = daysSinceMeaningfulContact(participant);
      const status = deriveParticipantStatus(participant);
      const searchable = [
        participant.name, participant.sid, participant.employer, participant.trainingProvider, participant.careerNavigator, participant.program,
        ...participant.barriers.map(b => `${b.type} ${b.severity} ${b.status}`),
        ...participant.activities.map(a => `${a.type} ${a.provider} ${a.status}`)
      ].join(" ").toLowerCase();

      if (query && !searchable.includes(query)) return false;
      if (dom.programFilter.value && participant.program !== dom.programFilter.value) return false;
      if (dom.navigatorFilter.value && participant.careerNavigator !== dom.navigatorFilter.value) return false;
      if (dom.statusFilter.value && status !== dom.statusFilter.value) return false;
      if (dom.barrierFilter.value && !participant.barriers.some(b => b.type === dom.barrierFilter.value && b.status !== "Resolved")) return false;
      if (dom.trainingFilter.value === "active" && !hasActiveTraining(participant)) return false;
      if (dom.trainingFilter.value === "none" && hasActiveTraining(participant)) return false;
      if (dom.activityFilter.value && !participant.activities.some(a => a.type === dom.activityFilter.value && ["Active", "Planned", "Paused"].includes(a.status))) return false;
      if (dom.contactFilter.value && !contactRangeMatches(days, dom.contactFilter.value)) return false;
      if (dom.exitFilter.value && !exitFilterMatches(participant.plannedExitDate, dom.exitFilter.value)) return false;
      return true;
    });
  }

  function updateSort(key) {
    if (currentSort.key === key) currentSort.direction = currentSort.direction === "asc" ? "desc" : "asc";
    else currentSort = { key, direction: "asc" };
    renderHome();
  }

  function compareParticipants(a, b) {
    const key = currentSort.key;
    let av;
    let bv;
    if (key === "daysSinceContact") { av = daysSinceMeaningfulContact(a) ?? 9999; bv = daysSinceMeaningfulContact(b) ?? 9999; }
    else if (key === "progress") { av = calculateProgress(a); bv = calculateProgress(b); }
    else if (key === "status") { av = deriveParticipantStatus(a); bv = deriveParticipantStatus(b); }
    else if (key === "barrierLevel") { av = severityRank(getHighestBarrier(a)?.severity); bv = severityRank(getHighestBarrier(b)?.severity); }
    else { av = a[key] || ""; bv = b[key] || ""; }
    const result = typeof av === "number" ? av - bv : String(av).localeCompare(String(bv), undefined, { numeric: true });
    return currentSort.direction === "asc" ? result : -result;
  }

  function clearFilters(render = true) {
    dom.globalSearch.value = "";
    [dom.programFilter, dom.navigatorFilter, dom.statusFilter, dom.barrierFilter, dom.trainingFilter, dom.activityFilter, dom.contactFilter, dom.exitFilter].forEach(element => element.value = "");
    if (render) renderHome();
  }

  /* =========================
     Participant drawer
     ========================= */
  function openParticipantDrawer(id) {
    selectedParticipantId = id;
    selectedDrawerTab = "overview";
    dom.participantDrawer.classList.add("open");
    dom.participantDrawer.setAttribute("aria-hidden", "false");
    dom.participantDrawerBackdrop.classList.remove("hidden");
    switchDrawerTab("overview");
    renderParticipantDrawer();
  }

  function closeParticipantDrawer() {
    dom.participantDrawer.classList.remove("open");
    dom.participantDrawer.setAttribute("aria-hidden", "true");
    dom.participantDrawerBackdrop.classList.add("hidden");
  }

  function switchDrawerTab(tab) {
    selectedDrawerTab = tab;
    $$(".drawer-tab").forEach(button => button.classList.toggle("active", button.dataset.tab === tab));
    $$(".drawer-tab-content").forEach(section => section.classList.remove("active"));
    $(`#drawer${capitalize(tab)}Tab`).classList.add("active");
    renderParticipantDrawer();
  }

  function renderParticipantDrawer() {
    const participant = getSelectedParticipant();
    if (!participant) return;
    dom.drawerParticipantName.textContent = participant.name;
    dom.drawerProgram.textContent = participant.program ? `${participant.program} Program` : "Program Not Set";
    dom.drawerParticipantMeta.textContent = `SID ${participant.sid || "Not entered"} • ${participant.careerNavigator}`;
    if (selectedDrawerTab === "overview") renderParticipantOverview(participant);
    if (selectedDrawerTab === "pathway") renderPathway(participant);
    if (selectedDrawerTab === "contacts") renderContacts(participant);
    if (selectedDrawerTab === "barriers") renderBarriers(participant);
    if (selectedDrawerTab === "tasks") renderTasks(participant);
    if (selectedDrawerTab === "documents") renderDocuments(participant);
  }

  function renderParticipantOverview(participant) {
    const progress = calculateProgress(participant);
    const days = daysSinceMeaningfulContact(participant);
    const status = deriveParticipantStatus(participant);
    const barrier = getHighestBarrier(participant);
    const tasks = getAllTasks(participant);
    const overdueTasks = tasks.filter(t => t.status !== "Completed" && dateDiffFromToday(t.dueDate) < 0);
    const participantRequests = state.requests.filter(request => request.participantId === participant.id);
    const openParticipantRequests = participantRequests.filter(request => OPEN_REQUEST_STATUSES.includes(request.status));
    dom.drawerOverviewTab.innerHTML = `
      <div class="overview-hero">
        <article class="score-card">
          <div class="circular-progress" style="--score:${progress}">
            <div class="circular-progress-content"><div class="circular-progress-value">${progress}%</div><div class="circular-progress-label">OVERALL PROGRESS</div></div>
          </div>
          <div style="margin-top:12px">${statusPill(status)}</div>
        </article>
        <div class="info-grid">
          ${infoCard("Days Since Meaningful Contact", days === null ? "No contact logged" : `${days} days`)}
          ${infoCard("Planned Exit", formatDate(participant.plannedExitDate) || "Not set")}
          ${infoCard("Highest Barrier", barrier ? `${barrier.type} • ${barrier.severity}` : "None")}
          ${infoCard("Employment", participant.employmentStatus)}
          ${infoCard("Exit Reason", participant.exitReason || "Not entered")}
          ${infoCard("Training Provider", participant.trainingProvider || "None")}
          ${infoCard("Open / Overdue Tasks", `${tasks.filter(t => t.status !== "Completed").length} / ${overdueTasks.length}`)}
          ${infoCard("Open Approval Requests", openParticipantRequests.length)}
        </div>
      </div>

      <div class="section-block">
        <div class="section-title-row"><h3>Participant Information</h3><div class="panel-actions"><button class="secondary-btn" data-action="add-request">Add Request</button><button class="secondary-btn" data-action="edit-participant">Edit</button></div></div>
        <div class="info-grid">
          ${infoCard("Phone", participant.phone || "Not entered")}
          ${infoCard("Email", participant.email || "Not entered")}
          ${infoCard("Enrollment Date", formatDate(participant.enrollmentDate) || "Not entered")}
          ${infoCard("Employer", participant.employer || "None")}
          ${infoCard("Credential", participant.credentialEarned ? "Earned" : "Not yet earned")}
          ${infoCard("Current Status", status)}
        </div>
      </div>

      <div class="section-block">
        <div class="section-title-row"><h3>Current Activities</h3><button class="secondary-btn" data-action="add-activity">Add Activity</button></div>
        <div class="activity-grid">${participant.activities.length ? participant.activities.map(activityCardHtml).join("") : emptyMiniState("No activities recorded")}</div>
      </div>

      <div class="section-block">
        <div class="section-title-row"><h3>Progress Summary</h3><div class="panel-actions"><button class="secondary-btn" data-action="copy-summary">Copy Summary</button><button class="secondary-btn" data-action="case-note">Create Case Note Draft</button></div></div>
        <div class="generated-text">${escapeHtml(generateParticipantSummary(participant))}</div>
      </div>`;

    bindDrawerActions(dom.drawerOverviewTab, participant);
    $$("[data-activity-id]", dom.drawerOverviewTab).forEach(card => card.addEventListener("click", () => openActivityForm(participant, card.dataset.activityId)));
  }

  function renderPathway(participant) {
    const included = participant.milestones.filter(m => m.included !== false);
    dom.drawerPathwayTab.innerHTML = `
      <div class="pathway-actions">
        <button class="primary-btn" data-action="add-milestone">Add Milestone</button>
        ${participant.program ? `<button class="secondary-btn" data-action="apply-template">Apply ${escapeHtml(participant.program)} Template</button>` : `<span class="small-pill">Set the program before applying a standard template</span>`}
        <button class="secondary-btn" data-action="edit-participant">Edit Participant</button>
      </div>
      <p>Drag milestones to reorder. Select a milestone to update status, dates, notes, staff, and documents.</p>
      <div class="timeline-wrap"><div class="timeline" id="participantTimeline">
        ${included.map((milestone, index) => timelineNodeHtml(milestone, index)).join("") || emptyMiniState("No milestones are included")}
      </div></div>
      <section class="panel" style="margin:0">
        <div class="panel-heading"><div><h2>Excluded Milestones</h2><p>Excluded items do not affect participant progress.</p></div></div>
        <div class="stack-list">${participant.milestones.filter(m => m.included === false).map(m => `<div class="stack-item"><div><div class="stack-item-title">${escapeHtml(m.name)}</div><div class="stack-item-meta">Excluded</div></div><button class="secondary-btn" data-restore-milestone="${m.id}">Restore</button></div>`).join("") || emptyMiniState("No excluded milestones")}</div>
      </section>`;

    bindDrawerActions(dom.drawerPathwayTab, participant);
    $$(".timeline-node", dom.drawerPathwayTab).forEach(node => {
      node.addEventListener("click", event => { if (!node.classList.contains("dragging")) openMilestoneForm(participant, node.dataset.milestoneId); });
      node.addEventListener("dragstart", handleMilestoneDragStart);
      node.addEventListener("dragover", handleMilestoneDragOver);
      node.addEventListener("dragleave", () => node.classList.remove("drag-over"));
      node.addEventListener("drop", event => handleMilestoneDrop(event, participant));
      node.addEventListener("dragend", () => $$(".timeline-node").forEach(n => n.classList.remove("dragging", "drag-over")));
    });
    $$('[data-restore-milestone]', dom.drawerPathwayTab).forEach(button => button.addEventListener("click", () => {
      const milestone = participant.milestones.find(m => m.id === button.dataset.restoreMilestone);
      if (milestone) { milestone.included = true; saveAndRefresh("Milestone restored"); }
    }));
  }

  function renderContacts(participant) {
    const contacts = [...participant.contacts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const days = daysSinceMeaningfulContact(participant);
    dom.drawerContactsTab.innerHTML = `
      <div class="section-title-row"><div><h3>Contact Log</h3><p>${days === null ? "No meaningful contact has been logged." : `${days} days since the last meaningful contact.`}</p></div><button class="primary-btn" data-action="add-contact">Log Contact</button></div>
      <div class="record-list">${contacts.length ? contacts.map(contactCardHtml).join("") : emptyMiniState("No contacts recorded")}</div>`;
    bindDrawerActions(dom.drawerContactsTab, participant);
    $$('[data-edit-contact]', dom.drawerContactsTab).forEach(button => button.addEventListener("click", () => openContactForm(participant, button.dataset.editContact)));
    $$('[data-delete-contact]', dom.drawerContactsTab).forEach(button => button.addEventListener("click", () => deleteRecord(participant.contacts, button.dataset.deleteContact, "Contact deleted")));
  }

  function renderBarriers(participant) {
    const barriers = [...participant.barriers].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
    dom.drawerBarriersTab.innerHTML = `
      <div class="section-title-row"><div><h3>Barrier Tracking</h3><p>Track severity, status, actions, resources, and outcomes.</p></div><button class="primary-btn" data-action="add-barrier">Add Barrier</button></div>
      <div class="record-list">${barriers.length ? barriers.map(barrierCardHtml).join("") : emptyMiniState("No barriers recorded")}</div>`;
    bindDrawerActions(dom.drawerBarriersTab, participant);
    $$('[data-edit-barrier]', dom.drawerBarriersTab).forEach(button => button.addEventListener("click", () => openBarrierForm(participant, button.dataset.editBarrier)));
    $$('[data-delete-barrier]', dom.drawerBarriersTab).forEach(button => button.addEventListener("click", () => deleteRecord(participant.barriers, button.dataset.deleteBarrier, "Barrier deleted")));
  }

  function renderTasks(participant) {
    const tasks = getAllTasks(participant).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    dom.drawerTasksTab.innerHTML = `
      <div class="section-title-row"><div><h3>Tasks and Reminders</h3><p>Automatic reminders are generated from participant dates, activities, and compliance rules.</p></div><button class="primary-btn" data-action="add-task">Add Task</button></div>
      <div class="record-list">${tasks.length ? tasks.map(taskCardHtml).join("") : emptyMiniState("No open tasks")}</div>`;
    bindDrawerActions(dom.drawerTasksTab, participant);
    $$('[data-toggle-task]', dom.drawerTasksTab).forEach(button => button.addEventListener("click", () => toggleTask(participant, button.dataset.toggleTask, button.dataset.generated === "true")));
    $$('[data-edit-task]', dom.drawerTasksTab).forEach(button => button.addEventListener("click", () => openTaskForm(participant, button.dataset.editTask)));
    $$('[data-delete-task]', dom.drawerTasksTab).forEach(button => button.addEventListener("click", () => deleteRecord(participant.tasks, button.dataset.deleteTask, "Task deleted")));
  }

  function renderDocuments(participant) {
    dom.drawerDocumentsTab.innerHTML = `
      <div class="section-title-row"><div><h3>Documents</h3><p>Track required, missing, complete, and expiring documents.</p></div><button class="primary-btn" data-action="add-document">Add Document</button></div>
      <div class="record-list">${participant.documents.length ? participant.documents.map(documentCardHtml).join("") : emptyMiniState("No documents recorded")}</div>`;
    bindDrawerActions(dom.drawerDocumentsTab, participant);
    $$('[data-edit-document]', dom.drawerDocumentsTab).forEach(button => button.addEventListener("click", () => openDocumentForm(participant, button.dataset.editDocument)));
    $$('[data-delete-document]', dom.drawerDocumentsTab).forEach(button => button.addEventListener("click", () => deleteRecord(participant.documents, button.dataset.deleteDocument, "Document deleted")));
  }

  function bindDrawerActions(root, participant) {
    $$('[data-action="edit-participant"]', root).forEach(button => button.addEventListener("click", () => openParticipantForm(participant.id)));
    $$('[data-action="add-activity"]', root).forEach(button => button.addEventListener("click", () => openActivityForm(participant)));
    $$('[data-action="copy-summary"]', root).forEach(button => button.addEventListener("click", () => copyText(generateParticipantSummary(participant), "Summary copied")));
    $$('[data-action="case-note"]', root).forEach(button => button.addEventListener("click", () => openCaseNoteDraft(participant)));
    $$('[data-action="add-milestone"]', root).forEach(button => button.addEventListener("click", () => openMilestoneForm(participant)));
    $$('[data-action="apply-template"]', root).forEach(button => button.addEventListener("click", () => applyTemplateToParticipant(participant)));
    $$('[data-action="add-contact"]', root).forEach(button => button.addEventListener("click", () => openContactForm(participant)));
    $$('[data-action="add-barrier"]', root).forEach(button => button.addEventListener("click", () => openBarrierForm(participant)));
    $$('[data-action="add-task"]', root).forEach(button => button.addEventListener("click", () => openTaskForm(participant)));
    $$('[data-action="add-document"]', root).forEach(button => button.addEventListener("click", () => openDocumentForm(participant)));
    $$('[data-action="add-request"]', root).forEach(button => button.addEventListener("click", () => openRequestForm(null, participant.id)));
  }

  /* =========================
     Career Navigator dashboard
     ========================= */
  function renderNavigatorDashboard() {
    const select = $("#navigatorDashboardSelect");
    const navigators = getNavigators();
    const previous = select.value || state.settings.defaultNavigator || navigators[0] || "";
    select.innerHTML = navigators.map(name => `<option value="${escapeAttr(name)}">${escapeHtml(name)}</option>`).join("");
    if (navigators.includes(previous)) select.value = previous;
    const navigator = select.value;
    const participants = state.participants.filter(p => p.careerNavigator === navigator);
    const avgProgress = average(participants.map(calculateProgress));
    const avgDays = average(participants.map(daysSinceMeaningfulContact).filter(v => v !== null));
    const overdue = participants.filter(p => (daysSinceMeaningfulContact(p) ?? 999) >= 30).length;
    const upcomingExits = participants.filter(p => isWithinDays(p.plannedExitDate, 30)).length;
    const criticalBarriers = participants.filter(p => p.barriers.some(b => b.severity === "Critical" && b.status !== "Resolved")).length;
    const activeWex = participants.filter(hasActiveWex).length;
    const activeIta = participants.filter(hasActiveTraining).length;
    const supportiveNeeds = participants.filter(p => p.barriers.some(b => ["Transportation", "Housing", "Childcare", "Financial", "Food", "Technology"].includes(b.type) && b.status !== "Resolved")).length;

    $("#navigatorMetricCards").innerHTML = [
      ["Caseload", participants.length, "Assigned participants", "◎", "var(--primary)", "var(--primary-soft)"],
      ["Participants Overdue", overdue, "30+ days since meaningful contact", "⌛", "var(--danger)", "var(--danger-soft)"],
      ["Upcoming Exits", upcomingExits, "Within 30 days", "↗", "var(--warning)", "var(--warning-soft)"],
      ["Average Progress", `${avgProgress}%`, "Caseload average", "◔", "var(--success)", "var(--success-soft)"],
      ["Current WEX", activeWex, "Active placements", "⚒", "var(--orange)", "var(--orange-soft)"],
      ["Current ITA / Training", activeIta, "Active training services", "▤", "var(--info)", "var(--info-soft)"],
      ["Critical Barriers", criticalBarriers, "Critical and unresolved", "!", "var(--danger)", "var(--danger-soft)"],
      ["Supportive Service Needs", supportiveNeeds, `Average ${avgDays} days since contact`, "+", "var(--gray)", "var(--gray-soft)"]
    ].map(card => metricCardHtml(...card)).join("");

    const actionQueue = participants.flatMap(p => getAllTasks(p).filter(t => t.status !== "Completed").map(t => ({ ...t, participant: p })))
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate))).slice(0, 12);
    $("#navigatorActionQueue").innerHTML = actionQueue.length ? actionQueue.map(item => stackItemHtml(item.title, `${item.participant.name} • Due ${formatDate(item.dueDate)}`, dateDiffFromToday(item.dueDate) < 0 ? "Overdue" : item.source === "automatic" ? "Automatic" : "Open", item.participant.id)).join("") : emptyMiniState("No open tasks");

    const upcoming = participants.flatMap(p => {
      const rows = [];
      if (isWithinDays(p.plannedExitDate, 45)) rows.push({ title: "Planned Exit", date: p.plannedExitDate, participant: p });
      p.contacts.filter(c => isWithinDays(c.nextContactDate, 30)).forEach(c => rows.push({ title: "Next Contact", date: c.nextContactDate, participant: p }));
      p.activities.filter(a => a.type === "WEX" && isWithinDays(a.startDate, 30)).forEach(a => rows.push({ title: "WEX Start", date: a.startDate, participant: p }));
      return rows;
    }).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 12);
    $("#navigatorUpcoming").innerHTML = upcoming.length ? upcoming.map(item => stackItemHtml(item.title, `${item.participant.name} • ${formatDate(item.date)}`, "Upcoming", item.participant.id)).join("") : emptyMiniState("No upcoming events");

    $("#navigatorCaseload").innerHTML = participants.length ? participants.map(personCardHtml).join("") : emptyMiniState("No participants assigned");
    $$('[data-open-participant]', $("#navigatorView")).forEach(element => element.addEventListener("click", () => openParticipantDrawer(element.dataset.openParticipant)));
  }

  /* =========================
     Pending request dashboard
     ========================= */
  function renderPendingRequests() {
    const filtered = getFilteredRequests().sort(compareRequests);
    const openRequests = state.requests.filter(request => OPEN_REQUEST_STATUSES.includes(request.status));
    const overdue = openRequests.filter(request => request.neededByDate && dateDiffFromToday(request.neededByDate) < 0).length;
    const dueSoon = openRequests.filter(request => request.neededByDate && dateDiffFromToday(request.neededByDate) >= 0 && dateDiffFromToday(request.neededByDate) <= 7).length;
    const approvedThisMonth = state.requests.filter(request => request.status === "Approved" && isThisMonth(request.decisionDate)).length;
    const averageAge = openRequests.length ? Math.round(average(openRequests.map(requestAgeDays))) : 0;

    dom.requestMetricCards.innerHTML = [
      ["Open Requests", openRequests.length, "Awaiting a final decision", "▣", "var(--primary)", "var(--primary-soft)"],
      ["Pending Review", openRequests.filter(r => r.status === "Pending Review").length, "Submitted and not yet reviewed", "⌛", "var(--warning)", "var(--warning-soft)"],
      ["Under Review", openRequests.filter(r => r.status === "Under Review").length, "Currently being evaluated", "◉", "var(--info)", "var(--info-soft)"],
      ["Needs Correction", openRequests.filter(r => r.status === "Needs Correction").length, "Returned for missing or incorrect items", "!", "var(--orange)", "var(--orange-soft)"],
      ["Overdue", overdue, "Needed-by date has passed", "⚠", "var(--danger)", "var(--danger-soft)"],
      ["Due Within 7 Days", dueSoon, "Open requests approaching deadline", "◷", "var(--warning)", "var(--warning-soft)"],
      ["Approved This Month", approvedThisMonth, "Final approvals recorded this month", "✓", "var(--success)", "var(--success-soft)"],
      ["Average Open Age", `${averageAge} days`, "Average time since submission", "↻", "var(--gray)", "var(--gray-soft)"]
    ].map(card => metricCardHtml(...card)).join("");

    dom.pendingRequestNavCount.textContent = openRequests.length;
    dom.pendingRequestNavCount.classList.toggle("hidden", openRequests.length === 0);
    dom.requestCountLabel.textContent = `${filtered.length} request${filtered.length === 1 ? "" : "s"} shown`;
    dom.emptyRequestState.classList.toggle("hidden", filtered.length > 0);
    $("#requestTable").classList.toggle("hidden", filtered.length === 0);

    dom.requestTableBody.innerHTML = filtered.map(request => {
      const participant = getRequestParticipant(request);
      const dueDiff = request.neededByDate ? dateDiffFromToday(request.neededByDate) : null;
      const isOpen = OPEN_REQUEST_STATUSES.includes(request.status);
      const dueLabel = !request.neededByDate ? "Not entered" : dueDiff < 0 ? `${formatDate(request.neededByDate)} • ${Math.abs(dueDiff)}d overdue` : dueDiff === 0 ? `${formatDate(request.neededByDate)} • Due today` : `${formatDate(request.neededByDate)} • ${dueDiff}d remaining`;
      const rowClass = isOpen && dueDiff !== null && dueDiff < 0 ? "request-overdue-row" : request.status === "Needs Correction" ? "request-correction-row" : "";
      return `<tr class="${rowClass}">
        <td>
          ${participant ? `<button type="button" class="table-link" data-open-request-participant="${participant.id}">${escapeHtml(participant.name)}</button><div class="subtext">SID ${escapeHtml(participant.sid)} • ${escapeHtml(participant.program || "Program Not Set")} • ${escapeHtml(participant.careerNavigator)}</div>` : `<span class="participant-name">Participant unavailable</span><div class="subtext">The linked participant may have been deleted.</div>`}
        </td>
        <td><div class="participant-name">${escapeHtml(request.title)}</div><div class="subtext">${escapeHtml(request.requestType)} • Submitted by ${escapeHtml(request.submittedBy || "Not entered")}</div></td>
        <td>${formatDate(request.submittedDate) || "—"}</td>
        <td><span class="request-due ${isOpen && dueDiff !== null && dueDiff < 0 ? "request-due-overdue" : isOpen && dueDiff !== null && dueDiff <= 7 ? "request-due-soon" : ""}">${escapeHtml(dueLabel)}</span></td>
        <td><div>${request.amount !== "" ? formatCurrency(request.amount) : "No amount"}</div><div class="subtext">${escapeHtml(request.provider || "No provider/payee")}</div></td>
        <td>${requestStatusPill(request.status)}</td>
        <td>${requestPriorityPill(request.priority)}</td>
        <td>${escapeHtml(request.assignedApprover || "Unassigned")}</td>
        <td>${requestAgeDays(request)} day${requestAgeDays(request) === 1 ? "" : "s"}</td>
        <td><div class="request-actions"><button type="button" class="secondary-btn compact-btn" data-edit-request="${request.id}">Edit</button>${isOpen ? `<button type="button" class="primary-btn compact-btn" data-approve-request="${request.id}">Approve</button>` : ""}</div></td>
      </tr>`;
    }).join("");

    $$('[data-open-request-participant]', dom.requestTableBody).forEach(button => button.addEventListener("click", () => openParticipantDrawer(button.dataset.openRequestParticipant)));
    $$('[data-edit-request]', dom.requestTableBody).forEach(button => button.addEventListener("click", () => openRequestForm(button.dataset.editRequest)));
    $$('[data-approve-request]', dom.requestTableBody).forEach(button => button.addEventListener("click", () => approveRequest(button.dataset.approveRequest)));
  }

  function getFilteredRequests() {
    const query = dom.requestSearch.value.trim().toLowerCase();
    const status = dom.requestStatusFilter.value;
    const type = dom.requestTypeFilter.value;
    const navigator = dom.requestNavigatorFilter.value;
    const priority = dom.requestPriorityFilter.value;
    const due = dom.requestDueFilter.value;

    return state.requests.filter(request => {
      const participant = getRequestParticipant(request);
      const searchable = [
        participant?.name, participant?.sid, participant?.program, participant?.careerNavigator,
        request.title, request.requestType, request.provider, request.submittedBy, request.assignedApprover,
        request.requestNotes, request.reviewerNotes, ...(request.documents || [])
      ].join(" ").toLowerCase();
      if (query && !searchable.includes(query)) return false;
      if (status === "open" && !OPEN_REQUEST_STATUSES.includes(request.status)) return false;
      if (status && status !== "open" && request.status !== status) return false;
      if (type && request.requestType !== type) return false;
      if (navigator && participant?.careerNavigator !== navigator && request.submittedBy !== navigator) return false;
      if (priority && request.priority !== priority) return false;
      if (due === "none" && request.neededByDate) return false;
      if (due === "overdue" && (!request.neededByDate || dateDiffFromToday(request.neededByDate) >= 0 || !OPEN_REQUEST_STATUSES.includes(request.status))) return false;
      if (["7", "30"].includes(due)) {
        const days = request.neededByDate ? dateDiffFromToday(request.neededByDate) : null;
        if (days === null || days < 0 || days > Number(due) || !OPEN_REQUEST_STATUSES.includes(request.status)) return false;
      }
      return true;
    });
  }

  function compareRequests(a, b) {
    const statusOrder = { "Needs Correction": 0, "Pending Review": 1, "Under Review": 2, Approved: 3, Denied: 4, Withdrawn: 5 };
    const statusResult = (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9);
    if (statusResult !== 0) return statusResult;
    const aDue = a.neededByDate || "9999-12-31";
    const bDue = b.neededByDate || "9999-12-31";
    const dueResult = aDue.localeCompare(bDue);
    return dueResult !== 0 ? dueResult : String(b.submittedDate).localeCompare(String(a.submittedDate));
  }

  function getRequestParticipant(request) {
    return state.participants.find(participant => participant.id === request.participantId) || null;
  }

  function requestAgeDays(request) {
    const submitted = parseDate(request.submittedDate);
    const today = parseDate(todayISO());
    return submitted && today ? Math.max(0, Math.floor((today - submitted) / MS_PER_DAY)) : 0;
  }

  function requestStatusPill(status) {
    const classes = {
      "Pending Review": "request-pending", "Under Review": "request-review", "Needs Correction": "request-correction",
      Approved: "request-approved", Denied: "request-denied", Withdrawn: "request-withdrawn"
    };
    return `<span class="small-pill ${classes[status] || "request-withdrawn"}">${escapeHtml(status)}</span>`;
  }

  function requestPriorityPill(priority) {
    const classes = { Routine: "priority-routine", High: "priority-high", Urgent: "priority-urgent" };
    return `<span class="small-pill ${classes[priority] || "priority-routine"}">${escapeHtml(priority)}</span>`;
  }

  function approveRequest(requestId) {
    const request = state.requests.find(item => item.id === requestId);
    if (!request || !window.confirm(`Approve ${request.title}?`)) return;
    request.status = "Approved";
    request.decisionDate = todayISO();
    request.updatedAt = new Date().toISOString();
    saveAndRefresh("Request approved");
  }

  /* =========================
     Reports
     ========================= */
  function renderReports() {
    reportRows = state.participants.filter(participant => {
      const navigator = $("#reportNavigator").value;
      const program = $("#reportProgram").value;
      const barrier = $("#reportBarrier").value;
      const provider = $("#reportProvider").value;
      const status = $("#reportStatus").value;
      const milestone = $("#reportMilestone").value;
      if (navigator && participant.careerNavigator !== navigator) return false;
      if (program && participant.program !== program) return false;
      if (barrier && !participant.barriers.some(b => b.type === barrier)) return false;
      if (provider && participant.trainingProvider !== provider && !participant.activities.some(a => a.provider === provider)) return false;
      if (status && deriveParticipantStatus(participant) !== status) return false;
      if (milestone && !participant.milestones.some(m => m.name === milestone && m.status === "Complete")) return false;
      return true;
    });
    $("#reportResultCount").textContent = `${reportRows.length} record${reportRows.length === 1 ? "" : "s"}`;
    $("#reportTableBody").innerHTML = reportRows.map(participant => {
      const barrier = getHighestBarrier(participant);
      return `<tr><td>${escapeHtml(participant.name)}</td><td>${escapeHtml(participant.sid)}</td><td>${escapeHtml(participant.program || "Not Set")}</td><td>${escapeHtml(participant.careerNavigator)}</td><td>${escapeHtml(deriveParticipantStatus(participant))}</td><td>${calculateProgress(participant)}%</td><td>${daysSinceMeaningfulContact(participant) ?? "No contact"}</td><td>${escapeHtml(barrier ? `${barrier.type} (${barrier.severity})` : "None")}</td><td>${escapeHtml(participant.trainingProvider || "")}</td><td>${formatDate(participant.plannedExitDate) || ""}</td></tr>`;
    }).join("");
  }

  /* =========================
     Settings and templates
     ========================= */
  function renderSettings() {
    $("#darkModeToggle").checked = state.settings.darkMode;
    $("#flashOverdueToggle").checked = state.settings.flashOverdue;
    $("#organizationNameInput").value = state.settings.organizationName;
    const defaultSelect = $("#defaultNavigatorSelect");
    defaultSelect.innerHTML = `<option value="">None</option>${getNavigators().map(name => `<option value="${escapeAttr(name)}">${escapeHtml(name)}</option>`).join("")}`;
    defaultSelect.value = state.settings.defaultNavigator || "";
    $("#templateTabs").innerHTML = PROGRAMS.map(program => `<button class="template-tab ${program === activeTemplateProgram ? "active" : ""}" data-template-program="${program}">${program}</button>`).join("");
    $$('[data-template-program]').forEach(button => button.addEventListener("click", () => { activeTemplateProgram = button.dataset.templateProgram; renderSettings(); }));
    renderTemplateEditor();
  }

  function renderTemplateEditor() {
    const template = state.templates[activeTemplateProgram] || [];
    $("#templateEditor").innerHTML = template.map((item, index) => `<div class="template-row" draggable="true" data-template-id="${item.id}">
      <span class="drag-handle">⋮⋮</span>
      <input data-template-name="${item.id}" value="${escapeAttr(item.name)}" aria-label="Milestone name" />
      <select data-template-included="${item.id}"><option value="true" ${item.included !== false ? "selected" : ""}>Included</option><option value="false" ${item.included === false ? "selected" : ""}>Excluded</option></select>
      <button class="danger-btn" data-delete-template="${item.id}" type="button">Delete</button>
    </div>`).join("");
    $$('[data-delete-template]').forEach(button => button.addEventListener("click", () => {
      state.templates[activeTemplateProgram] = state.templates[activeTemplateProgram].filter(item => item.id !== button.dataset.deleteTemplate);
      renderTemplateEditor();
    }));
    $$(".template-row").forEach(row => {
      row.addEventListener("dragstart", () => row.classList.add("dragging"));
      row.addEventListener("dragend", () => row.classList.remove("dragging"));
      row.addEventListener("dragover", event => event.preventDefault());
      row.addEventListener("drop", event => {
        event.preventDefault();
        const dragging = $(".template-row.dragging");
        if (!dragging || dragging === row) return;
        const list = state.templates[activeTemplateProgram];
        const from = list.findIndex(item => item.id === dragging.dataset.templateId);
        const to = list.findIndex(item => item.id === row.dataset.templateId);
        list.splice(to, 0, list.splice(from, 1)[0]);
        renderTemplateEditor();
      });
    });
  }

  function saveSettingsFromForm() {
    state.settings.darkMode = $("#darkModeToggle").checked;
    state.settings.flashOverdue = $("#flashOverdueToggle").checked;
    state.settings.organizationName = $("#organizationNameInput").value.trim() || "Workforce Program";
    state.settings.defaultNavigator = $("#defaultNavigatorSelect").value;
    saveState();
    applySettings();
    showToast("Settings saved", "success");
  }

  function addTemplateMilestone() {
    state.templates[activeTemplateProgram].push({ id: uid("tm"), name: "New Milestone", included: true, order: state.templates[activeTemplateProgram].length });
    renderTemplateEditor();
  }

  function saveTemplateEditor() {
    state.templates[activeTemplateProgram] = state.templates[activeTemplateProgram].map((item, index) => ({
      ...item,
      name: $(`[data-template-name="${item.id}"]`).value.trim() || `Milestone ${index + 1}`,
      included: $(`[data-template-included="${item.id}"]`).value === "true",
      order: index
    }));
    saveState();
    showToast(`${activeTemplateProgram} template saved`, "success");
  }

  /* =========================
     Modal system and forms
     ========================= */
  function openModal({ title, body, saveLabel = "Save", onSubmit }) {
    dom.modalTitle.textContent = title;
    dom.modalBody.innerHTML = body;
    dom.modalSaveBtn.textContent = saveLabel;
    modalSubmitHandler = onSubmit;
    dom.modalBackdrop.classList.remove("hidden");
    setTimeout(() => $("input, select, textarea", dom.modalBody)?.focus(), 20);
  }

  function closeModal() {
    dom.modalBackdrop.classList.add("hidden");
    dom.modalBody.innerHTML = "";
    modalSubmitHandler = null;
    dom.modalForm.reset();
  }

  function handleModalSubmit(event) {
    event.preventDefault();
    if (typeof modalSubmitHandler === "function") modalSubmitHandler(new FormData(dom.modalForm));
  }

  function openQuickAddParticipantForm() {
    const defaultNavigator = state.settings.defaultNavigator || getNavigators()[0] || "Unassigned";
    const optionCards = QUICK_ACTIVITY_OPTIONS.map(option => `
      <label class="quick-activity-card">
        <input type="checkbox" name="plannedActivities" value="${escapeHtml(option.type)}" />
        <span class="quick-activity-icon" aria-hidden="true">${option.icon}</span>
        <span class="quick-activity-copy">
          <strong>${escapeHtml(option.type)}</strong>
          <small>${escapeHtml(option.description)}</small>
        </span>
        <span class="quick-activity-check" aria-hidden="true">✓</span>
      </label>`).join("");

    openModal({
      title: "Quick Add Participant",
      saveLabel: "Create Participant",
      body: `<div class="quick-add-intro">
          <div class="quick-add-badge">Fast setup</div>
          <h3>Create the pathway now. Complete the details later.</h3>
          <p>Enter only the participant's name and SID, then choose the activities planned for the participant. The selected activities will be added as planned activities and placed on the career pathway.</p>
        </div>
        <div class="form-grid quick-add-fields">
          ${field("Participant Name", "name", "text", "", true)}
          ${field("SID", "sid", "text", "", true)}
        </div>
        <div class="quick-activity-heading">
          <div><h3>Planned Activities</h3><p>Select at least one. You may select all 10.</p></div>
          <span id="quickActivityCount" class="selection-counter">0 selected</span>
        </div>
        <div class="quick-activity-grid">${optionCards}</div>
        <p class="quick-add-footnote">The new profile will also include Enrollment, Eligibility Complete, and ISS/IEP Developed as starting milestones.</p>`,
      onSubmit: form => {
        const name = clean(form.get("name"));
        const sid = clean(form.get("sid"));
        const selectedActivities = form.getAll("plannedActivities").map(clean).filter(type => ACTIVITY_TYPES.includes(type)).slice(0, 10);
        if (!selectedActivities.length) {
          showToast("Select at least one planned activity", "error");
          return;
        }
        if (state.participants.some(participant => participant.sid && participant.sid.toLowerCase() === sid.toLowerCase())) {
          showToast(`SID ${sid} is already in the participant list`, "error");
          return;
        }
        const participant = normalizeParticipant({
          id: uid("p"),
          name,
          sid,
          program: "",
          careerNavigator: defaultNavigator,
          enrollmentDate: "",
          notes: "Profile created with Quick Add. Complete participant details, dates, providers, documents, and activity information from the participant dashboard.",
          activities: selectedActivities.map(type => activity(type, "Planned", "", "", "", 0)),
          milestones: createQuickAddMilestones(selectedActivities)
        });
        state.participants.push(participant);
        closeModal();
        saveState();
        renderAll();
        showToast(`${participant.name} added with ${selectedActivities.length} planned activit${selectedActivities.length === 1 ? "y" : "ies"}`, "success");
        openParticipantDrawer(participant.id);
      }
    });

    const activityInputs = $$('input[name="plannedActivities"]', dom.modalBody);
    const counter = $("#quickActivityCount", dom.modalBody);
    const updateSelectionCount = () => {
      const selected = activityInputs.filter(input => input.checked).length;
      counter.textContent = `${selected} selected`;
      counter.classList.toggle("has-selection", selected > 0);
    };
    activityInputs.forEach(input => input.addEventListener("change", updateSelectionCount));
  }

  function createQuickAddMilestones(selectedActivities) {
    const foundationalMilestones = ["Enrollment", "Eligibility Complete", "ISS/IEP Developed"];
    const activityMilestones = selectedActivities.map(type => QUICK_ACTIVITY_MILESTONE_NAMES[type] || type);
    const names = [...new Set([...foundationalMilestones, ...activityMilestones])];
    return names.map(name => ({
      id: uid("m"),
      name,
      status: "Not Started",
      included: true,
      targetDate: "",
      completionDate: "",
      notes: "",
      assignedStaff: "",
      documents: []
    }));
  }

  function openParticipantForm(participantId = null) {
    const participant = participantId ? state.participants.find(p => p.id === participantId) : null;
    const defaultNavigator = participant?.careerNavigator || state.settings.defaultNavigator || getNavigators()[0] || "";
    openModal({
      title: participant ? "Edit Participant" : "Add Participant",
      saveLabel: participant ? "Save Changes" : "Add Participant",
      body: `<div class="form-grid">
        ${field("Participant Name", "name", "text", participant?.name || "", true)}
        ${field("SID", "sid", "text", participant?.sid || "", true)}
        ${selectField("Program", "program", PROGRAMS, participant?.program || "Adult")}
        ${field("Career Navigator", "careerNavigator", "text", defaultNavigator, true)}
        ${field("Phone", "phone", "tel", participant?.phone || "")}
        ${field("Email", "email", "email", participant?.email || "")}
        ${field("Enrollment Date", "enrollmentDate", "date", participant?.enrollmentDate || todayISO())}
        ${field("Planned Exit Date", "plannedExitDate", "date", participant?.plannedExitDate || "")}
        ${field("Employer", "employer", "text", participant?.employer || "")}
        ${field("Training Provider", "trainingProvider", "text", participant?.trainingProvider || "")}
        ${selectField("Employment Status", "employmentStatus", ["Not Employed", "Employed", "Student", "Self-Employed", "Unknown"], participant?.employmentStatus || "Not Employed")}
        ${selectField("Exit Reason", "exitReason", ["", "Entered Employment", "Entered Education/Training", "Completed Program", "Relocated", "Lost Contact", "Voluntary Withdrawal", "Other"], participant?.exitReason || "")}
        <label class="checkbox-row"><input type="checkbox" name="credentialEarned" ${participant?.credentialEarned ? "checked" : ""}/> Credential earned</label>
        <label class="full-span">General Notes<textarea name="notes">${escapeHtml(participant?.notes || "")}</textarea></label>
      </div>`,
      onSubmit: form => {
        const program = form.get("program");
        if (participant) {
          Object.assign(participant, {
            name: clean(form.get("name")), sid: clean(form.get("sid")), program, careerNavigator: clean(form.get("careerNavigator")), phone: clean(form.get("phone")), email: clean(form.get("email")), enrollmentDate: clean(form.get("enrollmentDate")), plannedExitDate: clean(form.get("plannedExitDate")), employer: clean(form.get("employer")), trainingProvider: clean(form.get("trainingProvider")), employmentStatus: clean(form.get("employmentStatus")), exitReason: clean(form.get("exitReason")), credentialEarned: form.get("credentialEarned") === "on", notes: clean(form.get("notes"))
          });
        } else {
          state.participants.push(normalizeParticipant({
            id: uid("p"), name: clean(form.get("name")), sid: clean(form.get("sid")), program, careerNavigator: clean(form.get("careerNavigator")), phone: clean(form.get("phone")), email: clean(form.get("email")), enrollmentDate: clean(form.get("enrollmentDate")), plannedExitDate: clean(form.get("plannedExitDate")), employer: clean(form.get("employer")), trainingProvider: clean(form.get("trainingProvider")), employmentStatus: clean(form.get("employmentStatus")), exitReason: clean(form.get("exitReason")), credentialEarned: form.get("credentialEarned") === "on", notes: clean(form.get("notes")), milestones: createMilestonesFromTemplate(program)
          }));
        }
        closeModal();
        saveAndRefresh(participant ? "Participant updated" : "Participant added");
      }
    });
  }

  function openQuickContactForm() {
    if (!state.participants.length) return showToast("Add a participant first", "error");
    openParticipantSelector("Log Contact", "Continue", participant => openContactForm(participant));
  }

  function openQuickTaskForm() {
    if (!state.participants.length) return showToast("Add a participant first", "error");
    openParticipantSelector("Add Task", "Continue", participant => openTaskForm(participant));
  }

  function openParticipantSelector(title, saveLabel, callback) {
    openModal({
      title,
      saveLabel,
      body: `<label>Participant<select name="participantId" required>${state.participants.sort((a, b) => a.name.localeCompare(b.name)).map(p => `<option value="${p.id}">${escapeHtml(p.name)} • ${escapeHtml(p.sid)}</option>`).join("")}</select></label>`,
      onSubmit: form => {
        const participant = state.participants.find(p => p.id === form.get("participantId"));
        closeModal();
        if (participant) callback(participant);
      }
    });
  }

  function openRequestForm(requestId = null, preselectedParticipantId = "") {
    if (!state.participants.length) return showToast("Add a participant before creating a request", "error");
    const request = requestId ? state.requests.find(item => item.id === requestId) : null;
    const selectedParticipant = request?.participantId || preselectedParticipantId || state.participants[0].id;
    const participantOptions = [...state.participants].sort((a, b) => a.name.localeCompare(b.name)).map(participant => `<option value="${participant.id}" ${participant.id === selectedParticipant ? "selected" : ""}>${escapeHtml(participant.name)} • ${escapeHtml(participant.sid)} • ${escapeHtml(participant.program || "Program Not Set")}</option>`).join("");
    const defaultNavigator = request?.submittedBy || getRequestParticipant(request || { participantId: selectedParticipant })?.careerNavigator || state.settings.defaultNavigator || "";

    openModal({
      title: request ? "Edit Approval Request" : "Add Approval Request",
      saveLabel: request ? "Save Request" : "Submit Request",
      body: `<div class="form-grid">
        <label class="full-span">Participant<select name="participantId" required>${participantOptions}</select></label>
        ${selectField("Request Type", "requestType", REQUEST_TYPES, request?.requestType || "Supportive Service")}
        ${field("Request Title", "title", "text", request?.title || "", true)}
        ${field("Submitted Date", "submittedDate", "date", request?.submittedDate || todayISO(), true)}
        ${field("Needed By Date", "neededByDate", "date", request?.neededByDate || "")}
        ${field("Amount", "amount", "number", request?.amount ?? "", false, "0", "")}
        ${field("Provider / Payee", "provider", "text", request?.provider || "")}
        ${selectField("Priority", "priority", REQUEST_PRIORITIES, request?.priority || "Routine")}
        ${selectField("Status", "status", REQUEST_STATUSES, request?.status || "Pending Review")}
        ${field("Submitted By", "submittedBy", "text", defaultNavigator, true)}
        ${field("Assigned Approver", "assignedApprover", "text", request?.assignedApprover || "")}
        ${field("Decision Date", "decisionDate", "date", request?.decisionDate || "")}
        <label class="full-span">Request Justification / Notes<textarea name="requestNotes" required>${escapeHtml(request?.requestNotes || "")}</textarea></label>
        <label class="full-span">Reviewer Notes / Corrections Needed<textarea name="reviewerNotes">${escapeHtml(request?.reviewerNotes || "")}</textarea></label>
        <label class="full-span">Documents / Links<textarea name="documents" placeholder="Enter one document name or link per line">${escapeHtml((request?.documents || []).join("\n"))}</textarea></label>
      </div>
      <p class="inline-help" style="margin-top:10px">Use “Needs Correction” when the request is returned to the Career Navigator. Approved and denied requests receive a decision date automatically when one is not entered.</p>
      ${request ? `<div style="margin-top:14px"><button type="button" class="danger-btn" id="deleteRequestBtn">Delete Request</button></div>` : ""}`,
      onSubmit: form => {
        const status = clean(form.get("status"));
        let decisionDate = clean(form.get("decisionDate"));
        if (["Approved", "Denied"].includes(status) && !decisionDate) decisionDate = todayISO();
        if (OPEN_REQUEST_STATUSES.includes(status)) decisionDate = "";
        const amountValue = clean(form.get("amount"));
        const record = normalizeRequest({
          ...request,
          id: request?.id || uid("r"),
          participantId: clean(form.get("participantId")),
          requestType: clean(form.get("requestType")),
          title: clean(form.get("title")),
          submittedDate: clean(form.get("submittedDate")),
          neededByDate: clean(form.get("neededByDate")),
          amount: amountValue === "" ? "" : Number(amountValue),
          provider: clean(form.get("provider")),
          priority: clean(form.get("priority")),
          status,
          submittedBy: clean(form.get("submittedBy")),
          assignedApprover: clean(form.get("assignedApprover")),
          decisionDate,
          requestNotes: clean(form.get("requestNotes")),
          reviewerNotes: clean(form.get("reviewerNotes")),
          documents: clean(form.get("documents")).split("\n").map(value => value.trim()).filter(Boolean),
          createdAt: request?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        if (request) Object.assign(request, record); else state.requests.push(record);
        closeModal();
        saveAndRefresh(request ? "Request updated" : "Request submitted");
      }
    });

    if (request) $("#deleteRequestBtn").addEventListener("click", () => {
      if (!window.confirm(`Delete ${request.title}?`)) return;
      state.requests = state.requests.filter(item => item.id !== request.id);
      closeModal();
      saveAndRefresh("Request deleted");
    });
  }

  function openMilestoneForm(participant, milestoneId = null) {
    const milestone = milestoneId ? participant.milestones.find(m => m.id === milestoneId) : null;
    openModal({
      title: milestone ? "Update Milestone" : "Add Milestone",
      saveLabel: milestone ? "Save Milestone" : "Add Milestone",
      body: `<div class="form-grid">
        ${field("Milestone Name", "name", "text", milestone?.name || "", true)}
        ${selectField("Status", "status", MILESTONE_STATUSES, milestone?.status || "Not Started")}
        ${field("Completion Date", "completionDate", "date", milestone?.completionDate || "")}
        ${field("Target Date", "targetDate", "date", milestone?.targetDate || "")}
        ${field("Assigned Staff", "assignedStaff", "text", milestone?.assignedStaff || participant.careerNavigator)}
        <label class="checkbox-row"><input type="checkbox" name="included" ${milestone?.included !== false ? "checked" : ""}/> Include in pathway and progress score</label>
        <label class="full-span">Notes<textarea name="notes">${escapeHtml(milestone?.notes || "")}</textarea></label>
        <label class="full-span">Documents / Links<textarea name="documents" placeholder="Enter one document name or link per line">${escapeHtml((milestone?.documents || []).join("\n"))}</textarea></label>
      </div>${milestone ? `<div style="margin-top:14px"><button type="button" class="danger-btn" id="deleteMilestoneBtn">Delete Milestone</button></div>` : ""}`,
      onSubmit: form => {
        const record = {
          id: milestone?.id || uid("m"), name: clean(form.get("name")), status: clean(form.get("status")), completionDate: clean(form.get("completionDate")), targetDate: clean(form.get("targetDate")), assignedStaff: clean(form.get("assignedStaff")), included: form.get("included") === "on", notes: clean(form.get("notes")), documents: clean(form.get("documents")).split("\n").map(v => v.trim()).filter(Boolean)
        };
        if (record.status === "Complete" && !record.completionDate) record.completionDate = todayISO();
        if (milestone) Object.assign(milestone, record); else participant.milestones.push(record);
        closeModal(); saveAndRefresh(milestone ? "Milestone updated" : "Milestone added");
      }
    });
    if (milestone) $("#deleteMilestoneBtn").addEventListener("click", () => {
      participant.milestones = participant.milestones.filter(m => m.id !== milestone.id);
      closeModal(); saveAndRefresh("Milestone deleted");
    });
  }

  function openContactForm(participant, contactId = null) {
    const record = contactId ? participant.contacts.find(c => c.id === contactId) : null;
    openModal({
      title: record ? "Edit Contact" : "Log Contact",
      saveLabel: record ? "Save Contact" : "Log Contact",
      body: `<div class="form-grid">
        ${field("Date", "date", "date", record?.date || todayISO(), true)}
        ${selectField("Method", "method", CONTACT_METHODS, record?.method || "Phone")}
        ${selectField("Outcome", "outcome", CONTACT_OUTCOMES, record?.outcome || "Successful Contact")}
        ${selectField("Meaningful Contact", "meaningful", ["Yes", "No"], record?.meaningful ? "Yes" : "No")}
        ${field("Next Contact Date", "nextContactDate", "date", record?.nextContactDate || daysFromNowISO(14))}
        ${field("Career Navigator", "careerNavigator", "text", record?.careerNavigator || participant.careerNavigator)}
        <label class="full-span">Discussion Summary<textarea name="summary" required>${escapeHtml(record?.summary || "")}</textarea></label>
        <label class="full-span">Participant Progress<textarea name="progress">${escapeHtml(record?.progress || "")}</textarea></label>
        <label class="full-span">Barriers Discussed<textarea name="barriersDiscussed">${escapeHtml(record?.barriersDiscussed || "")}</textarea></label>
        <label class="full-span">Action Items<textarea name="actionItems">${escapeHtml(record?.actionItems || "")}</textarea></label>
      </div><p class="inline-help" style="margin-top:10px">Only a contact marked “Yes” as meaningful resets the contact timer.</p>`,
      onSubmit: form => {
        const contactRecord = { id: record?.id || uid("c"), date: clean(form.get("date")), method: clean(form.get("method")), outcome: clean(form.get("outcome")), meaningful: form.get("meaningful") === "Yes", summary: clean(form.get("summary")), progress: clean(form.get("progress")), barriersDiscussed: clean(form.get("barriersDiscussed")), actionItems: clean(form.get("actionItems")), nextContactDate: clean(form.get("nextContactDate")), careerNavigator: clean(form.get("careerNavigator")) };
        if (record) Object.assign(record, contactRecord); else participant.contacts.push(contactRecord);
        closeModal(); saveAndRefresh(record ? "Contact updated" : "Contact logged");
      }
    });
  }

  function openBarrierForm(participant, barrierId = null) {
    const record = barrierId ? participant.barriers.find(b => b.id === barrierId) : null;
    openModal({
      title: record ? "Edit Barrier" : "Add Barrier",
      saveLabel: record ? "Save Barrier" : "Add Barrier",
      body: `<div class="form-grid">
        ${selectField("Barrier", "type", BARRIER_TYPES, record?.type || "Transportation")}
        ${selectField("Severity", "severity", BARRIER_SEVERITIES, record?.severity || "Medium")}
        ${selectField("Status", "status", BARRIER_STATUSES, record?.status || "Active")}
        ${field("Date Identified", "dateIdentified", "date", record?.dateIdentified || todayISO())}
        <label class="full-span">Notes<textarea name="notes">${escapeHtml(record?.notes || "")}</textarea></label>
        <label class="full-span">Actions Taken<textarea name="actionsTaken">${escapeHtml(record?.actionsTaken || "")}</textarea></label>
        <label class="full-span">Resources Provided<textarea name="resourcesProvided">${escapeHtml(record?.resourcesProvided || "")}</textarea></label>
        <label class="full-span">Outcome<textarea name="outcome">${escapeHtml(record?.outcome || "")}</textarea></label>
      </div>`,
      onSubmit: form => {
        const barrierRecord = { id: record?.id || uid("b"), type: clean(form.get("type")), severity: clean(form.get("severity")), status: clean(form.get("status")), dateIdentified: clean(form.get("dateIdentified")), notes: clean(form.get("notes")), actionsTaken: clean(form.get("actionsTaken")), resourcesProvided: clean(form.get("resourcesProvided")), outcome: clean(form.get("outcome")) };
        if (record) Object.assign(record, barrierRecord); else participant.barriers.push(barrierRecord);
        closeModal(); saveAndRefresh(record ? "Barrier updated" : "Barrier added");
      }
    });
  }

  function openTaskForm(participant, taskId = null) {
    const record = taskId ? participant.tasks.find(t => t.id === taskId) : null;
    openModal({
      title: record ? "Edit Task" : "Add Task",
      saveLabel: record ? "Save Task" : "Add Task",
      body: `<div class="form-grid">
        ${field("Task", "title", "text", record?.title || "", true)}
        ${field("Due Date", "dueDate", "date", record?.dueDate || daysFromNowISO(7), true)}
        ${selectField("Status", "status", ["Open", "Completed"], record?.status || "Open")}
        ${field("Assigned Staff", "assignedStaff", "text", record?.assignedStaff || participant.careerNavigator)}
        <label class="full-span">Description<textarea name="description">${escapeHtml(record?.description || "")}</textarea></label>
      </div>`,
      onSubmit: form => {
        const taskRecord = { id: record?.id || uid("t"), title: clean(form.get("title")), dueDate: clean(form.get("dueDate")), status: clean(form.get("status")), assignedStaff: clean(form.get("assignedStaff")), description: clean(form.get("description")), source: "manual" };
        if (record) Object.assign(record, taskRecord); else participant.tasks.push(taskRecord);
        closeModal(); saveAndRefresh(record ? "Task updated" : "Task added");
      }
    });
  }

  function openDocumentForm(participant, documentId = null) {
    const record = documentId ? participant.documents.find(d => d.id === documentId) : null;
    openModal({
      title: record ? "Edit Document" : "Add Document",
      saveLabel: record ? "Save Document" : "Add Document",
      body: `<div class="form-grid">
        ${field("Document Name", "name", "text", record?.name || "", true)}
        ${selectField("Status", "status", DOCUMENT_STATUSES, record?.status || "Missing")}
        ${field("Uploaded Date", "uploadedDate", "date", record?.uploadedDate || "")}
        ${field("Expiration Date", "expirationDate", "date", record?.expirationDate || "")}
        <label class="full-span">Notes / Location<textarea name="notes">${escapeHtml(record?.notes || "")}</textarea></label>
      </div>`,
      onSubmit: form => {
        const documentEntry = { id: record?.id || uid("d"), name: clean(form.get("name")), status: clean(form.get("status")), uploadedDate: clean(form.get("uploadedDate")), expirationDate: clean(form.get("expirationDate")), notes: clean(form.get("notes")) };
        if (record) Object.assign(record, documentEntry); else participant.documents.push(documentEntry);
        closeModal(); saveAndRefresh(record ? "Document updated" : "Document added");
      }
    });
  }

  function openActivityForm(participant, activityId = null) {
    const record = activityId ? participant.activities.find(a => a.id === activityId) : null;
    openModal({
      title: record ? "Edit Activity" : "Add Activity",
      saveLabel: record ? "Save Activity" : "Add Activity",
      body: `<div class="form-grid">
        ${selectField("Activity Type", "type", ACTIVITY_TYPES, record?.type || "Career Services")}
        ${selectField("Status", "status", ACTIVITY_STATUSES, record?.status || "Active")}
        ${field("Start Date", "startDate", "date", record?.startDate || todayISO())}
        ${field("End Date", "endDate", "date", record?.endDate || "")}
        ${field("Provider / Employer", "provider", "text", record?.provider || "")}
        ${field("Progress %", "progress", "number", record?.progress ?? 0, false, "0", "100")}
        <label class="full-span">Notes<textarea name="notes">${escapeHtml(record?.notes || "")}</textarea></label>
      </div>${record ? `<div style="margin-top:14px"><button type="button" class="danger-btn" id="deleteActivityBtn">Delete Activity</button></div>` : ""}`,
      onSubmit: form => {
        const activityRecord = { id: record?.id || uid("a"), type: clean(form.get("type")), status: clean(form.get("status")), startDate: clean(form.get("startDate")), endDate: clean(form.get("endDate")), provider: clean(form.get("provider")), progress: clamp(Number(form.get("progress")) || 0, 0, 100), notes: clean(form.get("notes")) };
        if (record) Object.assign(record, activityRecord); else participant.activities.push(activityRecord);
        if (["ITA", "Training"].includes(activityRecord.type) && activityRecord.provider) participant.trainingProvider = activityRecord.provider;
        if (["Employment", "OJT"].includes(activityRecord.type) && activityRecord.provider) participant.employer = activityRecord.provider;
        closeModal(); saveAndRefresh(record ? "Activity updated" : "Activity added");
      }
    });
    if (record) $("#deleteActivityBtn").addEventListener("click", () => {
      participant.activities = participant.activities.filter(a => a.id !== record.id);
      closeModal(); saveAndRefresh("Activity deleted");
    });
  }

  function openCaseNoteDraft(participant) {
    const draft = generateCaseNoteDraft(participant);
    openModal({
      title: "Case Note Draft",
      saveLabel: "Copy Draft",
      body: `<label>Generated Draft<textarea name="draft" style="min-height:320px">${escapeHtml(draft)}</textarea></label>`,
      onSubmit: form => { copyText(clean(form.get("draft")), "Case note draft copied"); closeModal(); }
    });
  }

  /* =========================
     Automatic tasks and scoring
     ========================= */
  function getAllTasks(participant) {
    const generated = generateAutomaticTasks(participant);
    return [...participant.tasks, ...generated];
  }

  function generateAutomaticTasks(participant) {
    const tasks = [];
    const days = daysSinceMeaningfulContact(participant);
    if (days === null || days >= 30) tasks.push(autoTask("30 Day Contact", todayISO(), "Meaningful contact is overdue. Complete outreach and document the result."));
    else if (days >= 20) tasks.push(autoTask("Contact Due Soon", daysFromNowISO(Math.max(0, 29 - days)), `${days} days since meaningful contact. Contact the participant before day 30.`));

    participant.milestones.filter(m => m.included !== false && m.status !== "Complete" && m.status !== "Not Applicable" && m.targetDate).forEach(m => {
      if (dateDiffFromToday(m.targetDate) <= 14) tasks.push(autoTask(`${m.name} Target`, m.targetDate, `Update or complete the ${m.name} milestone.`));
    });

    participant.activities.forEach(activity => {
      if (["ITA", "Training"].includes(activity.type) && activity.status === "Active") tasks.push(autoTask("Training Verification", daysFromNowISO(7), `Verify attendance and progress with ${activity.provider || "the training provider"}.`));
      if (activity.type === "WEX" && activity.status === "Active") {
        const siteVisitDate = addDaysISO(activity.startDate || todayISO(), 30);
        if (dateDiffFromToday(siteVisitDate) <= 21) tasks.push(autoTask("WEX Site Visit", siteVisitDate, `Complete and document a site visit with ${activity.provider || "the WEX worksite"}.`));
        if (activity.endDate && dateDiffFromToday(activity.endDate) <= 14) tasks.push(autoTask("Employer Evaluation", activity.endDate, "Obtain the WEX end evaluation and verify final hours."));
      }
    });

    participant.documents.filter(d => d.status === "Expiring" || (d.expirationDate && dateDiffFromToday(d.expirationDate) <= 30)).forEach(d => tasks.push(autoTask("Supportive Service Expiring", d.expirationDate || daysFromNowISO(7), `Review or renew ${d.name}.`)));
    if (participant.credentialEarned && !participant.documents.some(d => d.name.toLowerCase().includes("credential") && d.status === "Complete")) tasks.push(autoTask("Credential Upload", daysFromNowISO(7), "Upload credential verification documentation."));
    if (participant.plannedExitDate && dateDiffFromToday(participant.plannedExitDate) <= 21) tasks.push(autoTask("Exit Review", participant.plannedExitDate, "Review open activities, objectives, outcomes, documents, and follow-up readiness."));

    const unique = new Map();
    tasks.forEach(t => unique.set(`${t.title}|${t.dueDate}`, t));
    return [...unique.values()];
  }

  function autoTask(title, dueDate, description) {
    return { id: `auto-${hashString(`${title}|${dueDate}|${description}`)}`, title, dueDate, description, status: "Open", assignedStaff: "", source: "automatic" };
  }

  function calculateProgress(participant) {
    const milestoneScore = calculateMilestoneScore(participant);
    const contactScore = calculateContactScore(participant);
    const trainingScore = calculateTrainingScore(participant);
    const barrierScore = calculateBarrierScore(participant);
    const documentScore = calculateDocumentScore(participant);
    const employmentScore = calculateEmploymentScore(participant);
    return Math.round(milestoneScore * .30 + contactScore * .20 + trainingScore * .15 + barrierScore * .15 + documentScore * .10 + employmentScore * .10);
  }

  function calculateMilestoneScore(participant) {
    const milestones = participant.milestones.filter(m => m.included !== false && m.status !== "Not Applicable");
    if (!milestones.length) return 100;
    const values = { "Complete": 100, "In Progress": 55, "Not Started": 10, "Incomplete": 0 };
    return average(milestones.map(m => values[m.status] ?? 0));
  }

  function calculateContactScore(participant) {
    const days = daysSinceMeaningfulContact(participant);
    if (days === null) return 0;
    if (days <= 19) return 100;
    if (days <= 29) return 65;
    if (days === 30) return 25;
    return 0;
  }

  function calculateTrainingScore(participant) {
    const training = participant.activities.filter(a => ["ITA", "Training", "WEX", "OJT"].includes(a.type));
    const trainingMilestones = participant.milestones.filter(m => ["Training", "WEX", "OJT"].includes(m.name) && m.included !== false);
    if (!training.length) {
      if (trainingMilestones.length && trainingMilestones.every(m => m.status === "Not Applicable")) return 100;
      return trainingMilestones.some(m => m.status === "Complete") ? 100 : 35;
    }
    return average(training.map(a => a.status === "Completed" ? 100 : a.status === "Cancelled" ? 0 : clamp(Number(a.progress) || 0, 0, 100)));
  }

  function calculateBarrierScore(participant) {
    if (!participant.barriers.length) return 100;
    const values = participant.barriers.map(barrier => {
      if (barrier.status === "Resolved") return 100;
      if (barrier.status === "Improving") return 70;
      if (barrier.status === "Monitoring") return 55;
      return { Low: 50, Medium: 35, High: 15, Critical: 0 }[barrier.severity] ?? 25;
    });
    return average(values);
  }

  function calculateDocumentScore(participant) {
    const applicable = participant.documents.filter(d => d.status !== "Not Required");
    if (!applicable.length) return 50;
    const values = { Complete: 100, Expiring: 55, Missing: 0 };
    return average(applicable.map(d => values[d.status] ?? 0));
  }

  function calculateEmploymentScore(participant) {
    if (participant.employmentStatus === "Employed" || participant.employmentStatus === "Self-Employed") return 100;
    const employmentMilestone = participant.milestones.find(m => /employment/i.test(m.name) && m.included !== false);
    if (!employmentMilestone) return 50;
    return { Complete: 100, "In Progress": 60, "Not Started": 15, Incomplete: 0, "Not Applicable": 100 }[employmentMilestone.status] ?? 0;
  }

  /* =========================
     Import and export
     ========================= */
  async function handleImportFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      const extension = file.name.split(".").pop().toLowerCase();
      let rows = [];
      if (extension === "json") {
        const parsed = JSON.parse(await file.text());
        rows = Array.isArray(parsed) ? parsed : parsed.participants || [];
      } else if (extension === "csv") {
        rows = parseCsv(await file.text());
      } else if (extension === "xlsx") {
        rows = await parseXlsx(file);
      } else throw new Error("Unsupported file type. Use CSV, XLSX, or JSON.");
      const imported = rows.map(mapImportedParticipant).filter(p => p.name || p.sid);
      if (!imported.length) throw new Error("No participant rows were recognized.");
      mergeImportedParticipants(imported);
      saveAndRefresh(`${imported.length} participant record${imported.length === 1 ? "" : "s"} imported`);
    } catch (error) {
      console.error(error);
      showToast(error.message || "Import failed", "error");
    }
  }

  function mapImportedParticipant(row) {
    const normalized = {};
    Object.entries(row || {}).forEach(([key, value]) => normalized[normalizeHeader(key)] = value);
    const name = firstValue(normalized, ["participantname", "name", "customername", "clientname"]);
    const sid = firstValue(normalized, ["sid", "stateid", "participantid", "customerid"]);
    const programRaw = String(firstValue(normalized, ["program", "programtype", "fundingstream"]) || "Adult");
    const program = normalizeProgram(programRaw);
    const lastContact = normalizeDate(firstValue(normalized, ["lastmeaningfulcontact", "lastcontactdate", "lastcasenotedate", "lastcasenote"]));
    const activityType = firstValue(normalized, ["currentactivity", "activity", "servicetype"]);
    const activityStatus = firstValue(normalized, ["activitystatus", "currentactivitystatus"]);
    const provider = firstValue(normalized, ["trainingprovider", "provider", "school", "worksite"]);
    const barrierType = firstValue(normalized, ["barrier", "currentbarrier", "barriertype"]);
    const participant = normalizeParticipant({
      id: uid("p"),
      name: String(name || "").trim(), sid: String(sid || "").trim(), program,
      careerNavigator: String(firstValue(normalized, ["careernavigator", "assignedstaff", "casemanager", "navigator", "staff"]) || "Unassigned").trim(),
      phone: String(firstValue(normalized, ["phone", "phonenumber"]) || "").trim(),
      email: String(firstValue(normalized, ["email", "emailaddress"]) || "").trim(),
      employer: String(firstValue(normalized, ["employer", "currentemployer"]) || "").trim(),
      trainingProvider: String(provider || "").trim(),
      enrollmentDate: normalizeDate(firstValue(normalized, ["enrollmentdate", "participationdate", "applicationdate"])) || todayISO(),
      plannedExitDate: normalizeDate(firstValue(normalized, ["plannedexitdate", "exitdate", "projectedexitdate"])),
      employmentStatus: String(firstValue(normalized, ["employmentstatus"]) || "Not Employed"),
      exitReason: String(firstValue(normalized, ["exitreason", "reasonforexit"]) || ""),
      milestones: createMilestonesFromTemplate(program),
      contacts: lastContact ? [contact(lastContact, "Imported", "Successful Contact", true, "Imported from participant report.", "", "", "", "", String(firstValue(normalized, ["careernavigator", "assignedstaff", "casemanager"]) || ""))] : [],
      activities: activityType ? [activity(normalizeActivityType(activityType), normalizeActivityStatus(activityStatus), "", "", String(provider || ""), 0)] : [],
      barriers: barrierType ? [barrier(normalizeBarrierType(barrierType), "Medium", "Active", todayISO(), "Imported from participant report.", "", "")] : [],
      documents: [], tasks: []
    });
    return participant;
  }

  function mergeImportedParticipants(imported) {
    imported.forEach(incoming => {
      const existing = state.participants.find(p => incoming.sid && p.sid === incoming.sid);
      if (!existing) state.participants.push(incoming);
      else {
        ["name", "program", "careerNavigator", "phone", "email", "employer", "trainingProvider", "enrollmentDate", "plannedExitDate", "employmentStatus"].forEach(key => { if (incoming[key]) existing[key] = incoming[key]; });
        if (incoming.contacts.length) existing.contacts.push(...incoming.contacts);
        if (incoming.activities.length) existing.activities.push(...incoming.activities);
        if (incoming.barriers.length) existing.barriers.push(...incoming.barriers);
      }
    });
  }

  function exportParticipantsCsv(participants) {
    const rows = participants.map(exportRow);
    downloadText(toCsv(rows), `wioa-participants-${todayISO()}.csv`, "text/csv;charset=utf-8");
  }

  function exportRequestsCsv(requests) {
    const rows = requests.map(request => {
      const participant = getRequestParticipant(request);
      return {
        "Participant Name": participant?.name || "Participant unavailable",
        SID: participant?.sid || "",
        Program: participant?.program || "",
        "Career Navigator": participant?.careerNavigator || "",
        "Request Type": request.requestType,
        "Request Title": request.title,
        "Submitted Date": request.submittedDate,
        "Needed By Date": request.neededByDate,
        Amount: request.amount,
        "Provider / Payee": request.provider,
        Priority: request.priority,
        Status: request.status,
        "Submitted By": request.submittedBy,
        "Assigned Approver": request.assignedApprover,
        "Decision Date": request.decisionDate,
        "Request Age Days": requestAgeDays(request),
        "Request Notes": request.requestNotes,
        "Reviewer Notes": request.reviewerNotes,
        Documents: (request.documents || []).join("; ")
      };
    });
    downloadText(toCsv(rows), `wioa-pending-requests-${todayISO()}.csv`, "text/csv;charset=utf-8");
  }

  function exportReportCsv(participants) {
    downloadText(toCsv(participants.map(exportRow)), `wioa-report-${todayISO()}.csv`, "text/csv;charset=utf-8");
  }

  function exportReportExcel(participants) {
    const rows = participants.map(exportRow);
    const xml = toSpreadsheetXml(rows, "Participants");
    downloadText(xml, `wioa-report-${todayISO()}.xls`, "application/vnd.ms-excel;charset=utf-8");
  }

  function exportRow(participant) {
    const barrier = getHighestBarrier(participant);
    return {
      "Participant Name": participant.name,
      SID: participant.sid,
      Program: participant.program,
      "Career Navigator": participant.careerNavigator,
      "Days Since Meaningful Contact": daysSinceMeaningfulContact(participant) ?? "No contact",
      Status: deriveParticipantStatus(participant),
      "Progress %": calculateProgress(participant),
      "Completed Milestones": participant.milestones.filter(m => m.included !== false && m.status === "Complete").length,
      "Included Milestones": participant.milestones.filter(m => m.included !== false).length,
      "Highest Barrier": barrier ? barrier.type : "None",
      "Barrier Severity": barrier ? barrier.severity : "None",
      "Training Provider": participant.trainingProvider,
      Employer: participant.employer,
      "Employment Status": participant.employmentStatus,
      "Exit Reason": participant.exitReason,
      "Credential Earned": participant.credentialEarned ? "Yes" : "No",
      "Planned Exit Date": participant.plannedExitDate
    };
  }

  function downloadJsonBackup() {
    downloadText(JSON.stringify(state, null, 2), `wioa-tracker-backup-${todayISO()}.json`, "application/json");
  }

  async function restoreJsonBackup(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      state = normalizeState(JSON.parse(await file.text()));
      saveState(); applySettings(); renderAll(); showToast("Backup restored", "success");
    } catch (error) {
      showToast("Backup file could not be restored", "error");
    }
  }

  function resetSampleData() {
    if (!window.confirm("Replace current data with the sample dataset?")) return;
    state = createSampleState(); saveState(); applySettings(); renderAll(); showToast("Sample data loaded", "success");
  }

  function clearAllData() {
    if (!window.confirm("Delete all participant, request, and template data stored in this browser?")) return;
    state = { version: 2, participants: [], requests: [], templates: createDefaultTemplates(), settings: { ...state.settings } };
    selectedParticipantId = null; closeParticipantDrawer(); saveState(); renderAll(); showToast("All data deleted", "success");
  }

  /* =========================
     Participant summary generation
     ========================= */
  function generateParticipantSummary(participant) {
    const days = daysSinceMeaningfulContact(participant);
    const status = deriveParticipantStatus(participant);
    const progress = calculateProgress(participant);
    const completed = participant.milestones.filter(m => m.included !== false && m.status === "Complete").length;
    const total = participant.milestones.filter(m => m.included !== false).length;
    const currentActivities = participant.activities.filter(a => ["Active", "Planned", "Paused"].includes(a.status)).map(a => `${a.type}${a.provider ? ` with ${a.provider}` : ""} (${a.status})`).join(", ") || "none";
    const openBarriers = participant.barriers.filter(b => b.status !== "Resolved").map(b => `${b.type} (${b.severity}, ${b.status})`).join(", ") || "none";
    const next = getNextMilestone(participant);
    return `${participant.name} ${participant.program ? `is enrolled in the ${participant.program} program` : "has not yet been assigned a WIOA program"} and is assigned to ${participant.careerNavigator}. Overall progress is ${progress}%, with ${completed} of ${total} included milestones complete. Current status: ${status}. ${days === null ? "No meaningful contact is recorded." : `The last meaningful contact was ${days} day${days === 1 ? "" : "s"} ago.`} Current activities: ${currentActivities}. Open barriers: ${openBarriers}. Next milestone: ${next ? next.name : "all included milestones complete"}. Planned exit: ${formatDate(participant.plannedExitDate) || "not set"}.`;
  }

  function generateCaseNoteDraft(participant) {
    const latest = [...participant.contacts].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const next = getNextMilestone(participant);
    const barriers = participant.barriers.filter(b => b.status !== "Resolved");
    const activities = participant.activities.filter(a => ["Active", "Planned", "Paused"].includes(a.status));
    return `Contact Date: ${todayDisplay()}\nContact Method: [Enter method]\nMeaningful Contact: [Yes/No]\n\nCN contacted ${participant.name} (SID ${participant.sid}) to review current WIOA participation and progress. ${latest ? `The most recent documented contact on ${formatDate(latest.date)} addressed ${latest.summary || "participant progress"}.` : "No prior contact summary is available in the tracker."}\n\nCurrent Progress: Overall tracker progress is ${calculateProgress(participant)}%. ${activities.length ? `Current activities include ${activities.map(a => `${a.type}${a.provider ? ` with ${a.provider}` : ""} (${a.status}, ${a.progress || 0}% progress)`).join("; ")}.` : "No current activities are recorded."}\n\nCareer Pathway: ${next ? `The next milestone is ${next.name}${next.targetDate ? ` with a target date of ${formatDate(next.targetDate)}` : ""}.` : "All included milestones are complete."}\n\nBarriers: ${barriers.length ? barriers.map(b => `${b.type} is ${b.status.toLowerCase()} with ${b.severity.toLowerCase()} severity. Actions/resources: ${b.actionsTaken || b.resourcesProvided || "update needed"}.`).join(" ") : "No active barriers are recorded."}\n\nAction Plan: [Document participant commitments, Career Navigator actions, required verification, and due dates.]\nNext Contact Date: [Enter date]`;
  }

  /* =========================
     Data calculations and status rules
     ========================= */
  function calculateDashboardMetrics(participants) {
    return {
      total: participants.length,
      onTrack: participants.filter(p => deriveParticipantStatus(p) === "On Track").length,
      needsFollowUp: participants.filter(p => deriveParticipantStatus(p) === "Needs Follow-Up").length,
      noContact: participants.filter(p => ["No Contact", "Needs Intervention"].includes(deriveParticipantStatus(p)) && (daysSinceMeaningfulContact(p) ?? 999) >= 30).length,
      inFollowUp: participants.filter(isInFollowUp).length,
      activeTraining: participants.filter(hasActiveTraining).length,
      activeWex: participants.filter(hasActiveWex).length,
      exitsThisMonth: participants.filter(p => isThisMonth(p.plannedExitDate)).length
    };
  }

  function deriveParticipantStatus(participant) {
    const days = daysSinceMeaningfulContact(participant);
    if (isInFollowUp(participant)) return "In Follow-Up";
    if (days === null || days > 30) return "No Contact";
    if (days === 30) return "No Contact";
    if (participant.barriers.some(b => b.severity === "Critical" && b.status !== "Resolved") || getAllTasks(participant).some(t => t.status !== "Completed" && dateDiffFromToday(t.dueDate) < -7)) return "Needs Intervention";
    if (days >= 20) return "Needs Follow-Up";
    return "On Track";
  }

  function daysSinceMeaningfulContact(participant) {
    const dates = participant.contacts.filter(c => c.meaningful && c.date).map(c => parseDate(c.date)).filter(Boolean);
    if (!dates.length) return null;
    const latest = new Date(Math.max(...dates.map(d => d.getTime())));
    return Math.max(0, Math.floor((startOfToday().getTime() - startOfDay(latest).getTime()) / MS_PER_DAY));
  }

  function getHighestBarrier(participant) {
    return participant.barriers.filter(b => b.status !== "Resolved").sort((a, b) => severityRank(b.severity) - severityRank(a.severity))[0] || null;
  }

  function getNextMilestone(participant) {
    return participant.milestones.find(m => m.included !== false && !["Complete", "Not Applicable"].includes(m.status)) || null;
  }

  function hasActiveTraining(participant) { return participant.activities.some(a => ["ITA", "Training"].includes(a.type) && a.status === "Active"); }
  function hasActiveWex(participant) { return participant.activities.some(a => a.type === "WEX" && a.status === "Active"); }
  function isInFollowUp(participant) { return Boolean(participant.followUpStartDate) || participant.activities.some(a => a.type === "Follow-Up" && a.status === "Active"); }

  /* =========================
     Record actions
     ========================= */
  function deleteRecord(collection, id, message) {
    const index = collection.findIndex(item => item.id === id);
    if (index < 0) return;
    collection.splice(index, 1);
    saveAndRefresh(message);
  }

  function toggleTask(participant, taskId, generated) {
    if (generated) {
      const generatedTask = generateAutomaticTasks(participant).find(t => t.id === taskId);
      if (!generatedTask) return;
      participant.tasks.push({ ...generatedTask, id: uid("t"), status: "Completed", source: "manual", description: `${generatedTask.description} [Automatic reminder completed]` });
    } else {
      const taskRecord = participant.tasks.find(t => t.id === taskId);
      if (taskRecord) taskRecord.status = taskRecord.status === "Completed" ? "Open" : "Completed";
    }
    saveAndRefresh("Task status updated");
  }

  function applyTemplateToParticipant(participant) {
    if (!participant.program) return showToast("Set the participant program before applying a template", "error");
    if (!window.confirm(`Replace the current pathway with the ${participant.program} milestone template? Contact, activity, barrier, task, and document data will remain unchanged.`)) return;
    participant.milestones = createMilestonesFromTemplate(participant.program);
    saveAndRefresh("Milestone template applied");
  }

  let draggedMilestoneId = null;
  function handleMilestoneDragStart(event) {
    draggedMilestoneId = event.currentTarget.dataset.milestoneId;
    event.currentTarget.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
  }
  function handleMilestoneDragOver(event) { event.preventDefault(); event.currentTarget.classList.add("drag-over"); }
  function handleMilestoneDrop(event, participant) {
    event.preventDefault();
    const targetId = event.currentTarget.dataset.milestoneId;
    if (!draggedMilestoneId || targetId === draggedMilestoneId) return;
    const from = participant.milestones.findIndex(m => m.id === draggedMilestoneId);
    const to = participant.milestones.findIndex(m => m.id === targetId);
    if (from >= 0 && to >= 0) participant.milestones.splice(to, 0, participant.milestones.splice(from, 1)[0]);
    draggedMilestoneId = null;
    saveAndRefresh("Milestone order updated", false);
  }

  /* =========================
     Reusable HTML helpers
     ========================= */
  function infoCard(label, value) { return `<article class="info-card"><div class="info-label">${escapeHtml(label)}</div><div class="info-value">${escapeHtml(String(value))}</div></article>`; }
  function activityCardHtml(a) { return `<article class="activity-card" data-activity-id="${a.id}"><div class="activity-card-title"><span>${escapeHtml(a.type)}</span><span class="activity-pill status-${a.status === "Active" ? "on-track" : a.status === "Paused" ? "follow-up" : "followup-program"}">${escapeHtml(a.status)}</span></div><div class="activity-card-meta">${escapeHtml(a.provider || "No provider")}<br>${formatDate(a.startDate) || "No start"} – ${formatDate(a.endDate) || "Open"}<br>${a.progress || 0}% complete</div></article>`; }
  function timelineNodeHtml(milestone, index) { return `<div class="timeline-node" draggable="true" data-milestone-id="${milestone.id}"><div class="timeline-dot ${milestoneClass(milestone.status)}">${index + 1}</div><div class="timeline-name">${escapeHtml(milestone.name)}</div><div class="timeline-date">${escapeHtml(milestone.status)}${milestone.targetDate ? ` • ${formatDate(milestone.targetDate)}` : ""}</div></div>`; }
  function contactCardHtml(c) { return `<article class="record-card"><div class="record-card-header"><div><div class="record-title">${escapeHtml(c.method)} • ${escapeHtml(c.outcome)}</div><div class="record-meta">${formatDate(c.date)} • ${escapeHtml(c.careerNavigator || "Unassigned")}</div></div><span class="small-pill ${c.meaningful ? "status-on-track" : "severity-medium"}">${c.meaningful ? "Meaningful" : "Not meaningful"}</span></div><div class="record-body">${escapeHtml(c.summary || "No summary")}${c.progress ? `\n\nProgress: ${escapeHtml(c.progress)}` : ""}${c.actionItems ? `\n\nAction Items: ${escapeHtml(c.actionItems)}` : ""}</div><div class="record-actions"><button class="secondary-btn" data-edit-contact="${c.id}">Edit</button><button class="danger-btn" data-delete-contact="${c.id}">Delete</button></div></article>`; }
  function barrierCardHtml(b) { return `<article class="record-card"><div class="record-card-header"><div><div class="record-title">${escapeHtml(b.type)}</div><div class="record-meta">Identified ${formatDate(b.dateIdentified) || "date not entered"} • ${escapeHtml(b.status)}</div></div>${severityPill(b.severity)}</div><div class="record-body">${escapeHtml(b.notes || "No notes")}${b.actionsTaken ? `\n\nActions: ${escapeHtml(b.actionsTaken)}` : ""}${b.resourcesProvided ? `\nResources: ${escapeHtml(b.resourcesProvided)}` : ""}${b.outcome ? `\nOutcome: ${escapeHtml(b.outcome)}` : ""}</div><div class="record-actions"><button class="secondary-btn" data-edit-barrier="${b.id}">Edit</button><button class="danger-btn" data-delete-barrier="${b.id}">Delete</button></div></article>`; }
  function taskCardHtml(t) { const overdue = t.status !== "Completed" && dateDiffFromToday(t.dueDate) < 0; return `<article class="record-card task-card ${t.status === "Completed" ? "completed" : ""} ${overdue ? "overdue" : ""}"><div class="record-card-header"><div><div class="record-title">${escapeHtml(t.title)}</div><div class="record-meta">Due ${formatDate(t.dueDate) || "not set"} • ${escapeHtml(t.assignedStaff || "Unassigned")}</div></div><span class="small-pill ${t.status === "Completed" ? "status-on-track" : overdue ? "status-no-contact" : "status-follow-up"}">${t.status === "Completed" ? "Completed" : overdue ? "Overdue" : t.source === "automatic" ? "Automatic" : "Open"}</span></div><div class="record-body">${escapeHtml(t.description || "")}</div><div class="record-actions"><button class="secondary-btn" data-toggle-task="${t.id}" data-generated="${t.source === "automatic"}">${t.status === "Completed" ? "Reopen" : "Complete"}</button>${t.source !== "automatic" ? `<button class="secondary-btn" data-edit-task="${t.id}">Edit</button><button class="danger-btn" data-delete-task="${t.id}">Delete</button>` : ""}</div></article>`; }
  function documentCardHtml(d) { return `<article class="record-card"><div class="record-card-header"><div><div class="record-title">${escapeHtml(d.name)}</div><div class="record-meta">Uploaded ${formatDate(d.uploadedDate) || "not recorded"}${d.expirationDate ? ` • Expires ${formatDate(d.expirationDate)}` : ""}</div></div><span class="small-pill ${d.status === "Complete" ? "status-on-track" : d.status === "Missing" ? "status-no-contact" : d.status === "Expiring" ? "status-follow-up" : "severity-low"}">${escapeHtml(d.status)}</span></div><div class="record-body">${escapeHtml(d.notes || "")}</div><div class="record-actions"><button class="secondary-btn" data-edit-document="${d.id}">Edit</button><button class="danger-btn" data-delete-document="${d.id}">Delete</button></div></article>`; }
  function stackItemHtml(title, meta, tag, participantId) { return `<div class="stack-item" data-open-participant="${participantId}"><div class="stack-item-main"><div class="stack-item-title">${escapeHtml(title)}</div><div class="stack-item-meta">${escapeHtml(meta)}</div></div><span class="small-pill ${tag === "Overdue" ? "status-no-contact" : tag === "Automatic" ? "status-followup-program" : "status-follow-up"}">${escapeHtml(tag)}</span></div>`; }
  function personCardHtml(p) { const days = daysSinceMeaningfulContact(p); return `<article class="person-card" data-open-participant="${p.id}"><div class="person-card-top"><div><h3>${escapeHtml(p.name)}</h3><p>SID ${escapeHtml(p.sid)} • ${escapeHtml(p.program || "Program Not Set")}</p></div>${statusPill(deriveParticipantStatus(p))}</div><div class="progress-cell" style="margin-top:12px"><div class="progress-track" style="width:100%"><div class="progress-fill" style="width:${calculateProgress(p)}%"></div></div><strong>${calculateProgress(p)}%</strong></div><div class="subtext" style="margin-top:8px">${days === null ? "No meaningful contact" : `${days} days since contact`} • Exit ${formatDate(p.plannedExitDate) || "not set"}</div></article>`; }
  function barChartHtml(rows, labelKey, valueKey, suffix = "") { return rows.map(row => `<div class="bar-row"><div class="bar-label" title="${escapeAttr(row[labelKey])}">${escapeHtml(row[labelKey])}</div><div class="bar-track"><div class="bar-value" style="width:${clamp(row[valueKey], 0, 100)}%"></div></div><div class="bar-number">${row[valueKey]}${suffix}</div></div>`).join("") || emptyMiniState("No data"); }
  function emptyMiniState(text) { return `<div class="empty-state" style="padding:24px 10px"><div class="empty-icon">◎</div><p>${escapeHtml(text)}</p></div>`; }
  function statusPill(status) { const classes = { "On Track": "status-on-track", "Needs Follow-Up": "status-follow-up", "Needs Intervention": "status-intervention", "No Contact": "status-no-contact", "In Follow-Up": "status-followup-program" }; return `<span class="status-pill ${classes[status] || "severity-low"}">${escapeHtml(status)}</span>`; }
  function severityPill(severity) { return `<span class="severity-pill severity-${String(severity).toLowerCase()}">${escapeHtml(severity)}</span>`; }
  function field(label, name, type, value = "", required = false, min = "", max = "") { return `<label>${escapeHtml(label)}<input name="${escapeAttr(name)}" type="${escapeAttr(type)}" value="${escapeAttr(value)}" ${required ? "required" : ""} ${min !== "" ? `min="${escapeAttr(min)}"` : ""} ${max !== "" ? `max="${escapeAttr(max)}"` : ""}/></label>`; }
  function selectField(label, name, options, selected) { return `<label>${escapeHtml(label)}<select name="${escapeAttr(name)}">${options.map(option => `<option value="${escapeAttr(option)}" ${String(option) === String(selected) ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select></label>`; }

  /* =========================
     Static filters and settings
     ========================= */
  function populateStaticFilters() {
    setSelectOptions(dom.programFilter, PROGRAMS, "All programs");
    setSelectOptions(dom.navigatorFilter, getNavigators(), "All navigators");
    setSelectOptions(dom.statusFilter, ["On Track", "Needs Follow-Up", "Needs Intervention", "No Contact", "In Follow-Up"], "All statuses");
    setSelectOptions(dom.barrierFilter, BARRIER_TYPES, "All barriers");
    setSelectOptions(dom.activityFilter, ACTIVITY_TYPES, "All activities");
    setSelectOptions(dom.requestTypeFilter, REQUEST_TYPES, "All types");
    setSelectOptions(dom.requestNavigatorFilter, getNavigators(), "All navigators");

    setSelectOptions($("#reportNavigator"), getNavigators(), "All");
    setSelectOptions($("#reportProgram"), PROGRAMS, "All");
    setSelectOptions($("#reportBarrier"), BARRIER_TYPES, "All");
    setSelectOptions($("#reportProvider"), getProviders(), "All");
    setSelectOptions($("#reportStatus"), ["On Track", "Needs Follow-Up", "Needs Intervention", "No Contact", "In Follow-Up"], "All");
    setSelectOptions($("#reportMilestone"), getMilestoneNames(), "All");
  }

  function setSelectOptions(select, options, firstLabel) {
    if (!select) return;
    const current = select.value;
    select.innerHTML = `<option value="">${escapeHtml(firstLabel)}</option>${[...new Set(options.filter(Boolean))].sort().map(option => `<option value="${escapeAttr(option)}">${escapeHtml(option)}</option>`).join("")}`;
    if ([...select.options].some(option => option.value === current)) select.value = current;
  }

  function applySettings() {
    document.body.classList.toggle("dark", state.settings.darkMode);
    document.body.classList.toggle("flash-overdue", state.settings.flashOverdue);
    if ($("#darkModeToggle")) $("#darkModeToggle").checked = state.settings.darkMode;
    document.title = `${state.settings.organizationName} • WIOA Career Pathway Tracker`;
  }
  function toggleDarkMode() { setDarkMode(!state.settings.darkMode); }
  function setDarkMode(enabled) { state.settings.darkMode = enabled; saveState(); applySettings(); }

  /* =========================
     General utilities
     ========================= */
  function getExitReasonSummary(participants) {
    const counts = new Map();
    participants.filter(p => p.exitReason).forEach(p => counts.set(p.exitReason, (counts.get(p.exitReason) || 0) + 1));
    return [...counts.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
  }
  function getSelectedParticipant() { return state.participants.find(p => p.id === selectedParticipantId); }
  function getNavigators() { return [...new Set(state.participants.map(p => p.careerNavigator).filter(Boolean))].sort(); }
  function getProviders() { return [...new Set(state.participants.flatMap(p => [p.trainingProvider, ...p.activities.map(a => a.provider)]).filter(Boolean))].sort(); }
  function getMilestoneNames() { return [...new Set(state.participants.flatMap(p => p.milestones.map(m => m.name)).filter(Boolean))].sort(); }
  function saveAndRefresh(message, renderEverything = true) { saveState(); if (renderEverything) renderAll(); else { renderHome(); renderParticipantDrawer(); } showToast(message, "success"); }
  function uid(prefix = "id") { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
  function clean(value) { return String(value ?? "").trim(); }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function average(values) { return values.length ? Math.round(values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length) : 0; }
  function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }
  function severityRank(severity) { return { Low: 1, Medium: 2, High: 3, Critical: 4 }[severity] || 0; }
  function milestoneClass(status) { return `ms-${String(status).toLowerCase().replaceAll(" ", "-")}`; }
  function contactTextClass(days) { if (days === null || days >= 30) return "contact-red"; if (days >= 20) return "contact-yellow"; return "contact-green"; }
  function contactRowClass(days, status) { if (days === null || days >= 30) return "row-red"; if (status === "Needs Intervention") return "row-orange"; if (days >= 20) return "row-yellow"; return "row-green"; }
  function contactRangeMatches(days, range) { if (days === null) return range === "31+"; if (range === "0-19") return days <= 19; if (range === "20-29") return days >= 20 && days <= 29; if (range === "30") return days === 30; if (range === "31+") return days >= 31; return true; }
  function exitFilterMatches(date, filter) { if (!date) return false; if (filter === "30") return isWithinDays(date, 30); if (filter === "month") return isThisMonth(date); if (filter === "overdue") return dateDiffFromToday(date) < 0; return true; }

  function parseDate(value) {
    if (!value) return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    const stringValue = String(value).trim();
    const isoMatch = stringValue.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    const parsed = new Date(stringValue);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  function startOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
  function startOfToday() { return startOfDay(new Date()); }
  function todayISO() { return toLocalISO(new Date()); }
  function daysAgoISO(days) { const date = new Date(); date.setDate(date.getDate() - days); return toLocalISO(date); }
  function daysFromNowISO(days) { const date = new Date(); date.setDate(date.getDate() + days); return toLocalISO(date); }
  function addDaysISO(dateValue, days) { const date = parseDate(dateValue) || new Date(); date.setDate(date.getDate() + days); return toLocalISO(date); }
  function toLocalISO(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
  function formatDate(value) { const date = parseDate(value); return date ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date) : ""; }
  function formatCurrency(value) { const number = Number(value); return Number.isFinite(number) ? new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(number) : ""; }
  function todayDisplay() { return formatDate(todayISO()); }
  function dateDiffFromToday(value) { const date = parseDate(value); return date ? Math.ceil((startOfDay(date) - startOfToday()) / MS_PER_DAY) : 9999; }
  function isWithinDays(value, days) { const diff = dateDiffFromToday(value); return diff >= 0 && diff <= days; }
  function isThisMonth(value) { const date = parseDate(value); const now = new Date(); return Boolean(date && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()); }
  function normalizeDate(value) {
    const raw = String(value ?? "").trim();
    if (/^\d+(?:\.\d+)?$/.test(raw)) {
      const serial = Number(raw);
      if (serial > 20000 && serial < 80000) {
        const excelDate = new Date(Math.round((serial - 25569) * MS_PER_DAY));
        return toLocalISO(excelDate);
      }
    }
    const date = parseDate(value);
    return date ? toLocalISO(date) : "";
  }

  function normalizeHeader(header) { return String(header).toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function firstValue(object, keys) { for (const key of keys) if (object[key] !== undefined && object[key] !== "") return object[key]; return ""; }
  function normalizeProgram(value) { const v = String(value).toLowerCase(); if (v.includes("dislocated") || v === "dw") return "DW"; if (v.includes("in-school") || v.includes("isy")) return "ISY"; if (v.includes("out-of-school") || v.includes("osy")) return "OSY"; return "Adult"; }
  function normalizeActivityType(value) { const v = String(value).toLowerCase(); return ACTIVITY_TYPES.find(type => v.includes(type.toLowerCase())) || (v.includes("work experience") ? "WEX" : v.includes("individual training") ? "ITA" : "Other"); }
  function normalizeActivityStatus(value) { const v = String(value).toLowerCase(); return ACTIVITY_STATUSES.find(status => v.includes(status.toLowerCase())) || "Active"; }
  function normalizeBarrierType(value) { const v = String(value).toLowerCase(); return BARRIER_TYPES.find(type => v.includes(type.toLowerCase())) || "Other"; }


  /* Minimal XLSX reader for standard worksheet files. It reads the ZIP package,
     shared strings, workbook relationships, and the first worksheet without a server. */
  async function parseXlsx(file) {
    const archive = await readZipArchive(await file.arrayBuffer());
    const workbookXml = archive.get("xl/workbook.xml");
    const relationshipsXml = archive.get("xl/_rels/workbook.xml.rels");
    if (!workbookXml || !relationshipsXml) throw new Error("The XLSX workbook structure was not recognized.");

    const parser = new DOMParser();
    const workbookDoc = parser.parseFromString(workbookXml, "application/xml");
    const relsDoc = parser.parseFromString(relationshipsXml, "application/xml");
    if (workbookDoc.querySelector("parsererror") || relsDoc.querySelector("parsererror")) throw new Error("The XLSX workbook XML could not be read.");

    const firstSheet = workbookDoc.querySelector("sheet");
    if (!firstSheet) return [];
    const relationshipId = firstSheet.getAttribute("r:id") || firstSheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    const relationship = [...relsDoc.querySelectorAll("Relationship")].find(rel => rel.getAttribute("Id") === relationshipId);
    if (!relationship) throw new Error("The first worksheet could not be located.");
    let target = relationship.getAttribute("Target") || "worksheets/sheet1.xml";
    target = target.replace(/^\//, "");
    const sheetPath = target.startsWith("xl/") ? target : `xl/${target.replace(/^\.\//, "")}`;
    const sheetXml = archive.get(sheetPath);
    if (!sheetXml) throw new Error("The first worksheet could not be opened.");

    const sharedStrings = [];
    const sharedXml = archive.get("xl/sharedStrings.xml");
    if (sharedXml) {
      const sharedDoc = parser.parseFromString(sharedXml, "application/xml");
      [...sharedDoc.querySelectorAll("si")].forEach(item => sharedStrings.push([...item.querySelectorAll("t")].map(node => node.textContent || "").join("")));
    }

    const sheetDoc = parser.parseFromString(sheetXml, "application/xml");
    if (sheetDoc.querySelector("parsererror")) throw new Error("The worksheet XML could not be read.");
    const matrix = [];
    [...sheetDoc.querySelectorAll("sheetData > row")].forEach(rowNode => {
      const row = [];
      [...rowNode.querySelectorAll(":scope > c")].forEach(cellNode => {
        const ref = cellNode.getAttribute("r") || "A1";
        const column = columnLettersToIndex((ref.match(/[A-Z]+/i) || ["A"])[0]);
        const type = cellNode.getAttribute("t") || "n";
        let value = "";
        if (type === "inlineStr") value = [...cellNode.querySelectorAll("is t")].map(node => node.textContent || "").join("");
        else {
          const raw = cellNode.querySelector("v")?.textContent ?? "";
          if (type === "s") value = sharedStrings[Number(raw)] ?? "";
          else if (type === "b") value = raw === "1" ? "TRUE" : "FALSE";
          else value = raw;
        }
        row[column] = value;
      });
      matrix.push(row);
    });

    const headers = (matrix.shift() || []).map(value => String(value ?? "").trim());
    return matrix.filter(row => row.some(value => String(value ?? "").trim() !== "")).map(row => Object.fromEntries(headers.map((header, index) => [header || `Column ${index + 1}`, row[index] ?? ""])));
  }

  async function readZipArchive(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocd = -1;
    for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65_557); offset--) {
      if (view.getUint32(offset, true) === 0x06054b50) { eocd = offset; break; }
    }
    if (eocd < 0) throw new Error("The XLSX ZIP directory was not found.");
    const entryCount = view.getUint16(eocd + 10, true);
    let offset = view.getUint32(eocd + 16, true);
    const files = new Map();
    const decoder = new TextDecoder("utf-8");

    for (let i = 0; i < entryCount; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) throw new Error("The XLSX ZIP directory is invalid.");
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const name = decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLength));

      if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error("An XLSX ZIP entry is invalid.");
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);
      let contentBytes;
      if (method === 0) contentBytes = compressed;
      else if (method === 8) contentBytes = await inflateRaw(compressed);
      else throw new Error(`Unsupported XLSX compression method: ${method}`);
      files.set(name, decoder.decode(contentBytes));
      offset += 46 + nameLength + extraLength + commentLength;
    }
    return files;
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot decompress XLSX files. Import a CSV file instead.");
    let stream;
    try { stream = new DecompressionStream("deflate-raw"); }
    catch { throw new Error("This browser cannot decompress XLSX files. Import a CSV file instead."); }
    const response = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await response.arrayBuffer());
  }

  function columnLettersToIndex(letters) {
    return String(letters).toUpperCase().split("").reduce((value, char) => value * 26 + char.charCodeAt(0) - 64, 0) - 1;
  }

  function toSpreadsheetXml(rows, sheetName) {
    const headers = rows.length ? Object.keys(rows[0]) : [];
    const xmlEscape = value => String(value ?? "").replace(/[&<>\"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
    const rowXml = values => `<Row>${values.map(value => `<Cell><Data ss:Type="${typeof value === "number" ? "Number" : "String"}">${xmlEscape(value)}</Data></Cell>`).join("")}</Row>`;
    return `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${xmlEscape(sheetName)}"><Table>${rowXml(headers)}${rows.map(row => rowXml(headers.map(header => row[header]))).join("")}</Table></Worksheet></Workbook>`;
  }

  function parseCsv(text) {
    const rows = [];
    let row = [], cell = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i], next = text[i + 1];
      if (char === '"' && inQuotes && next === '"') { cell += '"'; i++; }
      else if (char === '"') inQuotes = !inQuotes;
      else if (char === "," && !inQuotes) { row.push(cell); cell = ""; }
      else if ((char === "\n" || char === "\r") && !inQuotes) {
        if (char === "\r" && next === "\n") i++;
        row.push(cell); cell = "";
        if (row.some(value => value !== "")) rows.push(row);
        row = [];
      } else cell += char;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const headers = rows.shift()?.map(value => value.trim()) || [];
    return rows.map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
  }

  function toCsv(rows) {
    if (!rows.length) return "";
    const headers = Object.keys(rows[0]);
    const escapeCsv = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    return [headers.map(escapeCsv).join(","), ...rows.map(row => headers.map(header => escapeCsv(row[header])).join(","))].join("\n");
  }

  function downloadText(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function copyText(text, successMessage) {
    try { await navigator.clipboard.writeText(text); showToast(successMessage, "success"); }
    catch { const area = document.createElement("textarea"); area.value = text; document.body.appendChild(area); area.select(); document.execCommand("copy"); area.remove(); showToast(successMessage, "success"); }
  }

  function showToast(message, type = "") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  function escapeHtml(value) { return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char])); }
  function escapeAttr(value) { return escapeHtml(value).replace(/`/g, "&#96;"); }
  function hashString(value) { let hash = 0; for (let i = 0; i < value.length; i++) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0; return Math.abs(hash).toString(36); }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
