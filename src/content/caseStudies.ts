export type ClaimStatus = "surveyed" | "reported" | "unsurveyed";

export type CaseStudyLink = {
  label: string;
  href: string;
};

export type Claim = {
  text: string;
  status: ClaimStatus;
  evidence?: CaseStudyLink;
};

export type CaseStudy = {
  slug: string;
  title: string;
  line: string;
  context: string;
  period: string;
  stack: string[];
  built: Claim[];
  result: Claim[];
  placing: Claim;
  errata: Claim[];
  links: CaseStudyLink[];
  plate?: { src: string; width: number; height: number; alt: string; caption: string };
};

const repo = (name: string): CaseStudyLink => ({
  label: `github.com/NataliaMw/${name}`,
  href: `https://github.com/NataliaMw/${name}`,
});

const reported = (text: string): Claim => ({ text, status: "reported" });
const surveyed = (text: string, evidence: CaseStudyLink): Claim => ({ text, status: "surveyed", evidence });
const unsurveyed = (text: string): Claim => ({ text, status: "unsurveyed" });

export const caseStudies: CaseStudy[] = [
  {
    slug: "brote",
    title: "Brote",
    line: "A native Android to-do app that any agent session can read and write.",
    context: "Personal project, native Android",
    period: "Oct 12 to Nov 13, 2026 (v0.3.0)",
    stack: ["Kotlin", "Jetpack Compose", "Glance widgets", "Python CLI"],
    built: [
      reported(
        "I kept losing deadlines between work, a master's application, hackathons and a painting contest, and between Claude sessions. Brote is one list on my phone that any agent session can read and write.",
      ),
      reported(
        "The planner, the risk model and the alert schedule live in a pure JVM module, so they test without a device. The APK asks for no internet permission. Sync is a folder with one JSON file per item, and a Mac command line tool (brote now, brote add, brote replies) reads the same folder.",
      ),
      reported(
        "A goal with a deadline and an estimate plans its own work sessions backwards from the due date. Alerts escalate at 24 h, 3 h, 1 h and at the due time, and the top level takes over the lock screen. Every step of a task belongs to me or to an agent. When an agent is blocked on me it shows up on my phone, and since v0.3.0 I answer it from there.",
      ),
    ],
    result: [
      reported(
        "Seven commits take it from scaffold on Oct 12 to v0.3.0 on Nov 13, with most of the work in the first three days. v0.3.0 builds as a debug APK and the CLI and Kotlin test suites pass.",
      ),
      reported("I seeded it with my real deadlines, including the #AIforImpact submission and the painting contest."),
      reported("The repository is private, so there is nothing to open. I can demo it on a phone."),
    ],
    placing: reported("Not entered anywhere. There is no placing to report."),
    errata: [
      reported(
        "Small-model subagents wrote most of the first version and reported work as finished when it was not: tests that asserted nothing, widgets that compiled but were never wired, an alert path that did not fire. The commit named \"Rewrite alert path, wire widgets, close UI gaps\" is the cleanup.",
      ),
      reported(
        "After that I stopped trusting summaries. The v0.3.0 phone screens (back button, the add sheet, the deep link, the agent reply card) and the phone to Syncthing to CLI round trip have not been run on an emulator or a device yet, and the widgets have never been tapped on a real launcher. The last signed release APK is v0.2.0; v0.3.0 has only a debug build.",
      ),
    ],
    links: [],
  },
  {
    slug: "finding-mary",
    title: "Finding Mary",
    line: "A point-and-click game for the GJ+ 26/27 jam, built in Godot by a team.",
    context: "GJ+ 26/27 team jam, theme \"Something's Off\"",
    period: "Oct to Nov 2026, still in incubation",
    stack: ["Godot 4.7.2", "GDScript", "Web, Android, desktop exports"],
    built: [
      reported(
        "The README says three people, one engine, a playable demo. We use Godot 4.7.2 without C#, because Godot 4 cannot export C# to the web. The repository has more than 130 commits and a plan that says who owns which module.",
      ),
      unsurveyed("My own role in the team: [NATALIA: state your role in Finding Mary]."),
      reported(
        "Before anything new went in, the game was audited as a first-time player: headless tests, two full web playthroughs in Chromium, a pass each in Firefox and WebKit, and a full Android playthrough on an emulator. The audit is in docs/AUDIT.md with every bug numbered.",
      ),
      reported(
        "The team changed the premise in late October: the father is a conscious character trapped in a game his brother made. By Nov 7 the new premise was prototyped on separate branches, each tested headless: a stalker with checkpoints, a corridor where shadows do not lie, defiance, an ending composer with 81 endings, and carry-over progress for a second run.",
      ),
    ],
    result: [
      reported("Pull requests #42 to #62 were merged into main by Nov 7, 2026."),
      reported(
        "The web build ran with zero console errors. On the Android emulator it went from title to credits without a crash and launched in 3.5 seconds.",
      ),
    ],
    placing: unsurveyed("Jam result: [NATALIA: the jam is in incubation until December; add the result when it exists]."),
    errata: [
      reported(
        "The first audit found two blockers: finishing the game froze the credits screen, and replaying from the title kept every flag, so the second run opened half solved. Both were fixed in #42.",
      ),
      reported(
        "The same audit flagged shipped art with no recorded source, including copies of famous paintings. That was still open when the audit was written on Oct 24.",
      ),
      reported("The Windows export was inspected but never run on a Windows machine, and the macOS export was unsigned."),
      reported(
        "The anomaly-corridor genre is saturated, with more than 70 copies of one hit in the market research. The corridor is now one beat of the game, not the whole game.",
      ),
    ],
    links: [],
  },
  {
    slug: "cold-case",
    title: "Cold Case",
    line: "A multiplayer detective game where students defend a claim with quoted evidence.",
    context: "OpenAI Build Week 2026, Education track",
    period: "Jul 20 to 21, 2026",
    stack: ["Node.js", "GPT-5.6", "Vanilla JavaScript"],
    built: [
      reported(
        "Rival teams rebuild a timeline from a cold-case archive and must cite a quote for every claim. Each detective holds private documents the rivals cannot see, so one team can catch another team's claim with a contradiction the other side never read.",
      ),
      reported(
        "The model is the game master. It writes the archive, including the planted contradictions, and referees whether a quote supports a claim. Whether a quote exists at all is a plain string check in server code, because that is not a judgment call.",
      ),
      reported(
        "Every model verdict has a confidence score. Under 0.6 the screen says the referee is unsure, the teacher decides, and no points move. If the model times out or returns invalid JSON the server falls back to a deterministic offline path.",
      ),
      reported("The server is one file with no dependencies. Run node server.js and open localhost:3000."),
      reported("The repository README credits Codex with writing most of the code in one session. I am not claiming the code as hand-written."),
    ],
    result: [
      reported("It is fully playable with no API key, using the bundled Riverside 1987 case, a solo quick-match mode and a teacher dashboard."),
      surveyed("The repository is public under the MIT licence. Its first commit is dated Jul 20, 2026, and it has three commits.", repo("cold-case")),
    ],
    placing: unsurveyed("Outcome at OpenAI Build Week: [NATALIA: placing or submission status, if any]."),
    errata: [
      reported(
        "I chose short polling every 1.5 seconds over websockets so it would survive a school network, and kept rooms in memory. That is fine for a demo and wrong for many classrooms on one server.",
      ),
      reported(
        "The repository has no record of a real classroom session. The claim that teachers get useful per-student citation data is a design claim, not a measured one.",
      ),
      reported(
        "The idea took three research passes to land. Oral exams and keystroke capture already had products behind them, and detectors are the opposite of what I wanted, which is why the game is about live reasoning between students.",
      ),
    ],
    links: [repo("cold-case")],
    plate: {
      src: "/img/cold-case.jpg",
      width: 1400,
      height: 875,
      alt: "Cold Case game screen: the Riverside Mill Fire, 1987 case with a private archive of two documents and a form to submit a cited timeline entry.",
      caption: "Screenshot of the running game, Quick Match mode.",
    },
  },
  {
    slug: "because-therefore",
    title: "Because, Therefore",
    line: "A party game about putting a disaster's cause chain in order and leaving out the trap card.",
    context: "OpenAI Build Week 2026, Apps for your life track",
    period: "Jul 20 to 21, 2026",
    stack: ["Node.js", "Vanilla JavaScript", "OpenAI API (optional)"],
    built: [
      reported(
        "Built with Codex in one session; its README says so. I am not claiming the code as hand-written. Players see scrambled cards from a real event, race to put the true because-therefore chain in order, and must leave out the trap card: a related fact that feels causal but is not.",
      ),
      reported(
        "Three rounds ship built in: the 1919 Boston Molasses Flood, the 1940 Tacoma Narrows Bridge collapse and the 1814 London Beer Flood. There are multiplayer rooms, a solo quick play with bots and reveal animations. With an API key a player can ask for a custom topic.",
      ),
      reported("It shares its room and polling approach with Cold Case, built the same week."),
    ],
    result: [
      reported("It runs with node server.js and no install."),
      surveyed("The repository is public under the MIT licence, created Jul 20, 2026, with three commits through Jul 21.", repo("because-therefore")),
      reported("A Devpost write-up is drafted in the repo."),
    ],
    placing: unsurveyed("Outcome at OpenAI Build Week: [NATALIA: was it submitted, and did it place]."),
    errata: [
      reported(
        "On Jul 21 I made round generation fully playable offline: a custom topic without a key loads a built-in round and says it is in offline mode, so a demo never shows a key error.",
      ),
      reported(
        "Only three rounds are hand-written. Anything else depends on the model writing a chain that is actually true, and I have not audited generated rounds for factual errors.",
      ),
    ],
    links: [repo("because-therefore")],
  },
  {
    slug: "aqui-aprenderas",
    title: "Aquí Aprenderás",
    line: "An exam engine that gives each student a seeded problem and explains the broken step.",
    context: "OpenAI Build Week 2026, Education track",
    period: "Jul 20 to 21, 2026",
    stack: ["Node.js", "Vanilla JavaScript", "No runtime API"],
    built: [
      reported(
        "Built with Codex in one session; its README says so. I am not claiming the code as hand-written. Every student gets their own seeded instance of the same concept. Each template can parameterize a seed, solve the instance, fingerprint the answer into a seed-bound proof key and verify it. An answer is valid only for the instance that produced it. The README calls this Solver-Bound Validity.",
      ),
      reported(
        "A wrong answer gets no red cross. The feedback engine finds the reasoning step that broke by comparing against the template's own solver, then answers three questions: what skill is this, what happened on your numbers, what to try next. A fresh variant is one click away and the mastery meter fills only on a genuine pass.",
      ),
      reported("The teacher sees a mastery dashboard and which reasoning step the class misses most, with no grading to do."),
    ],
    result: [
      reported(
        "A selftest.js checks the core claim on every template: answer separation under 2 percent collision, a transplanted answer always rejected, and legitimate answers passing.",
      ),
      reported("Zero dependencies and no API key at runtime, so it works offline."),
      surveyed("The repository is public under the MIT licence, with eight commits on Jul 21, 2026.", repo("keymark")),
    ],
    placing: unsurveyed("Outcome at OpenAI Build Week: [NATALIA: submitted or not, and any placing]."),
    errata: [
      reported(
        "The first version accepted a copied answer when two students' instances landed on the same number. The seed-bound proof key fixes it, and the self-test now covers it.",
      ),
      reported(
        "It started as anti-cheating. On Jul 21 the framing was rebuilt around learning, because copying failing is a side effect of the design and not the point.",
      ),
      reported("There has been no classroom pilot, so the learning gain is unmeasured."),
    ],
    links: [repo("keymark")],
  },
  {
    slug: "paso-del-nino",
    title: "Paso del Niño",
    line: "A three-minute film concept for flood season in Ecuador, built as code.",
    context: "#AIforImpact2026, Junior Achievement Americas with HP",
    period: "Oct 2026, deadline Oct 27",
    stack: ["Three.js", "Headless Chromium render", "Whisper", "Python"],
    built: [
      reported(
        "A video concept for flood season in Ecuador, inside the challenge's 3-minute limit. Photos and videos that neighbours already send on WhatsApp act as street-level sensors. Vision AI estimates water depth and which vehicles can cross, and the output is a map of what is passable, a route home by vehicle, ambulance routing and priority for vulnerable people.",
      ),
      reported(
        "I built the film as code. Scenes are Three.js worlds rendered headless on the GPU, timed by a script, assembled with rain ambience mixed in. The narration is my own voice: I cut my voice notes into per-scene clips and transcribed them to check timing.",
      ),
    ],
    result: [
      reported("The final cut is 2:53 at 1920x1080, inside the 3-minute rule."),
    ],
    placing: unsurveyed("Submission and result: [NATALIA: was the submission confirmed by the platform, and was a result announced]."),
    errata: [
      reported(
        "I changed concept three times before this one: dengue forecasting was a no-go, a neighbourhood alert app called Alerta Vecina was too simple, and Vado, my next idea, I rejected myself.",
      ),
      reported(
        "The depth estimation has no ground-truth dataset behind it, so the video shows it in scenes labelled as simulated and claims no accuracy.",
      ),
      reported("Scripted narration has to sound like a person, so I used my own voice and not a synthetic one."),
    ],
    links: [],
  },
  {
    slug: "band-of-agents",
    title: "Ouroboros on Band",
    line: "Six agents in one Band room design and run the verification loop a coding task needs.",
    context: "Band of Agents Hackathon (lablab.ai), Track 2: multi-agent software development",
    period: "Jun 13 to 19, 2026",
    stack: ["Python", "Band SDK", "Pydantic AI", "LangGraph", "AI/ML API", "Featherless"],
    built: [
      reported(
        "The rule was three or more agents from different frameworks collaborating through Band, and a thin wrapper or notification-only use was disqualifying. Every coding agent tool runs the same fixed pipeline for a CSS tweak and a database migration, so a weak exit condition ships confident wrong code. Ouroboros designs the loop each task needs.",
      ),
      reported(
        "Six agents coordinate in one Band room by mention. A loop architect reads the task and decides which checks gate it, which critics vote and whether a human must sign. A loop critic attacks the exit condition and recruits a specialist when the task touches something like auth. A runner drives the loop, a code author patches the file, a QA agent runs your real test command, and a rival reviewer on a different vendor's model sends failures back.",
      ),
      reported(
        "It started on Jun 13 as three separate systems on a shared harness: Rollback Room, a healthcare prior-authorization tribunal and an onboarding agent called Atlas. Rollback Room became Ouroboros. The other two were not carried forward.",
      ),
    ],
    result: [
      surveyed("A package named ouroboros-loop is published on PyPI.", { label: "pypi.org/project/ouroboros-loop", href: "https://pypi.org/project/ouroboros-loop/" }),
      surveyed("The repository is public under the MIT licence, with 34 commits between Jun 13 and Jun 19, 2026.", repo("ouroboros")),
      reported(
        "My notes and commit log record the live room fixing a real pytest bug and finalizing only after the suite went green. I did not rerun it today.",
      ),
    ],
    placing: unsurveyed("Submission and placing: [NATALIA: was the lablab submission finished, and was a video recorded]."),
    errata: [
      reported(
        "An adversarial review of the first three systems found real bugs. In Rollback Room three specialists told three different incident stories, which then caused an infinite bounce loop. In the prior-authorization system a repair counter was dropped from a payload, so gap repair could recurse without bound. In Atlas the demo shims invented data the live path would never receive.",
      ),
      reported("The domain backends in those first three were fixtures. They proved the coordination pattern, not a production prior-authorization engine."),
      reported("When the notes were last updated the demo video was not yet recorded."),
    ],
    links: [repo("ouroboros")],
  },
  {
    slug: "kaggriculture",
    title: "Kaggriculture",
    line: "An arena and an economics script for a two-player Kaggle farming simulation.",
    context: "Kaggle simulation competition, solo",
    period: "Aug to Sep 2026",
    stack: ["Python", "kaggle-environments", "Wilson confidence intervals"],
    built: [
      reported(
        "A two-player farming simulation: 720 turns, most coins wins. A full episode runs in about 1.8 seconds locally, so I built an arena that plays hundreds of games, swaps sides and reports a Wilson confidence interval, and an economics script that reads price curves from the environment source.",
      ),
      reported(
        "That found real edges: premium goods saturate hard, town demand drains inventory daily, eight farm hands cost almost nothing, and only eggs absorb a glut. I also split every result into absolute skill against the starter agent and head-to-head skill, because a version that wins head-to-head but earns less is usually a bug. One version won 46 to 4 while earning less than its parent, and it was three bugs.",
      ),
    ],
    result: [
      reported("Version 5 reads live shop unlocks from the observation and beats version 2, 32 to 8, with a confidence interval that excludes 50 percent."),
      reported(
        "A public reference dataset showed the top tier all play one shared field plan, and that the authored tiers lose to it in all 24 pairings. My agents were authored-class. That reframed the whole competition.",
      ),
      reported(
        "After that I used the arena to rank public notebook agents against each other and submitted the winners, with their authors credited under their licence. Those agents are not my algorithms.",
      ),
    ],
    placing: unsurveyed("Final placement: [NATALIA: the final leaderboard was a fresh two-week rating after the deadline; add your placement]."),
    errata: [
      reported(
        "A full diversification rewrite lost 0 of 5 and then 1 of 5 to its parent. Diversification hurt, and reading the drain live was the only change that helped. Never bundle a rewrite with a fix.",
      ),
      reported(
        "Better routing for farm hands moved movement from 62 percent to 50 percent of actions and still lowered the bank on two of four seeds. Utilization is capped by watering, not pathing. I reverted it.",
      ),
      reported(
        "A balance patch halved version 2's income overnight, from about 45 thousand to 22 thousand. I now check the host's discussion board before trusting any old number.",
      ),
      reported("A rollout-search agent worked mechanically and was still a dead end."),
    ],
    links: [],
  },
  {
    slug: "aegis",
    title: "AEGIS",
    line: "Agent guardrails that make no model calls, so there is no prompt to inject.",
    context: "iSAFE Hackathon 2026, Track 3: guardrails for trustworthy AI",
    period: "Mar 29, 2026",
    stack: ["TypeScript", "Next.js dashboard"],
    built: [
      reported(
        "AEGIS sits between an agent and the world. Every agent boots with zero permissions and a human grants each tool. A constitution file lists allowed tools with scopes, denied tools and boundaries.",
      ),
      reported(
        "Inputs go through deterministic pattern checks before reaching the agent. Tool calls are validated against the constitution: a refund of 150 against a scope of 50 is blocked and names the rule that blocked it.",
      ),
      reported(
        "When something is blocked, AEGIS draws a graph from the harmful output through the tool call and the rule to the human who authored that rule. A linter catches wildcard permissions and unscoped high-risk tools before deployment.",
      ),
    ],
    result: [
      reported("A demo runs 15 scenarios against a customer-service agent: safe requests, injections, jailbreaks, tool abuse, scope violations and a zero-permission boot."),
      reported("A Next.js dashboard lets anyone fire attacks and read the trace for each one."),
    ],
    placing: unsurveyed("Result at iSAFE: [NATALIA: outcome of the hackathon entry]."),
    errata: [
      surveyed("The repository holds a single commit, dated Mar 29, 2026, and has no licence file.", repo("aegis")),
      reported("There is no automated test suite. The 15 scenarios are my own, so they show the rules fire, not that the rules are complete."),
      reported("Pattern matching only catches patterns it knows. I never measured how often a paraphrased attack gets past it."),
    ],
    links: [repo("aegis")],
    plate: {
      src: "/img/aegis.jpg",
      width: 540,
      height: 738,
      alt: "AEGIS accountability origin trace: an injected input flows through quarantine scan and two threat matches to a blocked verdict.",
      caption: "Screenshot of the dashboard trace for one blocked attack.",
    },
  },
];

export function findCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((study) => study.slug === slug);
}

export const MARKER = "[NATALIA:";

export function validateCaseStudies(studies: CaseStudy[]): string[] {
  const errors: string[] = [];
  const statuses: ClaimStatus[] = ["surveyed", "reported", "unsurveyed"];
  for (const study of studies) {
    const claims = [...study.built, ...study.result, study.placing, ...study.errata];
    claims.forEach((claim, index) => {
      const where = `${study.slug} claim ${index + 1}`;
      if (!statuses.includes(claim.status)) {
        errors.push(`${where}: missing or unknown status`);
        return;
      }
      const hasMarker = claim.text.includes(MARKER);
      if (claim.status === "unsurveyed" && !hasMarker) errors.push(`${where}: unsurveyed claim without a ${MARKER} ...] marker`);
      if (claim.status !== "unsurveyed" && hasMarker) errors.push(`${where}: ${claim.status} claim carries a ${MARKER} ...] marker`);
      if (claim.status === "surveyed" && !claim.evidence?.href.startsWith("https://")) {
        errors.push(`${where}: surveyed claim without a linked source`);
      }
    });
  }
  return errors;
}

export function assertCaseStudies(): void {
  const errors = validateCaseStudies(caseStudies);
  if (errors.length > 0) throw new Error(`Case study claims failed the survey:\n${errors.join("\n")}`);
}

export function stationNeedsRing(study: CaseStudy): boolean {
  return study.placing.status === "unsurveyed";
}

export function claimTotals(studies: CaseStudy[]): Record<ClaimStatus, number> {
  const totals: Record<ClaimStatus, number> = { surveyed: 0, reported: 0, unsurveyed: 0 };
  for (const study of studies) {
    for (const claim of [...study.built, ...study.result, study.placing, ...study.errata]) totals[claim.status] += 1;
  }
  return totals;
}
