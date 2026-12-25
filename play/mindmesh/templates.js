/* MindMesh starter templates. Each builder returns { nodes, edges }. */
(function (root) {
  "use strict";
  let seq = 0;
  const uid = (p) => p + "_" + Date.now().toString(36) + "_" + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

  const SIZES = {
    idea: [220, 120], process: [180, 72], decision: [190, 120], startend: [160, 64], data: [180, 72],
    note: [170, 130], group: [520, 360], metric: [200, 96],
  };

  function N(type, title, x, y, extra) {
    const s = SIZES[type] || SIZES.idea;
    return Object.assign({ id: uid("n"), type, title, body: "", x, y, w: s[0], h: s[1], color: "", tags: [], groupId: null, collapsed: false }, extra || {});
  }
  function E(a, b, extra) {
    return Object.assign({ id: uid("e"), from: a.id, to: b.id, fromPort: "auto", toPort: "auto", routing: "bezier", arrows: "single", dashed: false, color: "", label: "" }, extra || {});
  }

  const C = { violet: "#8b7cf6", teal: "#2dd4bf", amber: "#f5b942", rose: "#f472b6", sky: "#38bdf8", lime: "#a3e635", slate: "#94a3b8", orange: "#fb923c" };

  const templates = [
    {
      id: "launch", name: "Product Launch Roadmap", free: true, icon: "🚀",
      desc: "Phases, milestones and launch checklist for shipping a product.",
      build() {
        const nodes = [], edges = [];
        const g1 = N("group", "Phase 1 · Research", -40, -40, { w: 560, h: 330, color: C.sky });
        const g2 = N("group", "Phase 2 · Build", 600, -40, { w: 560, h: 330, color: C.violet });
        const g3 = N("group", "Phase 3 · Launch", 1240, -40, { w: 560, h: 330, color: C.teal });
        nodes.push(g1, g2, g3);
        const a = N("idea", "Audience research", 0, 20, { groupId: g1.id, color: C.sky, body: "Interview **10 target users**.\n- Pain points\n- Current alternatives\n- [x] Draft questions\n- [ ] Run interviews", tags: ["research"] });
        const b = N("note", "Key insight", 280, 40, { groupId: g1.id, color: C.amber, body: "People want *faster* setup, not more features." });
        const c = N("metric", "Research progress", 20, 200, { groupId: g1.id, progress: 60, status: "active", color: C.sky });
        const d = N("process", "Design prototype", 640, 30, { groupId: g2.id, color: C.violet });
        const e = N("decision", "Usability OK?", 880, 10, { groupId: g2.id, color: C.amber });
        const f = N("process", "Build release candidate", 760, 190, { groupId: g2.id, color: C.violet });
        const h = N("startend", "Launch day", 1290, 40, { groupId: g3.id, color: C.teal });
        const i = N("idea", "Launch checklist", 1490, 20, { groupId: g3.id, color: C.teal, body: "- [x] Store listing\n- [x] Screenshots\n- [ ] Press kit\n- [ ] Announce", tags: ["launch"] });
        const j = N("metric", "Launch readiness", 1300, 190, { groupId: g3.id, progress: 50, status: "planned", color: C.teal });
        nodes.push(a, b, c, d, e, f, h, i, j);
        edges.push(E(a, b, { label: "informs", arrows: "single" }), E(b, d, { routing: "ortho", label: "brief" }), E(d, e), E(e, f, { label: "yes" }), E(e, d, { label: "no", dashed: true, routing: "ortho" }), E(f, h, { routing: "ortho", label: "ship" }), E(h, i));
        return { nodes, edges };
      },
    },
    {
      id: "study", name: "Study Concept Map", free: true, icon: "📚",
      desc: "A central topic with branches for definitions, examples and revision tasks.",
      build() {
        const nodes = [], edges = [];
        const root = N("idea", "Photosynthesis", 0, 0, { w: 240, h: 110, color: C.lime, body: "How plants convert **light energy** into chemical energy.", tags: ["biology"] });
        const b1 = N("idea", "Inputs", -420, -220, { color: C.sky, body: "- Sunlight\n- Water (H₂O)\n- Carbon dioxide (CO₂)" });
        const b2 = N("idea", "Outputs", 380, -220, { color: C.teal, body: "- Glucose (C₆H₁₂O₆)\n- Oxygen (O₂)" });
        const b3 = N("idea", "Where it happens", -460, 160, { color: C.violet, body: "Inside **chloroplasts**, in the pigment `chlorophyll`." });
        const b4 = N("idea", "Two stages", 400, 170, { color: C.orange, body: "1. Light-dependent reactions\n2. Calvin cycle" });
        const b5 = N("note", "Remember", -60, 300, { color: C.amber, body: "Light → chemical energy. Oxygen is released from water." });
        const b6 = N("idea", "Revision checklist", -120, -330, { color: C.rose, body: "- [x] Learn the equation\n- [ ] Draw the chloroplast\n- [ ] Practice quiz", tags: ["revision"] });
        const b7 = N("metric", "Topic mastery", 120, 320, { progress: 35, status: "active", color: C.lime });
        nodes.push(root, b1, b2, b3, b4, b5, b6, b7);
        edges.push(E(root, b1, { arrows: "none" }), E(root, b2, { arrows: "none" }), E(root, b3, { arrows: "none" }), E(root, b4, { arrows: "none" }), E(root, b5, { arrows: "none", dashed: true }), E(root, b6, { arrows: "none" }), E(b4, b7, { arrows: "none", dashed: true }));
        return { nodes, edges };
      },
    },
    {
      id: "architecture", name: "Software Architecture Flow", free: false, icon: "🧩",
      desc: "Clients, gateway, services and data stores as a flowchart.",
      build() {
        const nodes = [], edges = [];
        const u = N("startend", "User opens app", 0, 0, { color: C.teal });
        const cdn = N("process", "Static web client", 0, 140, { color: C.sky });
        const gw = N("process", "API gateway", 0, 290, { color: C.violet });
        const auth = N("decision", "Token valid?", -10, 430, { color: C.amber });
        const deny = N("data", "401 response", -300, 450, { color: C.rose });
        const svc = N("process", "Content service", 0, 640, { color: C.violet });
        const cache = N("data", "Cache", -300, 640, { color: C.orange });
        const db = N("data", "Database", 290, 640, { color: C.lime });
        const worker = N("process", "Background worker", 290, 290, { color: C.slate });
        const note = N("note", "Notes", 330, 0, { color: C.amber, body: "All services are **stateless**.\nScale horizontally behind the gateway." });
        const m = N("metric", "Migration progress", 330, 450, { progress: 70, status: "active" });
        nodes.push(u, cdn, gw, auth, deny, svc, cache, db, worker, note, m);
        const o = { routing: "ortho" };
        edges.push(E(u, cdn, o), E(cdn, gw, Object.assign({ label: "HTTPS" }, o)), E(gw, auth, o), E(auth, deny, Object.assign({ label: "no" }, o)), E(auth, svc, Object.assign({ label: "yes" }, o)), E(svc, cache, Object.assign({ label: "read", arrows: "double" }, o)), E(svc, db, Object.assign({ label: "query", arrows: "double" }, o)), E(gw, worker, Object.assign({ label: "jobs", dashed: true }, o)));
        return { nodes, edges };
      },
    },
    {
      id: "sprint", name: "Weekly Project Sprint", free: false, icon: "🗓️",
      desc: "Plan the week: goals, daily tasks, blockers and a sprint progress meter.",
      build() {
        const nodes = [], edges = [];
        const goal = N("idea", "Sprint goal", 0, 0, { w: 250, h: 120, color: C.violet, body: "Ship the **beta** to testers by Friday.", tags: ["sprint"] });
        const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
        const tasks = ["- [x] Plan scope\n- [x] Set up board", "- [x] Build core flow\n- [ ] Write tests", "- [ ] Fix feedback\n- [ ] Update docs", "- [ ] Polish UI\n- [ ] Prepare build", "- [ ] Send to testers\n- [ ] Retro notes"];
        const dn = days.map((d, i) => N("idea", d, -520 + i * 270, 260, { w: 230, h: 120, color: [C.sky, C.teal, C.lime, C.amber, C.rose][i], body: tasks[i], tags: ["day"] }));
        const block = N("note", "Blockers", 380, -20, { color: C.rose, body: "Waiting on *icon review*." });
        const prog = N("metric", "Sprint progress", -380, -20, { progress: 40, status: "active", color: C.violet });
        nodes.push(goal, ...dn, block, prog);
        dn.forEach((d) => edges.push(E(goal, d, { arrows: "none" })));
        for (let i = 0; i + 1 < dn.length; i++) edges.push(E(dn[i], dn[i + 1], { routing: "straight", dashed: true, color: C.slate }));
        edges.push(E(block, goal, { dashed: true, label: "blocks" }));
        return { nodes, edges };
      },
    },
    {
      id: "story", name: "Story Worldbuilding Graph", free: false, icon: "🗺️",
      desc: "Characters, places, factions and plot threads linked together.",
      build() {
        const nodes = [], edges = [];
        const world = N("idea", "The Lantern Isles", 0, 0, { w: 240, h: 110, color: C.amber, body: "Floating islands lit by ancient lanterns.", tags: ["world"] });
        const hero = N("idea", "Mira, cartographer", -420, -180, { color: C.rose, body: "Curious, stubborn.\nSeeks the lost **ninth lantern**.", tags: ["character"] });
        const mentor = N("idea", "Old Tomas", -460, 120, { color: C.rose, body: "Keeper of the western lighthouse.", tags: ["character"] });
        const rival = N("idea", "The Gilded Guild", 400, -200, { color: C.violet, body: "Merchants who trade in lantern oil.", tags: ["faction"] });
        const place = N("idea", "Harbour of Echoes", 440, 120, { color: C.sky, body: "Where every voice returns twice.", tags: ["place"] });
        const plot = N("note", "Plot thread", -40, 280, { color: C.teal, body: "The lanterns dim one by one.\n- [x] Inciting incident\n- [ ] Midpoint twist\n- [ ] Finale" });
        const relic = N("decision", "Trust the Guild?", 20, -300, { color: C.orange });
        nodes.push(world, hero, mentor, rival, place, plot, relic);
        edges.push(E(world, hero, { arrows: "none", label: "home" }), E(world, mentor, { arrows: "none" }), E(world, rival, { arrows: "none" }), E(world, place, { arrows: "none" }), E(hero, mentor, { label: "apprentice of" }), E(rival, place, { label: "controls", dashed: true }), E(world, plot, { arrows: "none", dashed: true }), E(hero, relic, { label: "choice" }), E(relic, rival, { label: "?" }));
        return { nodes, edges };
      },
    },
    {
      id: "decision", name: "Decision Matrix", free: false, icon: "⚖️",
      desc: "Compare options against criteria with scores and a recommendation.",
      build() {
        const nodes = [], edges = [];
        const q = N("decision", "Which venue?", 0, 0, { color: C.amber });
        const opts = [
          N("idea", "Option A · Community hall", -520, 240, { color: C.sky, body: "- Capacity: 120\n- Travel: short\n- Setup: easy", tags: ["option"] }),
          N("idea", "Option B · Garden pavilion", -110, 260, { color: C.teal, body: "- Capacity: 80\n- Travel: medium\n- Setup: medium", tags: ["option"] }),
          N("idea", "Option C · Lakeside lodge", 320, 240, { color: C.violet, body: "- Capacity: 150\n- Travel: long\n- Setup: easy", tags: ["option"] }),
        ];
        const scores = [
          N("metric", "Score A", -510, 440, { w: 200, progress: 72, status: "good" }),
          N("metric", "Score B", -100, 460, { w: 200, progress: 64, status: "planned" }),
          N("metric", "Score C", 330, 440, { w: 200, progress: 81, status: "good" }),
        ];
        const rec = N("note", "Recommendation", 330, 600, { color: C.lime, body: "**Option C** scores highest on capacity and setup." });
        const crit = N("data", "Criteria: capacity, travel, setup", -160, -180, { w: 300, color: C.slate });
        nodes.push(q, ...opts, ...scores, rec, crit);
        opts.forEach((o, i) => { edges.push(E(q, o, { routing: "ortho" })); edges.push(E(o, scores[i], { arrows: "none", dashed: true })); });
        edges.push(E(scores[2], rec, { label: "best" }), E(crit, q, { arrows: "none", dashed: true }));
        return { nodes, edges };
      },
    },
  ];

  const api = { templates, SIZES, uid, makeNode: N, makeEdge: E, colors: C };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MindMeshTemplates = api;
})(typeof window !== "undefined" ? window : globalThis);
