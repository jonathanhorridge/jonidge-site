/* MindMesh expansion content: 24 extra templates (6 -> 30). Jonidge. */
(function (root) {
  "use strict";
  const T = root.MindMeshTemplates;
  if (!T || !Array.isArray(T.templates)) return;
  const C = T.colors || { violet: "#8b7cf6", teal: "#2dd4bf", amber: "#f5b942", rose: "#f472b6", sky: "#38bdf8", lime: "#a3e635" };
  const palette = [C.violet, C.teal, C.amber, C.rose, C.sky, C.lime];
  function radial(center, items, type) {
    const nodes = [], edges = [];
    const root0 = T.makeNode("idea", center, -110, -60, { color: C.violet });
    nodes.push(root0);
    items.forEach((it, i) => {
      const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
      const n = T.makeNode(type || "idea", it, Math.round(Math.cos(a) * 380) - 100, Math.round(Math.sin(a) * 260) - 50, { color: palette[i % palette.length] });
      nodes.push(n); edges.push(T.makeEdge(root0, n));
    });
    return { nodes, edges };
  }
  function flow(steps) {
    const nodes = [], edges = [];
    let prev = null;
    steps.forEach((s, i) => {
      const type = i === 0 || i === steps.length - 1 ? "startend" : (s.endsWith("?") ? "decision" : "process");
      const n = T.makeNode(type, s, i * 260, (i % 2) * 40, { color: palette[i % palette.length] });
      nodes.push(n); if (prev) edges.push(T.makeEdge(prev, n)); prev = n;
    });
    return { nodes, edges };
  }
  function columns(groups) {
    const nodes = [], edges = [];
    groups.forEach((g, gi) => {
      const frame = T.makeNode("group", g[0], gi * 340, 0, { w: 300, h: 120 + g[1].length * 110, color: palette[gi % palette.length] });
      nodes.push(frame);
      g[1].forEach((t, i) => { nodes.push(T.makeNode("note", t, gi * 340 + 30, 70 + i * 110, { groupId: frame.id })); });
    });
    return { nodes, edges };
  }
  const defs = [
    ["goals", "Year Goals Map", "🎯", "A central goal with key result branches.", true, () => radial("My year goals", ["Learn a skill", "Build a project", "Read 12 books", "Save time weekly", "Meet new people", "Try a hobby"])],
    ["meeting", "Meeting Notes", "📝", "Agenda, decisions, actions and owners.", true, () => radial("Team meeting", ["Agenda", "Decisions", "Action items", "Open questions", "Next meeting"], "note")],
    ["swot", "SWOT Board", "🧭", "Strengths, weaknesses, opportunities, threats.", true, () => columns([["Strengths", ["Clear idea", "Small team"]], ["Weaknesses", ["Limited time"]], ["Opportunities", ["New audience"]], ["Threats", ["Busy season"]]])],
    ["kanban", "Kanban Board", "📌", "To do, doing and done columns.", false, () => columns([["To do", ["Draft outline", "Collect assets"]], ["Doing", ["Write first version"]], ["Done", ["Pick topic"]]])],
    ["onboarding", "Onboarding Flow", "👋", "Steps for welcoming a new teammate.", false, () => flow(["Start", "Set up accounts", "Meet the team", "First task", "Ready?", "Done"])],
    ["recipe-plan", "Meal Planning Week", "🥗", "Plan meals and shopping by day.", false, () => columns([["Weekdays", ["Monday", "Tuesday", "Wednesday"]], ["Weekend", ["Saturday", "Sunday"]], ["Shopping", ["Vegetables", "Grains"]]])],
    ["trip", "Trip Planner", "🧳", "Destinations, transport, stays and packing.", false, () => radial("Summer trip", ["Destinations", "Transport", "Stays", "Packing list", "Budget notes", "Photo spots"])],
    ["book", "Book Summary", "📖", "Main ideas, characters and quotes.", false, () => radial("Book title", ["Main idea", "Key characters", "Favourite quotes", "Lessons", "Questions"])],
    ["essay", "Essay Outline", "✍️", "Introduction, arguments and conclusion.", false, () => flow(["Introduction", "Argument 1", "Argument 2", "Counterpoint", "Conclusion"])],
    ["event", "Event Checklist", "🎉", "Plan a party or meetup.", false, () => radial("Event day", ["Venue", "Invites", "Food", "Music", "Decorations", "Timeline"])],
    ["retro", "Retrospective", "🔁", "Went well, to improve, action items.", false, () => columns([["Went well", ["Shipped on time"]], ["To improve", ["Earlier reviews"]], ["Actions", ["Weekly check-in"]]])],
    ["research", "Research Map", "🔬", "Question, sources, findings and summary.", false, () => radial("Research question", ["Sources", "Method", "Findings", "Gaps", "Summary"])],
    ["website", "Website Sitemap", "🌐", "Pages and navigation structure.", false, () => radial("Home", ["About", "Products", "Blog", "Contact", "FAQ"])],
    ["app-flow", "App User Flow", "📱", "Screens and decisions in an app.", false, () => flow(["Open app", "Signed in?", "Dashboard", "Create item", "Saved"])],
    ["brainstorm", "Brainstorm Session", "💡", "Ideas grouped around a prompt.", false, () => radial("Big idea", ["Idea A", "Idea B", "Idea C", "Idea D", "Wild card"])],
    ["habit", "Weekly Routine", "📅", "Morning, afternoon and evening blocks.", false, () => columns([["Morning", ["Plan the day"]], ["Afternoon", ["Deep work"]], ["Evening", ["Review"]]])],
    ["course", "Course Plan", "🎓", "Modules, lessons and assignments.", false, () => radial("Course", ["Module 1", "Module 2", "Module 3", "Assignments", "Final project"])],
    ["garden", "Garden Layout", "🌱", "Beds, plants and watering plan.", false, () => radial("Garden", ["Herb bed", "Vegetable bed", "Flowers", "Watering", "Tools"])],
    ["podcast", "Podcast Episode Plan", "🎙️", "Segments, guests and talking points.", false, () => flow(["Intro", "Topic", "Guest segment", "Listener questions", "Outro"])],
    ["pros-cons", "Pros and Cons", "⚖️", "Weigh a choice from both sides.", false, () => columns([["Pros", ["Saves time", "Low cost"]], ["Cons", ["Learning curve"]], ["Decision", ["Try for a week"]]])],
    ["timeline", "Project Timeline", "⏳", "Milestones in order.", false, () => flow(["Kickoff", "Design", "Build", "Test", "Launch"])],
    ["family", "Family Tree", "🌳", "Relatives arranged by generation.", false, () => radial("Family", ["Grandparents", "Parents", "Siblings", "Cousins", "Traditions"])],
    ["okr", "Quarterly OKRs", "📈", "Objectives with measurable key results.", false, () => radial("Objective", ["Key result 1", "Key result 2", "Key result 3", "Initiatives"], "metric")],
    ["storyboard", "Video Storyboard", "🎬", "Scenes in sequence for a short video.", false, () => flow(["Hook", "Scene 1", "Scene 2", "Scene 3", "Call to action"])]
  ];
  defs.forEach(([id, name, icon, desc, free, build]) => { if (!T.templates.some((t) => t.id === id)) T.templates.push({ id, name, icon, desc, free, build }); });
})(window);
